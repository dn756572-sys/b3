const { v4: uuidv4 } = require('uuid');

class Payment {
  constructor({
    paymentId = uuidv4(),
    orderId,
    userId,
    amount,
    currency = 'VND',
    paymentMethod,
    status = 'PENDING',
    gateway = null,
    gatewayTransactionId = null,
    gatewayResponse = null,
    metadata = {},
    createdAt = new Date(),
    updatedAt = new Date()
  }) {
    this.paymentId = paymentId;
    this.orderId = orderId;
    this.userId = userId;
    this.amount = amount;
    this.currency = currency;
    this.paymentMethod = paymentMethod;
    this.status = status;
    this.gateway = gateway;
    this.gatewayTransactionId = gatewayTransactionId;
    this.gatewayResponse = gatewayResponse;
    this.metadata = metadata;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    
    this.validate();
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
    
    if (!this.paymentMethod) {
      errors.push('Payment method is required');
    }
    
    const validMethods = ['CREDIT_CARD', 'DEBIT_CARD', 'PAYPAL', 'MOMO', 'CASH'];
    if (!validMethods.includes(this.paymentMethod)) {
      errors.push(`Invalid payment method. Must be one of: ${validMethods.join(', ')}`);
    }
    
    const validStatuses = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED', 'CANCELLED'];
    if (!validStatuses.includes(this.status)) {
      errors.push(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }
    
    if (errors.length > 0) {
      throw new Error(`Payment validation failed: ${errors.join(', ')}`);
    }
  }

  // Business logic methods
  process() {
    if (this.status !== 'PENDING') {
      throw new Error(`Cannot process payment in ${this.status} status`);
    }
    
    this.status = 'PROCESSING';
    this.updatedAt = new Date();
  }

  complete(gatewayTransactionId, gatewayResponse = null) {
    if (this.status !== 'PROCESSING') {
      throw new Error(`Cannot complete payment in ${this.status} status`);
    }
    
    this.status = 'COMPLETED';
    this.gatewayTransactionId = gatewayTransactionId;
    this.gatewayResponse = gatewayResponse;
    this.updatedAt = new Date();
  }

  fail(gatewayResponse = null) {
    if (!['PENDING', 'PROCESSING'].includes(this.status)) {
      throw new Error(`Cannot fail payment in ${this.status} status`);
    }
    
    this.status = 'FAILED';
    this.gatewayResponse = gatewayResponse;
    this.updatedAt = new Date();
  }

  cancel() {
    if (!['PENDING', 'PROCESSING'].includes(this.status)) {
      throw new Error(`Cannot cancel payment in ${this.status} status`);
    }
    
    this.status = 'CANCELLED';
    this.updatedAt = new Date();
  }

  canRefund() {
    return this.status === 'COMPLETED' && this.amount > 0;
  }

  // Getters
  getPaymentDetails() {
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
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

  isSuccessful() {
    return this.status === 'COMPLETED';
  }

  isPending() {
    return this.status === 'PENDING' || this.status === 'PROCESSING';
  }

  isFailed() {
    return this.status === 'FAILED' || this.status === 'CANCELLED';
  }
}

module.exports = Payment;