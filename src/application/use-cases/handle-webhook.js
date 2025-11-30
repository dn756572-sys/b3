class HandleWebhookUseCase {
  constructor(
    paymentRepository,
    transactionRepository,
    refundRepository,
    webhookVerifier,
    eventPublisher
  ) {
    this.paymentRepository = paymentRepository;
    this.transactionRepository = transactionRepository;
    this.refundRepository = refundRepository;
    this.webhookVerifier = webhookVerifier;
    this.eventPublisher = eventPublisher;
  }

  async execute(command) {
    const { provider, payload, headers, signature } = command;

    try {
      // Verify webhook signature
      const isValid = await this.webhookVerifier.verifySignature(
        provider,
        payload,
        signature,
        headers
      );

      if (!isValid) {
        throw new Error('Invalid webhook signature');
      }

      // Parse webhook payload based on provider
      const webhookData = this.parseWebhookPayload(provider, payload);

      // Handle different webhook events
      switch (webhookData.eventType) {
        case 'payment.completed':
          return await this.handlePaymentCompleted(webhookData);
        
        case 'payment.failed':
          return await this.handlePaymentFailed(webhookData);
        
        case 'refund.completed':
          return await this.handleRefundCompleted(webhookData);
        
        case 'refund.failed':
          return await this.handleRefundFailed(webhookData);
        
        case 'charge.disputed':
          return await this.handleChargeDisputed(webhookData);
        
        default:
          console.log(`Unhandled webhook event: ${webhookData.eventType}`);
          return { processed: false, event: webhookData.eventType };
      }

    } catch (error) {
      await this.eventPublisher.publish('WEBHOOK_PROCESSING_FAILED', {
        provider,
        payload,
        error: error.message,
        processedAt: new Date()
      });

      throw error;
    }
  }

  async handlePaymentCompleted(webhookData) {
    const { transactionId, amount, currency, metadata } = webhookData;

    // Find payment by gateway transaction ID
    const payment = await this.paymentRepository.findByGatewayTransactionId(transactionId);
    if (!payment) {
      throw new Error(`Payment not found for transaction: ${transactionId}`);
    }

    // Update payment status
    if (payment.status !== 'COMPLETED') {
      payment.complete(transactionId, webhookData);
      await this.paymentRepository.update(payment);

      // Publish event
      await this.eventPublisher.publish('PAYMENT_CONFIRMED', {
        paymentId: payment.paymentId,
        orderId: payment.orderId,
        userId: payment.userId,
        amount: payment.amount,
        gatewayTransactionId: transactionId,
        confirmedAt: new Date()
      });
    }

    return {
      processed: true,
      event: 'payment.completed',
      paymentId: payment.paymentId,
      status: payment.status
    };
  }

  async handlePaymentFailed(webhookData) {
    const { transactionId, errorMessage } = webhookData;

    const payment = await this.paymentRepository.findByGatewayTransactionId(transactionId);
    if (!payment) {
      throw new Error(`Payment not found for transaction: ${transactionId}`);
    }

    if (payment.status !== 'FAILED') {
      payment.fail({ webhookError: errorMessage });
      await this.paymentRepository.update(payment);

      await this.eventPublisher.publish('PAYMENT_FAILED', {
        paymentId: payment.paymentId,
        orderId: payment.orderId,
        userId: payment.userId,
        error: errorMessage,
        failedAt: new Date()
      });
    }

    return {
      processed: true,
      event: 'payment.failed',
      paymentId: payment.paymentId,
      status: payment.status
    };
  }

  async handleRefundCompleted(webhookData) {
    const { refundId, amount, transactionId } = webhookData;

    // Find refund by gateway refund ID
    const refund = await this.refundRepository.findByGatewayRefundId(refundId);
    if (!refund) {
      throw new Error(`Refund not found: ${refundId}`);
    }

    if (!refund.isCompleted()) {
      refund.complete(refundId, webhookData);
      await this.refundRepository.update(refund);

      // Find associated payment
      const payment = await this.paymentRepository.findById(refund.paymentId);
      
      await this.eventPublisher.publish('REFUND_COMPLETED', {
        refundId: refund.refundId,
        paymentId: refund.paymentId,
        orderId: payment.orderId,
        amount: refund.amount,
        gatewayRefundId: refundId,
        completedAt: new Date()
      });
    }

    return {
      processed: true,
      event: 'refund.completed',
      refundId: refund.refundId,
      status: refund.status
    };
  }

  async handleRefundFailed(webhookData) {
    const { refundId, errorMessage } = webhookData;

    const refund = await this.refundRepository.findByGatewayRefundId(refundId);
    if (!refund) {
      throw new Error(`Refund not found: ${refundId}`);
    }

    if (refund.status !== 'FAILED') {
      refund.fail({ webhookError: errorMessage });
      await this.refundRepository.update(refund);

      await this.eventPublisher.publish('REFUND_FAILED', {
        refundId: refund.refundId,
        paymentId: refund.paymentId,
        error: errorMessage,
        failedAt: new Date()
      });
    }

    return {
      processed: true,
      event: 'refund.failed',
      refundId: refund.refundId,
      status: refund.status
    };
  }

  async handleChargeDisputed(webhookData) {
    const { transactionId, disputeId, reason, amount } = webhookData;

    const payment = await this.paymentRepository.findByGatewayTransactionId(transactionId);
    if (!payment) {
      throw new Error(`Payment not found for transaction: ${transactionId}`);
    }

    // Create dispute record (you might want to create a Dispute entity)
    const dispute = {
      disputeId,
      paymentId: payment.paymentId,
      transactionId,
      reason,
      amount,
      status: 'OPEN',
      createdAt: new Date()
    };

    await this.eventPublisher.publish('CHARGE_DISPUTED', {
      paymentId: payment.paymentId,
      orderId: payment.orderId,
      disputeId,
      reason,
      amount,
      disputedAt: new Date()
    });

    return {
      processed: true,
      event: 'charge.disputed',
      paymentId: payment.paymentId,
      disputeId
    };
  }

  parseWebhookPayload(provider, payload) {
    switch (provider) {
      case 'stripe':
        return this.parseStripeWebhook(payload);
      case 'paypal':
        return this.parsePayPalWebhook(payload);
      case 'momo':
        return this.parseMoMoWebhook(payload);
      default:
        throw new Error(`Unsupported webhook provider: ${provider}`);
    }
  }

  parseStripeWebhook(payload) {
    const event = payload;
    return {
      eventType: event.type,
      transactionId: event.data.object.id,
      amount: event.data.object.amount / 100, // Convert from cents
      currency: event.data.object.currency,
      status: event.data.object.status,
      metadata: event.data.object.metadata
    };
  }

  parsePayPalWebhook(payload) {
    const event = payload;
    return {
      eventType: event.event_type,
      transactionId: event.resource.id,
      amount: parseFloat(event.resource.amount.value),
      currency: event.resource.amount.currency_code,
      status: event.resource.status,
      metadata: event.resource
    };
  }

  parseMoMoWebhook(payload) {
    return {
      eventType: payload.resultCode === 0 ? 'payment.completed' : 'payment.failed',
      transactionId: payload.transId,
      amount: payload.amount,
      currency: 'VND',
      status: payload.resultCode === 0 ? 'success' : 'failed',
      errorMessage: payload.message,
      metadata: payload
    };
  }
}

module.exports = HandleWebhookUseCase;