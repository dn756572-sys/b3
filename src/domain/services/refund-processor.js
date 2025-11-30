class RefundProcessor {
  constructor(gatewayFactory, paymentRepository, refundRepository, transactionRepository) {
    this.gatewayFactory = gatewayFactory;
    this.paymentRepository = paymentRepository;
    this.refundRepository = refundRepository;
    this.transactionRepository = transactionRepository;
  }

  async processRefund(refundData) {
    const { paymentId, amount, reason, processedBy } = refundData;

    // Get the payment
    const payment = await this.paymentRepository.findById(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    // Validate payment can be refunded
    if (!payment.canRefund()) {
      throw new Error(`Payment cannot be refunded. Current status: ${payment.status}`);
    }

    // Calculate available refund amount
    const previousRefunds = await this.refundRepository.findByPaymentId(paymentId);
    const totalRefunded = previousRefunds
      .filter(refund => refund.isCompleted())
      .reduce((sum, refund) => sum + refund.amount, 0);

    const availableAmount = payment.amount - totalRefunded;

    if (amount > availableAmount) {
      throw new Error(`Refund amount exceeds available balance. Available: ${availableAmount}`);
    }

    // Create refund entity
    const Refund = require('../entities/refund-entity');
    const refund = new Refund({
      paymentId,
      amount,
      reason,
      processedBy
    });

    try {
      // Get gateway adapter
      const gatewayAdapter = this.gatewayFactory.create(payment.gateway);
      
      // Process refund with gateway
      const gatewayResponse = await gatewayAdapter.processRefund({
        transactionId: payment.gatewayTransactionId,
        amount,
        currency: payment.currency,
        reason
      });

      // Update refund status
      refund.process(processedBy);

      if (gatewayResponse.success) {
        refund.complete(gatewayResponse.refundId, gatewayResponse);
        
        // Create refund transaction
        const Transaction = require('../entities/transaction-entity');
        const transaction = new Transaction({
          paymentId,
          type: 'REFUND',
          amount,
          currency: payment.currency,
          gatewayTransactionId: gatewayResponse.refundId,
          gatewayResponse
        });
        
        transaction.complete(gatewayResponse.refundId, gatewayResponse);
        await this.transactionRepository.save(transaction);

        // Update payment status if fully refunded
        if (amount === availableAmount) {
          payment.status = 'REFUNDED';
          await this.paymentRepository.update(payment);
        }
      } else {
        refund.fail(gatewayResponse);
        throw new Error(`Refund failed: ${gatewayResponse.message}`);
      }

      // Save refund
      await this.refundRepository.save(refund);

      return {
        success: true,
        refundId: refund.refundId,
        amount,
        status: refund.status,
        gatewayRefundId: gatewayResponse.refundId,
        gatewayResponse
      };

    } catch (error) {
      // Mark refund as failed
      refund.fail({ error: error.message });
      await this.refundRepository.save(refund);
      
      throw error;
    }
  }

  async partialRefund(paymentId, items) {
    const payment = await this.paymentRepository.findById(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    // Calculate total refund amount from items
    const totalRefundAmount = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

    // Validate refund amount
    const previousRefunds = await this.refundRepository.findByPaymentId(paymentId);
    const totalRefunded = previousRefunds
      .filter(refund => refund.isCompleted())
      .reduce((sum, refund) => sum + refund.amount, 0);

    const availableAmount = payment.amount - totalRefunded;

    if (totalRefundAmount > availableAmount) {
      throw new Error(`Refund amount exceeds available balance. Available: ${availableAmount}`);
    }

    // Process refund
    return this.processRefund({
      paymentId,
      amount: totalRefundAmount,
      reason: `Partial refund for items: ${items.map(item => item.name).join(', ')}`,
      processedBy: 'system',
      metadata: { items }
    });
  }

  async getRefundStatus(refundId) {
    const refund = await this.refundRepository.findById(refundId);
    if (!refund) {
      throw new Error('Refund not found');
    }

    // If refund is completed, no need to check with gateway
    if (refund.isCompleted() || refund.status === 'FAILED') {
      return {
        refundId: refund.refundId,
        status: refund.status,
        amount: refund.amount,
        processedAt: refund.processedAt
      };
    }

    // Check with gateway for pending/processing refunds
    const payment = await this.paymentRepository.findById(refund.paymentId);
    const gatewayAdapter = this.gatewayFactory.create(payment.gateway);

    try {
      const statusResponse = await gatewayAdapter.getRefundStatus(refund.gatewayRefundId);

      // Update refund status if changed
      if (statusResponse.status !== refund.status) {
        switch (statusResponse.status) {
          case 'COMPLETED':
            refund.complete(refund.gatewayRefundId, statusResponse);
            break;
          case 'FAILED':
            refund.fail(statusResponse);
            break;
          default:
            // Status unchanged
            break;
        }

        await this.refundRepository.update(refund);
      }

      return {
        refundId: refund.refundId,
        status: refund.status,
        amount: refund.amount,
        gatewayStatus: statusResponse.status,
        processedAt: refund.processedAt,
        gatewayResponse: statusResponse
      };

    } catch (error) {
      throw new Error(`Failed to get refund status: ${error.message}`);
    }
  }

  async cancelRefund(refundId, reason = 'Cancelled by user') {
    const refund = await this.refundRepository.findById(refundId);
    if (!refund) {
      throw new Error('Refund not found');
    }

    if (!refund.canProcess()) {
      throw new Error(`Refund cannot be cancelled in ${refund.status} status`);
    }

    try {
      // If refund was sent to gateway, try to cancel it
      if (refund.gatewayRefundId) {
        const payment = await this.paymentRepository.findById(refund.paymentId);
        const gatewayAdapter = this.gatewayFactory.create(payment.gateway);
        
        await gatewayAdapter.cancelRefund(refund.gatewayRefundId);
      }

      // Cancel the refund
      refund.cancel();
      refund.metadata.cancellationReason = reason;
      
      await this.refundRepository.update(refund);

      return {
        success: true,
        refundId: refund.refundId,
        status: refund.status,
        message: 'Refund cancelled successfully'
      };

    } catch (error) {
      throw new Error(`Failed to cancel refund: ${error.message}`);
    }
  }

  async getRefundSummary(paymentId) {
    const payment = await this.paymentRepository.findById(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    const refunds = await this.refundRepository.findByPaymentId(paymentId);
    
    const totalRefunded = refunds
      .filter(refund => refund.isCompleted())
      .reduce((sum, refund) => sum + refund.amount, 0);

    const pendingRefunds = refunds.filter(refund => refund.status === 'PENDING');
    const failedRefunds = refunds.filter(refund => refund.status === 'FAILED');

    return {
      paymentId,
      originalAmount: payment.amount,
      totalRefunded,
      availableForRefund: payment.amount - totalRefunded,
      refundCount: refunds.length,
      completedRefunds: refunds.filter(refund => refund.isCompleted()).length,
      pendingRefunds: pendingRefunds.length,
      failedRefunds: failedRefunds.length,
      refunds: refunds.map(refund => refund.getRefundDetails())
    };
  }
}

module.exports = RefundProcessor;