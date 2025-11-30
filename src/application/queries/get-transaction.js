class GetTransactionQuery {
  constructor({
    transactionId = null,
    paymentId = null,
    gatewayTransactionId = null,
    type = null,
    correlationId = null
  }) {
    this.transactionId = transactionId;
    this.paymentId = paymentId;
    this.gatewayTransactionId = gatewayTransactionId;
    this.type = type;
    this.correlationId = correlationId;

    this.validate();
  }

  validate() {
    if (!this.transactionId && !this.paymentId && !this.gatewayTransactionId) {
      throw new Error('One of transactionId, paymentId, or gatewayTransactionId is required');
    }
  }

  toJSON() {
    return {
      transactionId: this.transactionId,
      paymentId: this.paymentId,
      gatewayTransactionId: this.gatewayTransactionId,
      type: this.type,
      correlationId: this.correlationId
    };
  }
}

class GetTransactionQueryHandler {
  constructor(transactionRepository, paymentRepository) {
    this.transactionRepository = transactionRepository;
    this.paymentRepository = paymentRepository;
  }

  async execute(query) {
    let transaction;

    if (query.transactionId) {
      transaction = await this.transactionRepository.findById(query.transactionId);
    } else if (query.gatewayTransactionId) {
      transaction = await this.transactionRepository.findByGatewayId(query.gatewayTransactionId);
    } else if (query.paymentId) {
      const transactions = await this.transactionRepository.findByPaymentId(query.paymentId);
      if (query.type) {
        transaction = transactions.find(t => t.type === query.type);
      } else {
        // Return the most recent transaction
        transaction = transactions.sort((a, b) => 
          new Date(b.createdAt) - new Date(a.createdAt)
        )[0];
      }
    }

    if (!transaction) {
      throw new Error('Transaction not found');
    }

    const payment = await this.paymentRepository.findById(transaction.paymentId);

    return {
      transaction: transaction.getTransactionDetails(),
      payment: {
        paymentId: payment.paymentId,
        orderId: payment.orderId,
        userId: payment.userId,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status
      }
    };
  }
}

module.exports = {
  GetTransactionQuery,
  GetTransactionQueryHandler
};