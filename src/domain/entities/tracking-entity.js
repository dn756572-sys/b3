class TrackingEntity {
  constructor({ 
    historyId, 
    orderId, 
    status, 
    statusChangedAt, 
    notes = null 
  }) {
    this.historyId = historyId;
    this.orderId = orderId;
    this.status = status;
    this.statusChangedAt = statusChangedAt;
    this.notes = notes;
  }

  static create(trackingData) {
    const { orderId, status, notes } = trackingData;
    
    if (!orderId) {
      throw new Error('Order ID is required');
    }
    
    if (!status) {
      throw new Error('Status is required');
    }

    const validStatuses = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'OutForDelivery', 'Delivered', 'Cancelled'];
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }

    return new TrackingEntity({
      historyId: null,
      orderId,
      status,
      statusChangedAt: new Date(),
      notes
    });
  }

  toJSON() {
    return {
      historyId: this.historyId,
      orderId: this.orderId,
      status: this.status,
      statusChangedAt: this.statusChangedAt,
      notes: this.notes
    };
  }

  isValid() {
    return this.orderId && this.status && this.statusChangedAt;
  }
}

module.exports = TrackingEntity;