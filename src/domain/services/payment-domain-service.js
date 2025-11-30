class PaymentDomainService {
  constructor(paymentRepository, transactionRepository) {
    this.paymentRepository = paymentRepository;
    this.transactionRepository = transactionRepository;
  }

  async processPayment(payment, paymentMethod, gatewayAdapter) {
    // Validate payment can be processed
    if (!payment.isPending()) {
      throw new Error(`Payment cannot be processed in ${payment.status} status`);
    }

    // Update payment status to processing
    payment.process();
    await this.paymentRepository.update(payment);

    try {
      // Process payment with gateway
      const transactionResult = await gatewayAdapter.processPayment({
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: paymentMethod,
        orderId: payment.orderId,
        metadata: {
          paymentId: payment.paymentId,
          userId: payment.userId
        }
      });

      // Create transaction record
      const Transaction = require('../entities/transaction-entity');
      const transaction = new Transaction({
        paymentId: payment.paymentId,
        type: 'PAYMENT',
        amount: payment.amount,
        currency: payment.currency,
        gatewayTransactionId: transactionResult.transactionId,
        gatewayResponse: transactionResult
      });

      // Update transaction status based on gateway response
      if (transactionResult.success) {
        transaction.complete(transactionResult.transactionId, transactionResult);
        payment.complete(transactionResult.transactionId, transactionResult);
      } else {
        transaction.fail(transactionResult);
        payment.fail(transactionResult);
      }

      // Save transaction and update payment
      await this.transactionRepository.save(transaction);
      await this.paymentRepository.update(payment);

      return {
        payment,
        transaction,
        gatewayResponse: transactionResult
      };

    } catch (error) {
      // Handle gateway errors
      payment.fail({ error: error.message });
      await this.paymentRepository.update(payment);
      
      throw error;
    }
  }

  async verifyPayment(paymentId, gatewayAdapter) {
    const payment = await this.paymentRepository.findById(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    if (!payment.gatewayTransactionId) {
      throw new Error('No gateway transaction ID available for verification');
    }

    try {
      const verificationResult = await gatewayAdapter.verifyPayment(
        payment.gatewayTransactionId
      );

      // Update payment status if changed
      if (verificationResult.status !== payment.status) {
        switch (verificationResult.status) {
          case 'COMPLETED':
            payment.complete(payment.gatewayTransactionId, verificationResult);
            break;
          case 'FAILED':
            payment.fail(verificationResult);
            break;
          default:
            // Status unchanged
            break;
        }
        
        await this.paymentRepository.update(payment);
      }

      return {
        payment,
        verificationResult
      };

    } catch (error) {
      throw new Error(`Payment verification failed: ${error.message}`);
    }
  }

  async calculateRefundAmount(payment, refundAmount = null) {
    if (!payment.canRefund()) {
      throw new Error('Payment cannot be refunded');
    }

    // Calculate maximum refund amount
    const previousRefunds = await this.paymentRepository.findRefundsByPaymentId(payment.paymentId);
    const totalRefunded = previousRefunds
      .filter(refund => refund.isCompleted())
      .reduce((sum, refund) => sum + refund.amount, 0);

    const maxRefundAmount = payment.amount - totalRefunded;

    // Use provided amount or maximum available
    const actualRefundAmount = refundAmount || maxRefundAmount;

    if (actualRefundAmount <= 0) {
      throw new Error('No amount available for refund');
    }

    if (actualRefundAmount > maxRefundAmount) {
      throw new Error(`Refund amount exceeds available balance. Maximum: ${maxRefundAmount}`);
    }

    return actualRefundAmount;
  }

  async getPaymentStatistics(userId, startDate, endDate) {
    const payments = await this.paymentRepository.findByUserId(userId);
    
    const filteredPayments = payments.filter(payment => {
      const paymentDate = new Date(payment.createdAt);
      return paymentDate >= startDate && paymentDate <= endDate;
    });

    const totalAmount = filteredPayments
      .filter(p => p.isSuccessful())
      .reduce((sum, p) => sum + p.amount, 0);

    const successfulPayments = filteredPayments.filter(p => p.isSuccessful()).length;
    const failedPayments = filteredPayments.filter(p => p.isFailed()).length;
    const pendingPayments = filteredPayments.filter(p => p.isPending()).length;

    const paymentMethods = filteredPayments.reduce((acc, payment) => {
      acc[payment.paymentMethod] = (acc[payment.paymentMethod] || 0) + 1;
      return acc;
    }, {});

    return {
      totalPayments: filteredPayments.length,
      successfulPayments,
      failedPayments,
      pendingPayments,
      totalAmount,
      successRate: filteredPayments.length > 0 ? 
        (successfulPayments / filteredPayments.length) * 100 : 0,
      paymentMethods
    };
  }

  validatePaymentMethod(paymentMethod, allowedMethods = null) {
    const PaymentMethod = require('../value-objects/payment-method');
    
    if (!(paymentMethod instanceof PaymentMethod)) {
      throw new Error('Invalid payment method object');
    }

    if (allowedMethods && !allowedMethods.includes(paymentMethod.getType())) {
      throw new Error(`Payment method ${paymentMethod.getType()} is not allowed`);
    }

    return true;
  }
}

module.exports = PaymentDomainService;