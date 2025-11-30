const axios = require('axios');

class NotificationClient {
  constructor(serviceDiscovery, circuitBreaker) {
    this.serviceDiscovery = serviceDiscovery;
    this.circuitBreaker = circuitBreaker;
    this.baseURL = null;
  }

  async getBaseURL() {
    if (!this.baseURL) {
      this.baseURL = await this.serviceDiscovery.getServiceURL('notification-service');
    }
    return this.baseURL;
  }

  async sendOrderConfirmation(notificationData) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/notifications/order-confirmation`;

      await this.circuitBreaker.callService(() =>
        axios.post(url, notificationData, { timeout: 5000 })
      );

      return { success: true, message: 'Order confirmation sent' };
    } catch (error) {
      console.error('Failed to send order confirmation:', error.message);
      return { success: false, message: error.message };
    }
  }

  async sendOrderUpdate(notificationData) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/notifications/order-update`;

      await this.circuitBreaker.callService(() =>
        axios.post(url, notificationData, { timeout: 5000 })
      );

      return { success: true, message: 'Order update sent' };
    } catch (error) {
      console.error('Failed to send order update:', error.message);
      return { success: false, message: error.message };
    }
  }

  async sendDeliveryUpdate(notificationData) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/notifications/delivery-update`;

      await this.circuitBreaker.callService(() =>
        axios.post(url, notificationData, { timeout: 5000 })
      );

      return { success: true, message: 'Delivery update sent' };
    } catch (error) {
      console.error('Failed to send delivery update:', error.message);
      return { success: false, message: error.message };
    }
  }

  async sendSMS(phoneNumber, message) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/notifications/sms`;

      await this.circuitBreaker.callService(() =>
        axios.post(url, { phoneNumber, message }, { timeout: 5000 })
      );

      return { success: true, message: 'SMS sent' };
    } catch (error) {
      console.error('Failed to send SMS:', error.message);
      return { success: false, message: error.message };
    }
  }

  async sendPushNotification(userId, title, body, data = {}) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/notifications/push`;

      await this.circuitBreaker.callService(() =>
        axios.post(url, { userId, title, body, data }, { timeout: 5000 })
      );

      return { success: true, message: 'Push notification sent' };
    } catch (error) {
      console.error('Failed to send push notification:', error.message);
      return { success: false, message: error.message };
    }
  }
}

module.exports = NotificationClient;