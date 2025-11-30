const axios = require('axios');

class PaymentClient {
  constructor(serviceDiscovery, circuitBreaker) {
    this.serviceDiscovery = serviceDiscovery;
    this.circuitBreaker = circuitBreaker;
    this.baseURL = null;
  }

  async getBaseURL() {
    if (!this.baseURL) {
      this.baseURL = await this.serviceDiscovery.getServiceURL('payment-service');
    }
    return this.baseURL;
  }

  async processPayment(paymentData) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/payments/process`;

      const response = await this.circuitBreaker.callService(() =>
        axios.post(url, paymentData, { timeout: 10000 })
      );

      return {
        success: true,
        transactionId: response.data.transactionId,
        paymentId: response.data.paymentId,
        status: response.data.status,
        message: 'Payment processed successfully'
      };
    } catch (error) {
      if (error.response) {
        return {
          success: false,
          message: error.response.data.message || 'Payment processing failed',
          errorCode: error.response.data.errorCode
        };
      }
      return {
        success: false,
        message: error.message
      };
    }
  }

  async verifyPayment(paymentId) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/payments/${paymentId}/verify`;

      const response = await this.circuitBreaker.callService(() =>
        axios.get(url, { timeout: 5000 })
      );

      return {
        success: true,
        payment: response.data,
        verified: response.data.status === 'Completed'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message,
        verified: false
      };
    }
  }

  async processRefund(refundData) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/payments/refund`;

      const response = await this.circuitBreaker.callService(() =>
        axios.post(url, refundData, { timeout: 10000 })
      );

      return {
        success: true,
        refundId: response.data.refundId,
        status: response.data.status,
        message: 'Refund processed successfully'
      };
    } catch (error) {
      if (error.response) {
        return {
          success: false,
          message: error.response.data.message || 'Refund processing failed'
        };
      }
      return {
        success: false,
        message: error.message
      };
    }
  }

  async getPaymentMethods(userId) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/payment-methods?userId=${userId}`;

      const response = await this.circuitBreaker.callService(() =>
        axios.get(url, { timeout: 5000 })
      );

      return {
        success: true,
        paymentMethods: response.data.paymentMethods
      };
    } catch (error) {
      return {
        success: false,
        message: error.message,
        paymentMethods: []
      };
    }
  }
}

module.exports = PaymentClient;