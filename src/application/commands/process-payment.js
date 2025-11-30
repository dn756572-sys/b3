class ProcessPaymentCommand {
  constructor({
    orderId,
    userId,
    amount,
    currency = 'VND',
    paymentMethod,
    gateway,
    metadata = {},
    correlationId = null
  }) {
    this.orderId = orderId;
    this.userId = userId;
    this.amount = amount;
    this.currency = currency;
    this.paymentMethod = paymentMethod;
    this.gateway = gateway;
    this.metadata = metadata;
    this.correlationId = correlationId;
    this.timestamp = new Date();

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

    if (!this.paymentMethod || !this.paymentMethod.type) {
      errors.push('Payment method is required');
    }

    if (!this.gateway) {
      errors.push('Payment gateway is required');
    }

    const validGateways = ['STRIPE', 'PAYPAL', 'MOMO', 'CASH'];
    if (!validGateways.includes(this.gateway.toUpperCase())) {
      errors.push(`Invalid gateway. Must be one of: ${validGateways.join(', ')}`);
    }

    if (errors.length > 0) {
      throw new Error(`ProcessPaymentCommand validation failed: ${errors.join(', ')}`);
    }
  }

  toJSON() {
    return {
      orderId: this.orderId,
      userId: this.userId,
      amount: this.amount,
      currency: this.currency,
      paymentMethod: this.paymentMethod,
      gateway: this.gateway,
      metadata: this.metadata,
      correlationId: this.correlationId,
      timestamp: this.timestamp
    };
  }
}

module.exports = ProcessPaymentCommand;