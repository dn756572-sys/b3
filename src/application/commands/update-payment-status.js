class UpdatePaymentStatusCommand {
  constructor({
    paymentId,
    status,
    gatewayTransactionId = null,
    gatewayResponse = null,
    correlationId = null
  }) {
    this.paymentId = paymentId;
    this.status = status;
    this.gatewayTransactionId = gatewayTransactionId;
    this.gatewayResponse = gatewayResponse;
    this.correlationId = correlationId;
    this.timestamp = new Date();

    this.validate();
  }

  validate() {
    const errors = [];

    if (!this.paymentId) {
      errors.push('Payment ID is required');
    }

    if (!this.status) {
      errors.push('Status is required');
    }

    const validStatuses = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED', 'CANCELLED'];
    if (!validStatuses.includes(this.status)) {
      errors.push(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }

    if (this.status === 'COMPLETED' && !this.gatewayTransactionId) {
      errors.push('Gateway transaction ID is required for completed payments');
    }

    if (errors.length > 0) {
      throw new Error(`UpdatePaymentStatusCommand validation failed: ${errors.join(', ')}`);
    }
  }

  toJSON() {
    return {
      paymentId: this.paymentId,
      status: this.status,
      gatewayTransactionId: this.gatewayTransactionId,
      gatewayResponse: this.gatewayResponse,
      correlationId: this.correlationId,
      timestamp: this.timestamp
    };
  }
}

module.exports = UpdatePaymentStatusCommand;