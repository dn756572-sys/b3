class OrderDTO {
  constructor(order) {
    this.id = order.id;
    this.userId = order.userId;
    this.orderNumber = order.orderNumber;
    this.totalAmount = order.totalAmount;
    this.status = order.status;
    this.deliveryAddress = order.deliveryAddress;
    this.customerNotes = order.customerNotes;
    this.estimatedDeliveryTime = order.estimatedDeliveryTime;
    this.actualDeliveryTime = order.actualDeliveryTime;
    this.items = order.items;
    this.statusHistory = order.statusHistory;
    this.canBeModified = order.canBeModified;
    this.canBeCancelled = order.canBeCancelled;
    this.createdAt = order.createdAt;
    this.updatedAt = order.updatedAt;
  }

  static fromDomain(order) {
    return new OrderDTO(order.toJSON());
  }

  static fromArray(orders) {
    return orders.map(order => OrderDTO.fromDomain(order));
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      orderNumber: this.orderNumber,
      totalAmount: this.totalAmount,
      status: this.status,
      deliveryAddress: this.deliveryAddress,
      customerNotes: this.customerNotes,
      estimatedDeliveryTime: this.estimatedDeliveryTime,
      actualDeliveryTime: this.actualDeliveryTime,
      items: this.items,
      statusHistory: this.statusHistory,
      canBeModified: this.canBeModified,
      canBeCancelled: this.canBeCancelled,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

class CreateOrderDTO {
  constructor({ deliveryAddress, customerNotes, paymentMethod }) {
    this.deliveryAddress = deliveryAddress;
    this.customerNotes = customerNotes;
    this.paymentMethod = paymentMethod;
  }

  validate() {
    const errors = [];

    if (!this.deliveryAddress) {
      errors.push('Delivery address is required');
    }

    if (this.deliveryAddress) {
      const addressErrors = this.validateAddress(this.deliveryAddress);
      errors.push(...addressErrors);
    }

    if (this.customerNotes && this.customerNotes.length > 500) {
      errors.push('Customer notes too long');
    }

    if (!this.paymentMethod) {
      errors.push('Payment method is required');
    }

    const validPaymentMethods = ['CreditCard', 'DebitCard', 'PayPal', 'MoMo', 'Cash'];
    if (!validPaymentMethods.includes(this.paymentMethod)) {
      errors.push(`Invalid payment method. Must be one of: ${validPaymentMethods.join(', ')}`);
    }

    return errors;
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

  toCommand(userId) {
    return {
      userId,
      deliveryAddress: this.deliveryAddress,
      customerNotes: this.customerNotes,
      paymentMethod: this.paymentMethod
    };
  }
}

module.exports = { OrderDTO, CreateOrderDTO };