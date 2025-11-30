class ProcessRefundUseCase {
  constructor(
    paymentRepository,
    refundRepository,
    transactionRepository,
    refundProcessor,
    eventPublisher
  ) {
    this.paymentRepository = paymentRepository;
    this.refundRepository = refundRepository;
    this.transactionRepository = transactionRepository;
    this.refundProcessor = refundProcessor;
    this.eventPublisher = eventPublisher;
  }

  async execute(command) {
    const {
      paymentId,
      amount,
      reason,
      processedBy,
      items = null
    } = command;

    try {
      let refundResult;

      if (items && items.length > 0) {
        // Process partial refund based on items
        refundResult = await this.refundProcessor.partialRefund(paymentId, items);
      } else {
        // Process full or specific amount refund
        refundResult = await this.refundProcessor.processRefund({
          paymentId,
          amount,
          reason,
          processedBy
        });
      }

      // Publish refund processed event
      await this.eventPublisher.publish('REFUND_PROCESSED', {
        refundId: refundResult.refundId,
        paymentId,
        amount: refundResult.amount,
        reason,
        processedBy,
        status: refundResult.status,
        gatewayRefundId: refundResult.gatewayRefundId,
        processedAt: new Date()
      });

      return {
        success: true,
        refundId: refundResult.refundId,
        amount: refundResult.amount,
        status: refundResult.status,
        gatewayRefundId: refundResult.gatewayRefundId
      };

    } catch (error) {
      // Publish refund failed event
      await this.eventPublisher.publish('REFUND_FAILED', {
        paymentId,
        amount,
        reason,
        processedBy,
        error: error.message,
        failedAt: new Date()
      });

      throw error;
    }
  }
}

module.exports = ProcessRefundUseCase;