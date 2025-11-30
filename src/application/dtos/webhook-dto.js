class WebhookDTO {
  constructor(data) {
    this.provider = data.provider;
    this.payload = data.payload;
    this.headers = data.headers || {};
    this.signature = data.signature;
    this.receivedAt = new Date();
  }

  validate() {
    const errors = [];

    if (!this.provider) {
      errors.push('Webhook provider is required');
    }

    if (!this.payload) {
      errors.push('Webhook payload is required');
    }

    const validProviders = ['stripe', 'paypal', 'momo'];
    if (!validProviders.includes(this.provider.toLowerCase())) {
      errors.push(`Invalid webhook provider. Must be one of: ${validProviders.join(', ')}`);
    }

    if (errors.length > 0) {
      throw new Error(`Webhook validation failed: ${errors.join(', ')}`);
    }

    return true;
  }

  toCommand() {
    return {
      provider: this.provider,
      payload: this.payload,
      headers: this.headers,
      signature: this.signature
    };
  }
}

class WebhookResponseDTO {
  static fromResult(result) {
    return {
      processed: result.processed,
      event: result.event,
      paymentId: result.paymentId,
      refundId: result.refundId,
      status: result.status,
      processedAt: new Date().toISOString()
    };
  }

  static fromError(error, provider) {
    return {
      processed: false,
      error: error.message,
      provider,
      failedAt: new Date().toISOString()
    };
  }
}

class WebhookVerificationDTO {
  constructor(data) {
    this.provider = data.provider;
    this.payload = data.payload;
    this.signature = data.signature;
    this.secret = data.secret;
  }

  validate() {
    const errors = [];

    if (!this.provider) {
      errors.push('Provider is required');
    }

    if (!this.payload) {
      errors.push('Payload is required');
    }

    if (!this.signature) {
      errors.push('Signature is required');
    }

    if (errors.length > 0) {
      throw new Error(`Webhook verification validation failed: ${errors.join(', ')}`);
    }

    return true;
  }
}

module.exports = {
  WebhookDTO,
  WebhookResponseDTO,
  WebhookVerificationDTO
};