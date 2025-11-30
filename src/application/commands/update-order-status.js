class UpdateOrderStatusCommand {
  constructor({ orderId, newStatus, notes, updatedBy }) {
    this.orderId = orderId;
    this.newStatus = newStatus;
    this.notes = notes || '';
    this.updatedBy = updatedBy;
    
    this.validate();
  }

  validate() {
    const errors = [];

    if (!this.orderId) {
      errors.push('Order ID is required');
    }

    if (!this.newStatus) {
      errors.push('New status is required');
    }

    const validStatuses = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'OutForDelivery', 'Delivered', 'Cancelled'];
    if (!validStatuses.includes(this.newStatus)) {
      errors.push(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }

    if (!this.updatedBy) {
      errors.push('Updated by is required');
    }

    if (this.notes && this.notes.length > 500) {
      errors.push('Notes too long');
    }

    if (errors.length > 0) {
      throw new Error(`Validation failed: ${errors.join(', ')}`);
    }
  }

  toJSON() {
    return {
      orderId: this.orderId,
      newStatus: this.newStatus,
      notes: this.notes,
      updatedBy: this.updatedBy
    };
  }
}

module.exports = UpdateOrderStatusCommand;