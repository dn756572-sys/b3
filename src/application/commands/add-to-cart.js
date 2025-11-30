class AddToCartCommand {
  constructor({ userId, productId, quantity, specialInstructions }) {
    this.userId = userId;
    this.productId = productId;
    this.quantity = quantity || 1;
    this.specialInstructions = specialInstructions || '';
    
    this.validate();
  }

  validate() {
    const errors = [];

    if (!this.userId) {
      errors.push('User ID is required');
    }

    if (!this.productId) {
      errors.push('Product ID is required');
    }

    if (!this.quantity || this.quantity <= 0) {
      errors.push('Valid quantity is required');
    }

    if (this.quantity > 50) {
      errors.push('Maximum quantity per product is 50');
    }

    if (this.specialInstructions && this.specialInstructions.length > 500) {
      errors.push('Special instructions too long');
    }

    if (errors.length > 0) {
      throw new Error(`Validation failed: ${errors.join(', ')}`);
    }
  }

  toJSON() {
    return {
      userId: this.userId,
      productId: this.productId,
      quantity: this.quantity,
      specialInstructions: this.specialInstructions
    };
  }
}

module.exports = AddToCartCommand;