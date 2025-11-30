class OrderItemDTO {
  constructor(orderItem) {
    this.id = orderItem.id;
    this.orderId = orderItem.orderId;
    this.productId = orderItem.productId;
    this.productName = orderItem.productName;
    this.quantity = orderItem.quantity;
    this.unitPrice = orderItem.unitPrice;
    this.totalPrice = orderItem.totalPrice;
    this.specialInstructions = orderItem.specialInstructions;
  }

  static fromDomain(orderItem) {
    return new OrderItemDTO(orderItem.toJSON());
  }

  static fromArray(orderItems) {
    return orderItems.map(item => OrderItemDTO.fromDomain(item));
  }

  toJSON() {
    return {
      id: this.id,
      orderId: this.orderId,
      productId: this.productId,
      productName: this.productName,
      quantity: this.quantity,
      unitPrice: this.unitPrice,
      totalPrice: this.totalPrice,
      specialInstructions: this.specialInstructions
    };
  }
}

class CreateOrderItemDTO {
  constructor({ productId, productName, quantity, unitPrice, specialInstructions }) {
    this.productId = productId;
    this.productName = productName;
    this.quantity = quantity;
    this.unitPrice = unitPrice;
    this.specialInstructions = specialInstructions || '';
  }

  validate() {
    const errors = [];

    if (!this.productId) {
      errors.push('Product ID is required');
    }

    if (!this.productName) {
      errors.push('Product name is required');
    }

    if (!this.quantity || this.quantity <= 0) {
      errors.push('Valid quantity is required');
    }

    if (!this.unitPrice || this.unitPrice < 0) {
      errors.push('Valid unit price is required');
    }

    if (this.specialInstructions && this.specialInstructions.length > 500) {
      errors.push('Special instructions too long');
    }

    return errors;
  }

  toJSON() {
    return {
      productId: this.productId,
      productName: this.productName,
      quantity: this.quantity,
      unitPrice: this.unitPrice,
      specialInstructions: this.specialInstructions,
      totalPrice: this.quantity * this.unitPrice
    };
  }
}

module.exports = { OrderItemDTO, CreateOrderItemDTO };