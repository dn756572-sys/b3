class CreateOrderUseCase {
  constructor(
    orderDomainService, 
    orderRepository, 
    cartRepository,
    catalogClient,
    paymentClient,
    notificationClient,
    eventPublisher
  ) {
    this.orderDomainService = orderDomainService;
    this.orderRepository = orderRepository;
    this.cartRepository = cartRepository;
    this.catalogClient = catalogClient;
    this.paymentClient = paymentClient;
    this.notificationClient = notificationClient;
    this.eventPublisher = eventPublisher;
  }

  async execute(command) {
    const { userId, deliveryAddress, customerNotes, paymentMethod } = command;

    // Get user's cart
    const cart = await this.cartRepository.findByUserId(userId);
    if (!cart || cart.isEmpty()) {
      throw new Error('Cart is empty');
    }

    // Create order from cart
    const order = await this.orderDomainService.createOrderFromCart(
      userId, 
      cart, 
      deliveryAddress, 
      customerNotes
    );

    // Validate order
    const validationErrors = order.validate();
    if (validationErrors.length > 0) {
      throw new Error(`Order validation failed: ${validationErrors.join(', ')}`);
    }

    // Set estimated delivery time
    const estimatedTime = await this.orderDomainService.estimateDeliveryTime(order);
    order._estimatedDeliveryTime = estimatedTime;

    // Save order
    await this.orderRepository.save(order);

    // Clear cart
    await this.cartRepository.clearCart(userId);

    // Publish order created event
    await this.eventPublisher.publish('OrderCreated', {
      orderId: order.id,
      userId: order.userId,
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount,
      items: order.items.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice
      }))
    });

    // Send order confirmation notification
    try {
      await this.notificationClient.sendOrderConfirmation({
        userId,
        orderNumber: order.orderNumber,
        totalAmount: order.totalAmount,
        estimatedDeliveryTime: order.estimatedDeliveryTime
      });
    } catch (error) {
      console.error('Failed to send order confirmation:', error);
    }

    return order.toJSON();
  }
}

module.exports = CreateOrderUseCase;