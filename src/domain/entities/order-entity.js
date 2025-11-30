const { v4: uuidv4 } = require('uuid');

class Order {
  constructor({ 
    id, 
    userId, 
    orderNumber, 
    totalAmount, 
    status = 'Pending', 
    deliveryAddress, 
    customerNotes, 
    estimatedDeliveryTime, 
    actualDeliveryTime, 
    createdAt, 
    updatedAt 
  }) {
    this._id = id || uuidv4();
    this._userId = userId;
    this._orderNumber = orderNumber || this.generateOrderNumber();
    this._totalAmount = totalAmount || 0;
    this._status = status;
    this._deliveryAddress = deliveryAddress;
    this._customerNotes = customerNotes;
    this._estimatedDeliveryTime = estimatedDeliveryTime;
    this._actualDeliveryTime = actualDeliveryTime;
    this._createdAt = createdAt || new Date();
    this._updatedAt = updatedAt || new Date();
    this._items = [];
    this._statusHistory = [];
  }

  // Getters
  get id() { return this._id; }
  get userId() { return this._userId; }
  get orderNumber() { return this._orderNumber; }
  get totalAmount() { return this._totalAmount; }
  get status() { return this._status; }
  get deliveryAddress() { return this._deliveryAddress; }
  get customerNotes() { return this._customerNotes; }
  get estimatedDeliveryTime() { return this._estimatedDeliveryTime; }
  get actualDeliveryTime() { return this._actualDeliveryTime; }
  get createdAt() { return this._createdAt; }
  get updatedAt() { return this._updatedAt; }
  get items() { return [...this._items]; }
  get statusHistory() { return [...this._statusHistory]; }

  // Business logic methods
  generateOrderNumber() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `ORD-${timestamp}-${random}`;
  }

  addItem(productId, productName, quantity, unitPrice, specialInstructions = '') {
    const OrderItem = require('./order-item-entity');
    const item = new OrderItem({
      orderId: this._id,
      productId,
      productName,
      quantity,
      unitPrice,
      specialInstructions
    });

    this._items.push(item);
    this.calculateTotalAmount();
    this._updatedAt = new Date();
  }

  removeItem(productId) {
    this._items = this._items.filter(item => item.productId !== productId);
    this.calculateTotalAmount();
    this._updatedAt = new Date();
  }

  updateItemQuantity(productId, quantity) {
    const item = this._items.find(item => item.productId === productId);
    if (item) {
      item.updateQuantity(quantity);
      this.calculateTotalAmount();
      this._updatedAt = new Date();
    }
  }

  calculateTotalAmount() {
    this._totalAmount = this._items.reduce((total, item) => {
      return total + item.totalPrice;
    }, 0);
  }

  updateStatus(newStatus, notes = '') {
    const validStatuses = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'OutForDelivery', 'Delivered', 'Cancelled'];
    
    if (!validStatuses.includes(newStatus)) {
      throw new Error(`Invalid status: ${newStatus}`);
    }

    // Business rules for status transitions
    if (this._status === 'Cancelled' && newStatus !== 'Cancelled') {
      throw new Error('Cannot change status of cancelled order');
    }

    if (this._status === 'Delivered' && newStatus !== 'Delivered') {
      throw new Error('Cannot change status of delivered order');
    }

    this._status = newStatus;
    this._updatedAt = new Date();

    // Add to status history
    this._statusHistory.push({
      status: newStatus,
      changedAt: new Date(),
      notes
    });

    // Set actual delivery time if delivered
    if (newStatus === 'Delivered') {
      this._actualDeliveryTime = new Date();
    }
  }

  cancelOrder(reason = '') {
    if (this._status === 'Delivered') {
      throw new Error('Cannot cancel delivered order');
    }

    if (this._status === 'OutForDelivery') {
      throw new Error('Cannot cancel order that is out for delivery');
    }

    this.updateStatus('Cancelled', reason);
  }

  canBeModified() {
    return ['Pending', 'Confirmed'].includes(this._status);
  }

  canBeCancelled() {
    return ['Pending', 'Confirmed', 'Preparing'].includes(this._status);
  }

  validate() {
    const errors = [];

    if (!this._userId) {
      errors.push('User ID is required');
    }

    if (!this._deliveryAddress) {
      errors.push('Delivery address is required');
    }

    if (this._items.length === 0) {
      errors.push('Order must have at least one item');
    }

    if (this._totalAmount <= 0) {
      errors.push('Total amount must be greater than 0');
    }

    return errors;
  }

  toJSON() {
    return {
      id: this._id,
      userId: this._userId,
      orderNumber: this._orderNumber,
      totalAmount: this._totalAmount,
      status: this._status,
      deliveryAddress: this._deliveryAddress,
      customerNotes: this._customerNotes,
      estimatedDeliveryTime: this._estimatedDeliveryTime,
      actualDeliveryTime: this._actualDeliveryTime,
      items: this._items.map(item => item.toJSON()),
      statusHistory: this._statusHistory,
      canBeModified: this.canBeModified(),
      canBeCancelled: this.canBeCancelled(),
      createdAt: this._createdAt,
      updatedAt: this._updatedAt
    };
  }
}

module.exports = Order;