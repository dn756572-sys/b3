const { logger } = require('../../infrastructure/logging/logger');
class OrderService {
  constructor({ orderRepository, orderItemRepository, cartRepository, trackingRepository }) {
    this.orderRepository = orderRepository;
    this.orderItemRepository = orderItemRepository;
    this.cartRepository = cartRepository;
    this.trackingRepository = trackingRepository;
    this.logger = logger; 
  }

  async createOrder(orderData) {
    try {
      const { userId, items, deliveryAddress, customerNotes } = orderData;
      
      // Calculate total amount
      const totalAmount = items.reduce((total, item) => {
        return total + (item.unitPrice * item.quantity);
      }, 0);

      // Generate order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      // Create order object
      const order = {
        userId,
        orderNumber,
        totalAmount,
        deliveryAddress,
        customerNotes,
        status: 'Pending',
        items: items.map(item => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.unitPrice * item.quantity,
          specialInstructions: item.specialInstructions
        }))
      };

      // Save order with items
      const createdOrder = await this.orderRepository.save(order);
      
      // Create initial tracking record
      await this.trackingRepository.create({
        orderId: createdOrder.id,
        status: 'Pending',
        notes: 'Order created successfully'
      });

      // Clear user's cart
      await this.cartRepository.clearCart(userId);

      return createdOrder;
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  async getOrder(orderId) {
    try {
      const order = await this.orderRepository.findById(orderId);
      if (!order) {
        throw new Error('Order not found');
      }

      const trackingHistory = await this.trackingRepository.findByOrderId(orderId);

      return {
        ...order,
        trackingHistory: trackingHistory
      };
    } catch (error) {
      console.error('Error getting order:', error);
      throw error;
    }
  }

  async updateOrderStatus(orderId, status, notes = null) {
    try {
      // Update order status
      const updatedOrder = await this.orderRepository.update({
        id: orderId,
        status: status
      });
      
      // Add tracking history
      await this.trackingRepository.create({
        orderId,
        status,
        notes
      });

      return updatedOrder;
    } catch (error) {
      console.error('Error updating order status:', error);
      throw error;
    }
  }

  async getUserOrders(userId) {
    try {
      const orders = await this.orderRepository.findByUserId(userId);
      
      // Get tracking for each order
      const ordersWithDetails = await Promise.all(
        orders.map(async (order) => {
          const trackingHistory = await this.trackingRepository.findByOrderId(order.id);
          const currentStatus = trackingHistory.length > 0 ? trackingHistory[0].status : order.status;
          
          return {
            ...order,
            currentStatus: currentStatus
          };
        })
      );

      return ordersWithDetails;
    } catch (error) {
      console.error('Error getting user orders:', error);
      throw error;
    }
  }

  async cancelOrder(orderId, reason = 'Cancelled by user') {
    try {
      const order = await this.orderRepository.findById(orderId);
      if (!order) {
        throw new Error('Order not found');
      }

      if (['Delivered', 'Cancelled'].includes(order.status)) {
        throw new Error(`Cannot cancel order with status: ${order.status}`);
      }

      return await this.updateOrderStatus(orderId, 'Cancelled', reason);
    } catch (error) {
      console.error('Error cancelling order:', error);
      throw error;
    }
  }
}

module.exports = OrderService;