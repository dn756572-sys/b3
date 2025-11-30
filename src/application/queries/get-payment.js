class GetPaymentQuery {
  constructor({
    paymentId = null,
    orderId = null,
    gatewayTransactionId = null,
    includeTransactions = false,
    includeRefunds = false,
    correlationId = null
  }) {
    this.paymentId = paymentId;
    this.orderId = orderId;
    this.gatewayTransactionId = gatewayTransactionId;
    this.includeTransactions = includeTransactions;
    this.includeRefunds = includeRefunds;
    this.correlationId = correlationId;

    this.validate();
  }

  validate() {
    if (!this.paymentId && !this.orderId && !this.gatewayTransactionId) {
      throw new Error('One of paymentId, orderId, or gatewayTransactionId is required');
    }
  }

  toJSON() {
    return {
      paymentId: this.paymentId,
      orderId: this.orderId,
      gatewayTransactionId: this.gatewayTransactionId,
      includeTransactions: this.includeTransactions,
      includeRefunds: this.includeRefunds,
      correlationId: this.correlationId
    };
  }
}

class GetPaymentQueryHandler {
  constructor(
    paymentRepository,
    transactionRepository,
    refundRepository
  ) {
    this.paymentRepository = paymentRepository;
    this.transactionRepository = transactionRepository;
    this.refundRepository = refundRepository;
  }

  async execute(query) {
    let payment;

    if (query.paymentId) {
      payment = await this.paymentRepository.findById(query.paymentId);
    } else if (query.orderId) {
      const payments = await this.paymentRepository.findByOrderId(query.orderId);
      payment = payments.length > 0 ? payments[0] : null;
    } else if (query.gatewayTransactionId) {
      payment = await this.paymentRepository.findByGatewayTransactionId(query.gatewayTransactionId);
    }

    if (!payment) {
      throw new Error('Payment not found');
    }

    const result = {
      payment: payment.getPaymentDetails()
    };

    if (query.includeTransactions) {
      const transactions = await this.transactionRepository.findByPaymentId(payment.paymentId);
      result.transactions = transactions.map(t => t.getTransactionDetails());
    }

    if (query.includeRefunds) {
      const refunds = await this.refundRepository.findByPaymentId(payment.paymentId);
      result.refunds = refunds.map(r => r.getRefundDetails());
    }

    return result;
  }
}

module.exports = {
  GetPaymentQuery,
  GetPaymentQueryHandler
};