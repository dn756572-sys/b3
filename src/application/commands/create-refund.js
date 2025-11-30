class CreateRefundCommand {
  constructor({
    paymentId,
    amount = null,
    reason,
    processedBy,
    items = null,
    correlationId = null
  }) {
    this.paymentId = paymentId;
    this.amount = amount;
    this.reason = reason;
    this.processedBy = processedBy;
    this.items = items;
    this.correlationId = correlationId;
    this.timestamp = new Date();

    this.validate();
  }

  validate() {
    const errors = [];

    if (!this.paymentId) {
      errors.push('Payment ID is required');
    }

    if (!this.amount && (!this.items || this.items.length === 0)) {
      errors.push('Either amount or items must be provided');
    }

    if (this.amount && this.amount <= 0) {
      errors.push('Valid amount is required');
    }

    if (!this.reason) {
      errors.push('Refund reason is required');
    }

    if (!this.processedBy) {
      errors.push('Processed by information is required');
    }

    if (this.items && this.items.length > 0) {
      const itemErrors = this.items.map((item, index) => {
        const itemErrors = [];
        if (!item.name) itemErrors.push('name');
        if (!item.quantity || item.quantity <= 0) itemErrors.push('quantity');
        if (!item.unitPrice || item.unitPrice <= 0) itemErrors.push('unitPrice');
        
        return itemErrors.length > 0 ? 
          `Item ${index + 1} missing: ${itemErrors.join(', ')}` : null;
      }).filter(error => error !== null);

      errors.push(...itemErrors);
    }

    if (errors.length > 0) {
      throw new Error(`CreateRefundCommand validation failed: ${errors.join(', ')}`);
    }
  }

  toJSON() {
    return {
      paymentId: this.paymentId,
      amount: this.amount,
      reason: this.reason,
      processedBy: this.processedBy,
      items: this.items,
      correlationId: this.correlationId,
      timestamp: this.timestamp
    };
  }
}

module.exports = CreateRefundCommand;