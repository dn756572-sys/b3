class CartDTO {
  constructor(cart) {
    this.id = cart.id;
    this.userId = cart.userId;
    this.items = cart.items;
    this.itemCount = cart.itemCount;
    this.totalAmount = cart.totalAmount;
    this.isEmpty = cart.isEmpty;
    this.createdAt = cart.createdAt;
    this.updatedAt = cart.updatedAt;
  }

  static fromDomain(cart) {
    return new CartDTO(cart.toJSON());
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      items: this.items,
      itemCount: this.itemCount,
      totalAmount: this.totalAmount,
      isEmpty: this.isEmpty,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

class CartItemDTO {
  constructor({ productId, productName, unitPrice, quantity, specialInstructions }) {
    this.productId = productId;
    this.productName = productName;
    this.unitPrice = unitPrice;
    this.quantity = quantity;
    this.specialInstructions = specialInstructions;
    this.totalPrice = unitPrice * quantity;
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
      unitPrice: this.unitPrice,
      quantity: this.quantity,
      specialInstructions: this.specialInstructions,
      totalPrice: this.totalPrice
    };
  }
}

class AddToCartDTO {
  constructor({ productId, quantity, specialInstructions }) {
    this.productId = productId;
    this.quantity = quantity || 1;
    this.specialInstructions = specialInstructions || '';
  }

  validate() {
    const errors = [];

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

    return errors;
  }

  toCommand(userId) {
    return {
      userId,
      productId: this.productId,
      quantity: this.quantity,
      specialInstructions: this.specialInstructions
    };
  }
}

module.exports = { CartDTO, CartItemDTO, AddToCartDTO };