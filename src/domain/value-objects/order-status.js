class OrderStatus {
  constructor(value) {
    if (!this.isValidStatus(value)) {
      throw new Error('Invalid order status');
    }
    this._value = value;
  }

  get value() {
    return this._value;
  }

  isValidStatus(status) {
    const validStatuses = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'OutForDelivery', 'Delivered', 'Cancelled'];
    return validStatuses.includes(status);
  }

  canTransitionTo(newStatus) {
    const validTransitions = {
      'Pending': ['Confirmed', 'Cancelled'],
      'Confirmed': ['Preparing', 'Cancelled'],
      'Preparing': ['Ready', 'Cancelled'],
      'Ready': ['OutForDelivery'],
      'OutForDelivery': ['Delivered'],
      'Delivered': [],
      'Cancelled': []
    };

    return validTransitions[this._value].includes(newStatus);
  }

  isFinal() {
    return ['Delivered', 'Cancelled'].includes(this._value);
  }

  equals(other) {
    return other instanceof OrderStatus && this._value === other._value;
  }

  toString() {
    return this._value;
  }

  toJSON() {
    return this._value;
  }
}

module.exports = OrderStatus;