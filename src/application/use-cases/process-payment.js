class ProcessPaymentUseCase {
  constructor(
    paymentRepository,
    transactionRepository,
    paymentProcessor,
    eventPublisher
  ) {
    this.paymentRepository = paymentRepository;
    this.transactionRepository = transactionRepository;
    this.paymentProcessor = paymentProcessor;
    this.eventPublisher = eventPublisher;
  }

  async execute(command) {
    const {
      orderId,
      userId,
      amount,
      currency,
      paymentMethod,
      gateway,
      metadata = {}
    } = command;

    try {
      // Create payment entity
      const Payment = require('../../domain/entities/payment-entity');
      const payment = new Payment({
        orderId,
        userId,
        amount,
        currency,
        paymentMethod: paymentMethod.type,
        gateway,
        metadata
      });

      // Save initial payment record
      await this.paymentRepository.save(payment);

      // Publish payment created event
      await this.eventPublisher.publish('PAYMENT_CREATED', {
        paymentId: payment.paymentId,
        orderId,
        userId,
        amount,
        currency,
        status: payment.status,
        createdAt: payment.createdAt
      });

      // Process payment
      const paymentResult = await this.paymentProcessor.processPayment({
        paymentId: payment.paymentId,
        amount,
        currency,
        paymentMethod,
        gateway,
        metadata: {
          orderId,
          userId,
          ...metadata
        }
      });

      // Update payment with gateway response
      if (paymentResult.success) {
        payment.complete(
          paymentResult.gatewayTransactionId,
          paymentResult.gatewayResponse
        );
      } else {
        payment.fail(paymentResult.gatewayResponse);
      }

      await this.paymentRepository.update(payment);

      // Publish payment processed event
      await this.eventPublisher.publish('PAYMENT_PROCESSED', {
        paymentId: payment.paymentId,
        orderId,
        userId,
        amount,
        currency,
        status: payment.status,
        gatewayTransactionId: payment.gatewayTransactionId,
        gatewayResponse: payment.gatewayResponse
      });

      return {
        success: true,
        paymentId: payment.paymentId,
        status: payment.status,
        gatewayTransactionId: payment.gatewayTransactionId,
        amount: payment.amount,
        currency: payment.currency,
        processedAt: payment.updatedAt
      };

    } catch (error) {
      // Publish payment failed event
      await this.eventPublisher.publish('PAYMENT_FAILED', {
        orderId,
        userId,
        amount,
        currency,
        error: error.message,
        failedAt: new Date()
      });

      throw error;
    }
  }
}

module.exports = ProcessPaymentUseCase;