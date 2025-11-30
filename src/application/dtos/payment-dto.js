class PaymentDTO {
  constructor(payment) {
    this.paymentId = payment.paymentId;
    this.orderId = payment.orderId;
    this.userId = payment.userId;
    this.amount = payment.amount;
    this.currency = payment.currency;
    this.paymentMethod = payment.paymentMethod;
    this.status = payment.status;
    this.gateway = payment.gateway;
    this.gatewayTransactionId = payment.gatewayTransactionId;
    this.createdAt = payment.createdAt;
    this.updatedAt = payment.updatedAt;
    this.metadata = payment.metadata;
  }

  toResponse() {
    return {
      paymentId: this.paymentId,
      orderId: this.orderId,
      userId: this.userId,
      amount: this.amount,
      currency: this.currency,
      paymentMethod: this.paymentMethod,
      status: this.status,
      gateway: this.gateway,
      gatewayTransactionId: this.gatewayTransactionId,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
      metadata: this.metadata
    };
  }

  toSummary() {
    return {
      paymentId: this.paymentId,
      orderId: this.orderId,
      amount: this.amount,
      currency: this.currency,
      status: this.status,
      paymentMethod: this.paymentMethod,
      createdAt: this.createdAt.toISOString()
    };
  }
}

class CreatePaymentDTO {
  constructor(data) {
    this.orderId = data.orderId;
    this.userId = data.userId;
    this.amount = data.amount;
    this.currency = data.currency || 'VND';
    this.paymentMethod = data.paymentMethod;
    this.gateway = data.gateway;
    this.metadata = data.metadata || {};
  }

  validate() {
    const errors = [];

    if (!this.orderId) {
      errors.push('Order ID is required');
    }

    if (!this.userId) {
      errors.push('User ID is required');
    }

    if (!this.amount || this.amount <= 0) {
      errors.push('Valid amount is required');
    }

    if (!this.paymentMethod || !this.paymentMethod.type) {
      errors.push('Payment method is required');
    }

    if (!this.gateway) {
      errors.push('Payment gateway is required');
    }

    if (errors.length > 0) {
      throw new Error(`Payment validation failed: ${errors.join(', ')}`);
    }

    return true;
  }

  toCommand(correlationId = null) {
    return {
      orderId: this.orderId,
      userId: this.userId,
      amount: this.amount,
      currency: this.currency,
      paymentMethod: this.paymentMethod,
      gateway: this.gateway,
      metadata: this.metadata,
      correlationId
    };
  }
}

class PaymentResponseDTO {
  static fromPayment(payment, transactions = [], refunds = []) {
    const baseResponse = {
      paymentId: payment.paymentId,
      orderId: payment.orderId,
      userId: payment.userId,
      amount: payment.amount,
      currency: payment.currency,
      paymentMethod: payment.paymentMethod,
      status: payment.status,
      gateway: payment.gateway,
      gatewayTransactionId: payment.gatewayTransactionId,
      createdAt: payment.createdAt.toISOString(),
      updatedAt: payment.updatedAt.toISOString(),
      metadata: payment.metadata
    };

    if (transactions.length > 0) {
      baseResponse.transactions = transactions.map(transaction => ({
        transactionId: transaction.transactionId,
        type: transaction.type,
        amount: transaction.amount,
        status: transaction.status,
        gatewayTransactionId: transaction.gatewayTransactionId,
        createdAt: transaction.createdAt.toISOString()
      }));
    }

    if (refunds.length > 0) {
      baseResponse.refunds = refunds.map(refund => ({
        refundId: refund.refundId,
        amount: refund.amount,
        reason: refund.reason,
        status: refund.status,
        gatewayRefundId: refund.gatewayRefundId,
        processedBy: refund.processedBy,
        createdAt: refund.createdAt.toISOString(),
        processedAt: refund.processedAt ? refund.processedAt.toISOString() : null
      }));
    }

    return baseResponse;
  }

  static fromList(payments) {
    return payments.map(payment => ({
      paymentId: payment.paymentId,
      orderId: payment.orderId,
      userId: payment.userId,
      amount: payment.amount,
      currency: payment.currency,
      paymentMethod: payment.paymentMethod,
      status: payment.status,
      gateway: payment.gateway,
      createdAt: payment.createdAt.toISOString(),
      updatedAt: payment.updatedAt.toISOString()
    }));
  }
}

module.exports = {
  PaymentDTO,
  CreatePaymentDTO,
  PaymentResponseDTO
};