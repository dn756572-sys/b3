class CancelOrderUseCase {
  constructor(
    orderRepository, 
    orderDomainService,
    catalogClient,
    paymentClient,
    notificationClient,
    eventPublisher
  ) {
    this.orderRepository = orderRepository;
    this.orderDomainService = orderDomainService;
    this.catalogClient = catalogClient;
    this.paymentClient = paymentClient;
    this.notificationClient = notificationClient;
    this.eventPublisher = eventPublisher;
  }

  async execute(command) {
    const { orderId, userId, reason } = command;

    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    // Check permissions
    if (order.userId !== userId) {
      throw new Error('Access denied');
    }

    // Check if order can be cancelled
    if (!await this.orderDomainService.canCancelOrder(order)) {
      throw new Error('Order cannot be cancelled at this stage');
    }

    // Process refund if payment was made
    if (order.status !== 'Pending') {
      await this.processRefund(order);
    }

    // Restore inventory
    for (const item of order.items) {
      await this.catalogClient.updateInventory(item.productId, item.quantity);
    }

    // Cancel order
    order.cancelOrder(reason);
    await this.orderRepository.update(order);

    // Publish event
    await this.eventPublisher.publish('OrderCancelled', {
      orderId: order.id,
      userId: order.userId,
      orderNumber: order.orderNumber,
      reason
    });

    // Send notification
    await this.notificationClient.sendOrderUpdate({
      userId: order.userId,
      orderNumber: order.orderNumber,
      status: 'Cancelled',
      message: `Your order has been cancelled: ${reason}`
    });

    return order.toJSON();
  }

  async processRefund(order) {
    try {
      const refundResult = await this.paymentClient.processRefund({
        orderId: order.id,
        amount: order.totalAmount,
        reason: 'Order cancelled'
      });

      if (!refundResult.success) {
        console.error('Refund failed:', refundResult.message);
        // Continue with cancellation even if refund fails
      }

      return refundResult;
    } catch (error) {
      console.error('Error processing refund:', error);
      // Continue with cancellation even if refund fails
    }
  }
}

module.exports = CancelOrderUseCase;