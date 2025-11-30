class TrackOrderUseCase {
  constructor(orderRepository, orderDomainService) {
    this.orderRepository = orderRepository;
    this.orderDomainService = orderDomainService;
  }

  async execute(query) {
    const { orderId, orderNumber, userId } = query;

    let order;

    if (orderId) {
      order = await this.orderRepository.findById(orderId);
    } else if (orderNumber) {
      order = await this.orderRepository.findByOrderNumber(orderNumber);
    } else {
      throw new Error('Either orderId or orderNumber is required');
    }

    if (!order) {
      throw new Error('Order not found');
    }

    // Check if user has permission to view this order
    if (userId && order.userId !== userId) {
      throw new Error('Access denied');
    }

    // Get status timeline
    const timeline = await this.orderDomainService.getOrderStatusTimeline(order);

    // Calculate ETA if order is in delivery
    let eta = null;
    if (order.status === 'OutForDelivery' && order.estimatedDeliveryTime) {
      const now = new Date();
      const deliveryTime = new Date(order.estimatedDeliveryTime);
      const minutesRemaining = Math.max(0, Math.round((deliveryTime - now) / (1000 * 60)));
      eta = {
        minutes: minutesRemaining,
        estimatedTime: order.estimatedDeliveryTime
      };
    }

    return {
      order: order.toJSON(),
      tracking: {
        timeline,
        currentStatus: order.status,
        eta,
        canBeModified: order.canBeModified(),
        canBeCancelled: order.canBeCancelled()
      }
    };
  }
}

module.exports = TrackOrderUseCase;