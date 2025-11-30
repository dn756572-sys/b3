const { v4: uuidv4 } = require('uuid');

class Cart {
  constructor({ id, userId, createdAt, updatedAt }) {
    this._id = id || uuidv4();
    this._userId = userId;
    this._createdAt = createdAt || new Date();
    this._updatedAt = updatedAt || new Date();
    this._items = [];
  }

  // Getters
  get id() { return this._id; }
  get userId() { return this._userId; }
  get createdAt() { return this._createdAt; }
  get updatedAt() { return this._updatedAt; }
  get items() { return [...this._items]; }
  get itemCount() { return this._items.reduce((count, item) => count + item.quantity, 0); }
  get totalAmount() { 
    return this._items.reduce((total, item) => total + item.totalPrice, 0); 
  }

  // Business logic methods
  addItem(productId, productName, unitPrice, quantity = 1, specialInstructions = '') {
    const existingItem = this._items.find(item => item.productId === productId);
    
    if (existingItem) {
      existingItem.updateQuantity(existingItem.quantity + quantity);
    } else {
      const CartItem = require('./cart-item-entity');
      const item = new CartItem({
        cartId: this._id,
        productId,
        productName,
        unitPrice,
        quantity,
        specialInstructions
      });
      this._items.push(item);
    }
    
    this._updatedAt = new Date();
  }

  removeItem(productId) {
    this._items = this._items.filter(item => item.productId !== productId);
    this._updatedAt = new Date();
  }

  updateItemQuantity(productId, quantity) {
    const item = this._items.find(item => item.productId === productId);
    
    if (item) {
      if (quantity <= 0) {
        this.removeItem(productId);
      } else {
        item.updateQuantity(quantity);
      }
      this._updatedAt = new Date();
    }
  }

  clear() {
    this._items = [];
    this._updatedAt = new Date();
  }

  isEmpty() {
    return this._items.length === 0;
  }

  getItem(productId) {
    return this._items.find(item => item.productId === productId);
  }

  validateItems() {
    const errors = [];
    
    for (const item of this._items) {
      const itemErrors = item.validate();
      if (itemErrors.length > 0) {
        errors.push(`Item ${item.productName}: ${itemErrors.join(', ')}`);
      }
    }
    
    return errors;
  }

  toJSON() {
    return {
      id: this._id,
      userId: this._userId,
      items: this._items.map(item => item.toJSON()),
      itemCount: this.itemCount,
      totalAmount: this.totalAmount,
      isEmpty: this.isEmpty(),
      createdAt: this._createdAt,
      updatedAt: this._updatedAt
    };
  }
}

module.exports = Cart;