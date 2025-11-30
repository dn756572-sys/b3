class OrderEvents {
  static ORDER_CREATED = 'OrderCreated';
  static ORDER_CONFIRMED = 'OrderConfirmed';
  static ORDER_STATUS_UPDATED = 'OrderStatusUpdated';
  static ORDER_CANCELLED = 'OrderCancelled';
  static ORDER_DELIVERED = 'OrderDelivered';
  static PAYMENT_PROCESSED = 'PaymentProcessed';
  static INVENTORY_UPDATED = 'InventoryUpdated';
}

class OrderCreatedEvent {
  constructor(order) {
    this.type = OrderEvents.ORDER_CREATED;
    this.timestamp = new Date();
    this.data = {
      orderId: order.id,
      userId: order.userId,
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount,
      items: order.items.map(item => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice
      })),
      deliveryAddress: order.deliveryAddress,
      estimatedDeliveryTime: order.estimatedDeliveryTime
    };
  }
}

class OrderConfirmedEvent {
  constructor(order) {
    this.type = OrderEvents.ORDER_CONFIRMED;
    this.timestamp = new Date();
    this.data = {
      orderId: order.id,
      userId: order.userId,
      orderNumber: order.orderNumber,
      confirmedAt: new Date()
    };
  }
}

class OrderStatusUpdatedEvent {
  constructor(order, oldStatus, newStatus, notes) {
    this.type = OrderEvents.ORDER_STATUS_UPDATED;
    this.timestamp = new Date();
    this.data = {
      orderId: order.id,
      userId: order.userId,
      orderNumber: order.orderNumber,
      oldStatus,
      newStatus,
      notes,
      updatedAt: new Date()
    };
  }
}

class OrderCancelledEvent {
  constructor(order, reason) {
    this.type = OrderEvents.ORDER_CANCELLED;
    this.timestamp = new Date();
    this.data = {
      orderId: order.id,
      userId: order.userId,
      orderNumber: order.orderNumber,
      reason,
      cancelledAt: new Date(),
      totalAmount: order.totalAmount
    };
  }
}

class OrderDeliveredEvent {
  constructor(order) {
    this.type = OrderEvents.ORDER_DELIVERED;
    this.timestamp = new Date();
    this.data = {
      orderId: order.id,
      userId: order.userId,
      orderNumber: order.orderNumber,
      deliveredAt: order.actualDeliveryTime,
      totalAmount: order.totalAmount
    };
  }
}

class PaymentProcessedEvent {
  constructor(order, paymentResult) {
    this.type = OrderEvents.PAYMENT_PROCESSED;
    this.timestamp = new Date();
    this.data = {
      orderId: order.id,
      userId: order.userId,
      orderNumber: order.orderNumber,
      paymentId: paymentResult.paymentId,
      transactionId: paymentResult.transactionId,
      amount: order.totalAmount,
      paymentMethod: paymentResult.paymentMethod,
      processedAt: new Date()
    };
  }
}

class InventoryUpdatedEvent {
  constructor(productId, quantityChange, reason) {
    this.type = OrderEvents.INVENTORY_UPDATED;
    this.timestamp = new Date();
    this.data = {
      productId,
      quantityChange,
      reason,
      updatedAt: new Date()
    };
  }
}

module.exports = {
  OrderEvents,
  OrderCreatedEvent,
  OrderConfirmedEvent,
  OrderStatusUpdatedEvent,
  OrderCancelledEvent,
  OrderDeliveredEvent,
  PaymentProcessedEvent,
  InventoryUpdatedEvent
};