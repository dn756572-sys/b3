class ProcessOrderUseCase {
  constructor(
    orderRepository, 
    orderValidator,
    catalogClient,
    paymentClient,
    notificationClient,
    eventPublisher
  ) {
    this.orderRepository = orderRepository;
    this.orderValidator = orderValidator;
    this.catalogClient = catalogClient;
    this.paymentClient = paymentClient;
    this.notificationClient = notificationClient;
    this.eventPublisher = eventPublisher;
  }

  async execute(command) {
    const { orderId, action, data } = command;

    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    switch (action) {
      case 'CONFIRM_ORDER':
        return await this.confirmOrder(order, data);
      
      case 'UPDATE_STATUS':
        return await this.updateOrderStatus(order, data);
      
      case 'PROCESS_PAYMENT':
        return await this.processPayment(order, data);
      
      default:
        throw new Error('Invalid action');
    }
  }

  async confirmOrder(order, data) {
    if (order.status !== 'Pending') {
      throw new Error('Order is already processed');
    }

    // Validate payment
    const paymentResult = await this.paymentClient.verifyPayment(data.paymentId);
    
    if (!paymentResult.success) {
      throw new Error('Payment verification failed');
    }

    // Update order status
    order.updateStatus('Confirmed', 'Payment confirmed');

    // Update inventory
    for (const item of order.items) {
      await this.catalogClient.updateInventory(item.productId, -item.quantity);
    }

    await this.orderRepository.update(order);

    // Publish event
    await this.eventPublisher.publish('OrderConfirmed', {
      orderId: order.id,
      userId: order.userId,
      orderNumber: order.orderNumber
    });

    // Send notification
    await this.notificationClient.sendOrderUpdate({
      userId: order.userId,
      orderNumber: order.orderNumber,
      status: 'Confirmed',
      message: 'Your order has been confirmed and is being prepared'
    });

    return order.toJSON();
  }

  async updateOrderStatus(order, data) {
    const { newStatus, notes } = data;

    // Validate status transition
    const transitionError = this.orderValidator.validateOrderStatusTransition(order.status, newStatus);
    if (transitionError) {
      throw new Error(transitionError);
    }

    // Update status
    order.updateStatus(newStatus, notes);
    await this.orderRepository.update(order);

    // Publish event
    await this.eventPublisher.publish('OrderStatusUpdated', {
      orderId: order.id,
      userId: order.userId,
      oldStatus: order.status,
      newStatus,
      notes
    });

    // Send notification for significant status changes
    if (['OutForDelivery', 'Delivered'].includes(newStatus)) {
      await this.notificationClient.sendOrderUpdate({
        userId: order.userId,
        orderNumber: order.orderNumber,
        status: newStatus,
        message: this.getStatusMessage(newStatus)
      });
    }

    return order.toJSON();
  }

  async processPayment(order, data) {
    if (order.status !== 'Pending') {
      throw new Error('Order payment already processed');
    }

    const paymentResult = await this.paymentClient.processPayment({
      orderId: order.id,
      userId: order.userId,
      amount: order.totalAmount,
      paymentMethod: data.paymentMethod,
      currency: 'VND'
    });

    if (!paymentResult.success) {
      throw new Error(`Payment failed: ${paymentResult.message}`);
    }

    // Update order with payment info
    order.updateStatus('Confirmed', `Payment processed: ${paymentResult.transactionId}`);
    await this.orderRepository.update(order);

    return {
      order: order.toJSON(),
      payment: paymentResult
    };
  }

  getStatusMessage(status) {
    const messages = {
      'Confirmed': 'Your order has been confirmed and is being prepared',
      'Preparing': 'Your food is being prepared',
      'Ready': 'Your order is ready for pickup',
      'OutForDelivery': 'Your order is out for delivery',
      'Delivered': 'Your order has been delivered'
    };

    return messages[status] || 'Order status updated';
  }
}

module.exports = ProcessOrderUseCase;