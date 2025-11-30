const logger = require('../../infrastructure/logging/logger');
class OrderController {
  constructor(orderService) {
    this.orderService = orderService;
  }

  async createOrder(req, res) {
    try {
      const { items, deliveryAddress, customerNotes } = req.body;
      const userId = req.user.id;

      const orderData = {
        userId,
        items,
        deliveryAddress,
        customerNotes
      };

      const order = await this.orderService.createOrder(orderData);
      
      res.status(201).json({
        success: true,
        message: 'Order created successfully',
        data: order
      });
    } catch (error) {
      console.error('Create order error:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async getOrder(req, res) {
    try {
      const { orderId } = req.params;
      const order = await this.orderService.getOrder(orderId);
      
      res.json({
        success: true,
        data: order
      });
    } catch (error) {
      console.error('Get order error:', error);
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }

  async updateOrderStatus(req, res) {
    try {
      const { orderId } = req.params;
      const { status, notes } = req.body;

      const order = await this.orderService.updateOrderStatus(orderId, status, notes);
      
      res.json({
        success: true,
        message: 'Order status updated successfully',
        data: order
      });
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async getUserOrders(req, res) {
    try {
      const userId = req.user.id;
      const orders = await this.orderService.getUserOrders(userId);
      
      res.json({
        success: true,
        data: orders
      });
    } catch (error) {
      console.error('Get user orders error:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async cancelOrder(req, res) {
    try {
      const { orderId } = req.params;
      const { reason } = req.body;

      const order = await this.orderService.cancelOrder(orderId, reason);
      
      res.json({
        success: true,
        message: 'Order cancelled successfully',
        data: order
      });
    } catch (error) {
      console.error('Cancel order error:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = OrderController;