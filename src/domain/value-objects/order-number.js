class OrderNumber {
  constructor(value) {
    if (!this.isValidOrderNumber(value)) {
      throw new Error('Invalid order number format');
    }
    this._value = value;
  }

  get value() {
    return this._value;
  }

  isValidOrderNumber(orderNumber) {
    const orderNumberRegex = /^ORD-\d{6}-[A-Z0-9]{3}$/;
    return orderNumberRegex.test(orderNumber);
  }

  static generate() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return new OrderNumber(`ORD-${timestamp}-${random}`);
  }

  equals(other) {
    return other instanceof OrderNumber && this._value === other._value;
  }

  toString() {
    return this._value;
  }

  toJSON() {
    return this._value;
  }
}

module.exports = OrderNumber;