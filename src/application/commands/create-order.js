class CreateOrderCommand {
  constructor({ userId, deliveryAddress, customerNotes, paymentMethod }) {
    this.userId = userId;
    this.deliveryAddress = deliveryAddress;
    this.customerNotes = customerNotes;
    this.paymentMethod = paymentMethod;
    
    this.validate();
  }

  validate() {
    const errors = [];

    if (!this.userId) {
      errors.push('User ID is required');
    }

    if (!this.deliveryAddress) {
      errors.push('Delivery address is required');
    }

    if (this.deliveryAddress) {
      const addressErrors = this.validateAddress(this.deliveryAddress);
      errors.push(...addressErrors);
    }

    if (!this.paymentMethod) {
      errors.push('Payment method is required');
    }

    if (errors.length > 0) {
      throw new Error(`Validation failed: ${errors.join(', ')}`);
    }
  }

  validateAddress(address) {
    const errors = [];

    if (!address.addressLine1 || address.addressLine1.trim().length < 5) {
      errors.push('Valid address line 1 is required');
    }

    if (!address.city || address.city.trim().length < 2) {
      errors.push('City is required');
    }

    if (!address.state || address.state.trim().length < 2) {
      errors.push('State is required');
    }

    if (!address.zipCode || address.zipCode.trim().length < 4) {
      errors.push('Valid zip code is required');
    }

    return errors;
  }

  toJSON() {
    return {
      userId: this.userId,
      deliveryAddress: this.deliveryAddress,
      customerNotes: this.customerNotes,
      paymentMethod: this.paymentMethod
    };
  }
}

module.exports = CreateOrderCommand;