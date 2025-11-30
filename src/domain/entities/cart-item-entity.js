const { v4: uuidv4 } = require('uuid');

class CartItem {
  constructor({ id, cartId, productId, productName, unitPrice, quantity, specialInstructions, addedAt }) {
    this._id = id || uuidv4();
    this._cartId = cartId;
    this._productId = productId;
    this._productName = productName;
    this._unitPrice = unitPrice;
    this._quantity = quantity;
    this._specialInstructions = specialInstructions || '';
    this._addedAt = addedAt || new Date();
    this._totalPrice = quantity * unitPrice;
  }

  // Getters
  get id() { return this._id; }
  get cartId() { return this._cartId; }
  get productId() { return this._productId; }
  get productName() { return this._productName; }
  get unitPrice() { return this._unitPrice; }
  get quantity() { return this._quantity; }
  get specialInstructions() { return this._specialInstructions; }
  get addedAt() { return this._addedAt; }
  get totalPrice() { return this._totalPrice; }

  // Business logic
  updateQuantity(newQuantity) {
    if (newQuantity <= 0) {
      throw new Error('Quantity must be greater than 0');
    }
    
    this._quantity = newQuantity;
    this._totalPrice = this._quantity * this._unitPrice;
  }

  updateUnitPrice(newUnitPrice) {
    if (newUnitPrice < 0) {
      throw new Error('Unit price cannot be negative');
    }
    
    this._unitPrice = newUnitPrice;
    this._totalPrice = this._quantity * this._unitPrice;
  }

  updateSpecialInstructions(instructions) {
    this._specialInstructions = instructions;
  }

  validate() {
    const errors = [];

    if (!this._productId) {
      errors.push('Product ID is required');
    }

    if (!this._productName) {
      errors.push('Product name is required');
    }

    if (!this._quantity || this._quantity <= 0) {
      errors.push('Valid quantity is required');
    }

    if (!this._unitPrice || this._unitPrice < 0) {
      errors.push('Valid unit price is required');
    }

    return errors;
  }

  toJSON() {
    return {
      id: this._id,
      cartId: this._cartId,
      productId: this._productId,
      productName: this._productName,
      unitPrice: this._unitPrice,
      quantity: this._quantity,
      specialInstructions: this._specialInstructions,
      totalPrice: this._totalPrice,
      addedAt: this._addedAt
    };
  }
}

module.exports = CartItem;