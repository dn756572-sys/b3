const { v4: uuidv4 } = require('uuid');

class Transaction {
  constructor({
    transactionId = uuidv4(),
    paymentId,
    type,
    amount,
    currency = 'VND',
    status = 'PENDING',
    gatewayTransactionId = null,
    gatewayResponse = null,
    metadata = {},
    createdAt = new Date()
  }) {
    this.transactionId = transactionId;
    this.paymentId = paymentId;
    this.type = type;
    this.amount = amount;
    this.currency = currency;
    this.status = status;
    this.gatewayTransactionId = gatewayTransactionId;
    this.gatewayResponse = gatewayResponse;
    this.metadata = metadata;
    this.createdAt = createdAt;
    
    this.validate();
  }

  validate() {
    const errors = [];
    
    if (!this.paymentId) {
      errors.push('Payment ID is required');
    }
    
    if (!this.type) {
      errors.push('Transaction type is required');
    }
    
    const validTypes = ['PAYMENT', 'REFUND', 'AUTHORIZATION', 'CAPTURE'];
    if (!validTypes.includes(this.type)) {
      errors.push(`Invalid transaction type. Must be one of: ${validTypes.join(', ')}`);
    }
    
    if (!this.amount || this.amount <= 0) {
      errors.push('Valid amount is required');
    }
    
    const validStatuses = ['PENDING', 'SUCCESS', 'FAILED', 'CANCELLED'];
    if (!validStatuses.includes(this.status)) {
      errors.push(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }
    
    if (errors.length > 0) {
      throw new Error(`Transaction validation failed: ${errors.join(', ')}`);
    }
  }

  // Business logic methods
  complete(gatewayTransactionId, gatewayResponse = null) {
    if (this.status !== 'PENDING') {
      throw new Error(`Cannot complete transaction in ${this.status} status`);
    }
    
    this.status = 'SUCCESS';
    this.gatewayTransactionId = gatewayTransactionId;
    this.gatewayResponse = gatewayResponse;
  }

  fail(gatewayResponse = null) {
    if (this.status !== 'PENDING') {
      throw new Error(`Cannot fail transaction in ${this.status} status`);
    }
    
    this.status = 'FAILED';
    this.gatewayResponse = gatewayResponse;
  }

  cancel() {
    if (this.status !== 'PENDING') {
      throw new Error(`Cannot cancel transaction in ${this.status} status`);
    }
    
    this.status = 'CANCELLED';
  }

  isSuccessful() {
    return this.status === 'SUCCESS';
  }

  isPending() {
    return this.status === 'PENDING';
  }

  getTransactionDetails() {
    return {
      transactionId: this.transactionId,
      paymentId: this.paymentId,
      type: this.type,
      amount: this.amount,
      currency: this.currency,
      status: this.status,
      gatewayTransactionId: this.gatewayTransactionId,
      createdAt: this.createdAt
    };
  }
}

module.exports = Transaction;