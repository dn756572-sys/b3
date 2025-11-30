const { v4: uuidv4 } = require('uuid');

class Refund {
  constructor({
    refundId = uuidv4(),
    paymentId,
    amount,
    currency = 'VND',
    reason,
    status = 'PENDING',
    gatewayRefundId = null,
    gatewayResponse = null,
    processedBy = null,
    metadata = {},
    createdAt = new Date(),
    processedAt = null
  }) {
    this.refundId = refundId;
    this.paymentId = paymentId;
    this.amount = amount;
    this.currency = currency;
    this.reason = reason;
    this.status = status;
    this.gatewayRefundId = gatewayRefundId;
    this.gatewayResponse = gatewayResponse;
    this.processedBy = processedBy;
    this.metadata = metadata;
    this.createdAt = createdAt;
    this.processedAt = processedAt;
    
    this.validate();
  }

  validate() {
    const errors = [];
    
    if (!this.paymentId) {
      errors.push('Payment ID is required');
    }
    
    if (!this.amount || this.amount <= 0) {
      errors.push('Valid amount is required');
    }
    
    if (!this.reason) {
      errors.push('Refund reason is required');
    }
    
    const validStatuses = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'];
    if (!validStatuses.includes(this.status)) {
      errors.push(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }
    
    if (errors.length > 0) {
      throw new Error(`Refund validation failed: ${errors.join(', ')}`);
    }
  }

  // Business logic methods
  process(processedBy) {
    if (this.status !== 'PENDING') {
      throw new Error(`Cannot process refund in ${this.status} status`);
    }
    
    this.status = 'PROCESSING';
    this.processedBy = processedBy;
  }

  complete(gatewayRefundId, gatewayResponse = null) {
    if (this.status !== 'PROCESSING') {
      throw new Error(`Cannot complete refund in ${this.status} status`);
    }
    
    this.status = 'COMPLETED';
    this.gatewayRefundId = gatewayRefundId;
    this.gatewayResponse = gatewayResponse;
    this.processedAt = new Date();
  }

  fail(gatewayResponse = null) {
    if (!['PENDING', 'PROCESSING'].includes(this.status)) {
      throw new Error(`Cannot fail refund in ${this.status} status`);
    }
    
    this.status = 'FAILED';
    this.gatewayResponse = gatewayResponse;
    this.processedAt = new Date();
  }

  cancel() {
    if (this.status !== 'PENDING') {
      throw new Error(`Cannot cancel refund in ${this.status} status`);
    }
    
    this.status = 'CANCELLED';
  }

  canProcess() {
    return this.status === 'PENDING';
  }

  isCompleted() {
    return this.status === 'COMPLETED';
  }

  getRefundDetails() {
    return {
      refundId: this.refundId,
      paymentId: this.paymentId,
      amount: this.amount,
      currency: this.currency,
      reason: this.reason,
      status: this.status,
      gatewayRefundId: this.gatewayRefundId,
      processedBy: this.processedBy,
      createdAt: this.createdAt,
      processedAt: this.processedAt
    };
  }
}

module.exports = Refund;