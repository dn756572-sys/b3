class OrderDomainService {
  constructor(orderRepository, catalogClient) {
    this.orderRepository = orderRepository;
    this.catalogClient = catalogClient;
  }

  async validateOrderItems(items) {
    const errors = [];
    const validatedItems = [];

    for (const item of items) {
      try {
        // Verify product exists and get current price
        const product = await this.catalogClient.getProduct(item.productId);
        
        if (!product || !product.isAvailable) {
          errors.push(`Product ${item.productName} is not available`);
          continue;
        }

        // Check inventory
        if (product.inventory < item.quantity) {
          errors.push(`Insufficient inventory for ${item.productName}`);
          continue;
        }

        // Use current price from catalog
        const validatedItem = {
          ...item,
          unitPrice: product.price,
          productName: product.productName
        };

        validatedItems.push(validatedItem);
      } catch (error) {
        errors.push(`Error validating product ${item.productId}: ${error.message}`);
      }
    }

    return { validatedItems, errors };
  }

  async calculateOrderTotal(items, deliveryFee = 0) {
    const subtotal = items.reduce((total, item) => {
      return total + (item.unitPrice * item.quantity);
    }, 0);

    const tax = subtotal * 0.1; // 10% VAT
    const total = subtotal + tax + deliveryFee;

    return {
      subtotal,
      tax,
      deliveryFee,
      total
    };
  }

  async createOrderFromCart(userId, cart, deliveryAddress, customerNotes = '') {
    if (cart.isEmpty()) {
      throw new Error('Cannot create order from empty cart');
    }

    // Validate cart items
    const { validatedItems, errors } = await this.validateOrderItems(cart.items);
    
    if (errors.length > 0) {
      throw new Error(`Order validation failed: ${errors.join(', ')}`);
    }

    // Calculate totals
    const totals = await this.calculateOrderTotal(validatedItems, 20000); // 20k delivery fee

    // Create order
    const Order = require('../entities/order-entity');
    const order = new Order({
      userId,
      deliveryAddress,
      customerNotes,
      totalAmount: totals.total
    });

    // Add validated items to order
    for (const item of validatedItems) {
      order.addItem(
        item.productId,
        item.productName,
        item.quantity,
        item.unitPrice,
        item.specialInstructions
      );
    }

    return order;
  }

  async canCancelOrder(order) {
    return order.canBeCancelled();
  }

  async canModifyOrder(order) {
    return order.canBeModified();
  }

  async getOrderStatusTimeline(order) {
    const statusHistory = order.statusHistory;
    const timeline = [];

    for (const history of statusHistory) {
      timeline.push({
        status: history.status,
        timestamp: history.changedAt,
        notes: history.notes
      });
    }

    return timeline.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }

  async estimateDeliveryTime(order) {
    const baseTime = 30; // 30 minutes base
    const itemPreparationTime = order.items.reduce((time, item) => {
      // Assume each item adds 5 minutes preparation time
      return time + (item.quantity * 5);
    }, 0);

    const totalMinutes = baseTime + itemPreparationTime;
    const estimatedTime = new Date();
    estimatedTime.setMinutes(estimatedTime.getMinutes() + totalMinutes);

    return estimatedTime;
  }
}

module.exports = OrderDomainService;