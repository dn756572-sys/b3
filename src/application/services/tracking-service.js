const { logger } = require('../../infrastructure/logging/logger');
class TrackingService {
  constructor({ trackingRepository, orderRepository }) {
    this.trackingRepository = trackingRepository;
    this.orderRepository = orderRepository;
    this.logger = logger; 
  }

  async trackOrder(orderId) {
    try {
      const order = await this.orderRepository.findById(orderId);
      if (!order) {
        throw new Error('Order not found');
      }

      const trackingHistory = await this.trackingRepository.findByOrderId(orderId);
      const currentStatus = trackingHistory.length > 0 ? trackingHistory[0].status : order.status;

      // Calculate estimated delivery time
      const estimatedDelivery = this.calculateEstimatedDelivery(order.createdAt, currentStatus);

      return {
        orderId,
        orderNumber: order.orderNumber,
        currentStatus: currentStatus,
        estimatedDelivery,
        trackingHistory: trackingHistory.map(record => ({
          status: record.status,
          timestamp: record.createdAt,
          notes: record.notes
        })),
        deliveryAddress: order.deliveryAddress,
        customerNotes: order.customerNotes
      };
    } catch (error) {
      console.error('Error tracking order:', error);
      throw error;
    }
  }

  async getOrderStatus(orderId) {
    try {
      const trackingHistory = await this.trackingRepository.findByOrderId(orderId);
      return trackingHistory.length > 0 ? trackingHistory[0].status : 'Unknown';
    } catch (error) {
      console.error('Error getting order status:', error);
      throw error;
    }
  }

  async updateOrderTracking(orderId, status, notes = null) {
    try {
      const order = await this.orderRepository.findById(orderId);
      if (!order) {
        throw new Error('Order not found');
      }

      // Update order status
      await this.orderRepository.update({
        id: orderId,
        status: status
      });
      
      // Add tracking record
      const trackingRecord = await this.trackingRepository.create({
        orderId,
        status,
        notes
      });

      return trackingRecord;
    } catch (error) {
      console.error('Error updating order tracking:', error);
      throw error;
    }
  }

  async getTrackingHistory(orderId) {
    try {
      const trackingHistory = await this.trackingRepository.findByOrderId(orderId);
      
      return trackingHistory.map(record => ({
        status: record.status,
        timestamp: record.createdAt,
        notes: record.notes
      }));
    } catch (error) {
      console.error('Error getting tracking history:', error);
      throw error;
    }
  }

  calculateEstimatedDelivery(orderCreatedAt, currentStatus) {
    const createdTime = new Date(orderCreatedAt);
    let additionalMinutes = 45; // Default delivery time

    // Adjust based on current status
    switch (currentStatus) {
      case 'Pending':
        additionalMinutes = 45;
        break;
      case 'Confirmed':
        additionalMinutes = 40;
        break;
      case 'Preparing':
        additionalMinutes = 30;
        break;
      case 'Ready':
        additionalMinutes = 20;
        break;
      case 'OutForDelivery':
        additionalMinutes = 15;
        break;
      case 'Delivered':
        return null; // Already delivered
      default:
        additionalMinutes = 45;
    }

    return new Date(createdTime.getTime() + additionalMinutes * 60000);
  }

  async getBulkOrderStatus(orderIds) {
    try {
      const statusPromises = orderIds.map(async (orderId) => {
        try {
          const status = await this.getOrderStatus(orderId);
          return { orderId, status };
        } catch (error) {
          return { orderId, status: 'Error', error: error.message };
        }
      });

      return await Promise.all(statusPromises);
    } catch (error) {
      console.error('Error getting bulk order status:', error);
      throw error;
    }
  }
}

module.exports = TrackingService;