const { v4: uuidv4 } = require('uuid');

class OrderItem {
  constructor({ 
    id, 
    orderId, 
    productId, 
    productName, 
    quantity, 
    unitPrice, 
    totalPrice, 
    specialInstructions 
  }) {
    this._id = id || uuidv4();
    this._orderId = orderId;
    this._productId = productId;
    this._productName = productName;
    this._quantity = quantity;
    this._unitPrice = unitPrice;
    this._totalPrice = totalPrice || quantity * unitPrice;
    this._specialInstructions = specialInstructions || '';
  }

  // Getters
  get id() { return this._id; }
  get orderId() { return this._orderId; }
  get productId() { return this._productId; }
  get productName() { return this._productName; }
  get quantity() { return this._quantity; }
  get unitPrice() { return this._unitPrice; }
  get totalPrice() { return this._totalPrice; }
  get specialInstructions() { return this._specialInstructions; }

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
      orderId: this._orderId,
      productId: this._productId,
      productName: this._productName,
      quantity: this._quantity,
      unitPrice: this._unitPrice,
      totalPrice: this._totalPrice,
      specialInstructions: this._specialInstructions
    };
  }
}

module.exports = OrderItem;