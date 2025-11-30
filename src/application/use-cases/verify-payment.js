class VerifyPaymentUseCase {
  constructor(
    paymentRepository,
    transactionRepository,
    paymentDomainService,
    eventPublisher
  ) {
    this.paymentRepository = paymentRepository;
    this.transactionRepository = transactionRepository;
    this.paymentDomainService = paymentDomainService;
    this.eventPublisher = eventPublisher;
  }

  async execute(command) {
    const { paymentId, gateway } = command;

    try {
      // Get payment
      const payment = await this.paymentRepository.findById(paymentId);
      if (!payment) {
        throw new Error('Payment not found');
      }

      // Verify payment with gateway
      const verificationResult = await this.paymentDomainService.verifyPayment(
        paymentId,
        gateway
      );

      const { payment: updatedPayment, verificationResult: gatewayResponse } = verificationResult;

      // Publish verification event
      await this.eventPublisher.publish('PAYMENT_VERIFIED', {
        paymentId,
        status: updatedPayment.status,
        gatewayResponse,
        verifiedAt: new Date()
      });

      return {
        success: true,
        paymentId,
        status: updatedPayment.status,
        amount: updatedPayment.amount,
        currency: updatedPayment.currency,
        gatewayTransactionId: updatedPayment.gatewayTransactionId,
        verifiedAt: updatedPayment.updatedAt,
        gatewayResponse
      };

    } catch (error) {
      await this.eventPublisher.publish('PAYMENT_VERIFICATION_FAILED', {
        paymentId,
        error: error.message,
        failedAt: new Date()
      });

      throw error;
    }
  }

  async verifyByOrderId(command) {
    const { orderId } = command;

    try {
      // Find payment by order ID
      const payments = await this.paymentRepository.findByOrderId(orderId);
      if (payments.length === 0) {
        throw new Error('No payments found for order');
      }

      // Get the most recent payment
      const payment = payments.sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
      )[0];

      return this.execute({
        paymentId: payment.paymentId,
        gateway: payment.gateway
      });

    } catch (error) {
      throw error;
    }
  }

  async verifyByTransactionId(command) {
    const { gatewayTransactionId, gateway } = command;

    try {
      // Find payment by gateway transaction ID
      const payment = await this.paymentRepository.findByGatewayTransactionId(gatewayTransactionId);
      if (!payment) {
        throw new Error('Payment not found for transaction ID');
      }

      return this.execute({
        paymentId: payment.paymentId,
        gateway
      });

    } catch (error) {
      throw error;
    }
  }
}

module.exports = VerifyPaymentUseCase;