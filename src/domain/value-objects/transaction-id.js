class TransactionId {
  constructor(value) {
    if (!value) {
      throw new Error('Transaction ID cannot be empty');
    }
    
    if (typeof value !== 'string') {
      throw new Error('Transaction ID must be a string');
    }
    
    if (value.length < 5 || value.length > 50) {
      throw new Error('Transaction ID must be between 5 and 50 characters');
    }
    
    // Validate format based on gateway
    if (!this.isValidFormat(value)) {
      throw new Error('Invalid transaction ID format');
    }
    
    this.value = value;
  }

  isValidFormat(value) {
    // Common transaction ID patterns
    const patterns = [
      /^txn_[a-zA-Z0-9_]+$/, // Custom format
      /^ch_[a-zA-Z0-9_]+$/,  // Stripe charge
      /^py_[a-zA-Z0-9_]+$/,  // PayPal
      /^momo_[a-zA-Z0-9_]+$/, // MoMo
      /^[a-zA-Z0-9]{8,}$/    // Generic alphanumeric
    ];
    
    return patterns.some(pattern => pattern.test(value));
  }

  toString() {
    return this.value;
  }

  valueOf() {
    return this.value;
  }

  equals(other) {
    if (!(other instanceof TransactionId)) {
      return false;
    }
    return this.value === other.value;
  }

  // Generate a new transaction ID
  static generate(gateway = 'custom') {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 9);
    
    const prefixes = {
      stripe: 'ch_',
      paypal: 'py_',
      momo: 'momo_',
      custom: 'txn_'
    };
    
    const prefix = prefixes[gateway] || 'txn_';
    return new TransactionId(`${prefix}${timestamp}${random}`);
  }
}

module.exports = TransactionId;