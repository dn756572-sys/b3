const logger = require('../../infrastructure/logging/logger');
class TrackingController {
  constructor(trackingService) {
    this.trackingService = trackingService;
  }

  async trackOrder(req, res) {
    try {
      const { orderId } = req.params;
      const trackingInfo = await this.trackingService.trackOrder(orderId);
      
      res.json({
        success: true,
        data: trackingInfo
      });
    } catch (error) {
      console.error('Track order error:', error);
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }

  async getOrderStatus(req, res) {
    try {
      const { orderId } = req.params;
      const status = await this.trackingService.getOrderStatus(orderId);
      
      res.json({
        success: true,
        data: { status }
      });
    } catch (error) {
      console.error('Get order status error:', error);
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }

  async getTrackingHistory(req, res) {
    try {
      const { orderId } = req.params;
      const history = await this.trackingService.getTrackingHistory(orderId);
      
      res.json({
        success: true,
        data: history
      });
    } catch (error) {
      console.error('Get tracking history error:', error);
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = TrackingController;