class GetOrderQuery {
  constructor({ orderId, orderNumber, userId, includeItems = true }) {
    this.orderId = orderId;
    this.orderNumber = orderNumber;
    this.userId = userId;
    this.includeItems = includeItems;
    
    if (!orderId && !orderNumber) {
      throw new Error('Either orderId or orderNumber is required');
    }
  }
}

class GetOrderQueryHandler {
  constructor(orderRepository) {
    this.orderRepository = orderRepository;
  }

  async execute(query) {
    let order;

    if (query.orderId) {
      order = await this.orderRepository.findById(query.orderId);
    } else if (query.orderNumber) {
      order = await this.orderRepository.findByOrderNumber(query.orderNumber);
    }

    if (!order) {
      throw new Error('Order not found');
    }

    // Check permissions
    if (query.userId && order.userId !== query.userId) {
      throw new Error('Access denied');
    }

    const orderData = order.toJSON();
    
    if (!query.includeItems) {
      delete orderData.items;
    }

    return orderData;
  }
}

module.exports = { GetOrderQuery, GetOrderQueryHandler };