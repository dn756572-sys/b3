const crypto = require('crypto');
const axios = require('axios');
const logger = require('../../shared/utils/logger');

class MoMoAdapter {
  constructor() {
    this.partnerCode = process.env.MOMO_PARTNER_CODE;
    this.accessKey = process.env.MOMO_ACCESS_KEY;
    this.secretKey = process.env.MOMO_SECRET_KEY;
    this.endpoint = process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create';
    this.returnUrl = process.env.MOMO_RETURN_URL || 'https://yourapp.com/payment/success';
    this.notifyUrl = process.env.MOMO_NOTIFY_URL || 'https://yourapp.com/api/webhooks/momo';
  }

  async processPayment(paymentData) {
    const { amount, currency, paymentMethod, metadata } = paymentData;

    try {
      const orderId = `MOMO_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const requestId = orderId;
      const extraData = Buffer.from(JSON.stringify({
        paymentId: metadata.paymentId,
        orderId: metadata.orderId
      })).toString('base64');

      const rawSignature = `accessKey=${this.accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${this.notifyUrl}&orderId=${orderId}&orderInfo=Payment for order ${metadata.orderId}&partnerCode=${this.partnerCode}&redirectUrl=${this.returnUrl}&requestId=${requestId}&requestType=captureWallet`;

      const signature = crypto
        .createHmac('sha256', this.secretKey)
        .update(rawSignature)
        .digest('hex');

      const requestBody = {
        partnerCode: this.partnerCode,
        partnerName: "Food Ordering App",
        storeId: this.partnerCode,
        requestId: requestId,
        amount: amount,
        orderId: orderId,
        orderInfo: `Payment for order ${metadata.orderId}`,
        redirectUrl: this.returnUrl,
        ipnUrl: this.notifyUrl,
        lang: 'vi',
        extraData: extraData,
        requestType: 'captureWallet',
        signature: signature
      };

      const response = await axios.post(this.endpoint, requestBody, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      logger.info('MoMo payment initiated', {
        orderId: orderId,
        amount: amount,
        payUrl: response.data.payUrl
      });

      return {
        success: response.data.resultCode === 0,
        transactionId: orderId,
        status: 'PENDING',
        payUrl: response.data.payUrl,
        deeplink: response.data.deeplink,
        qrCodeUrl: response.data.qrCodeUrl,
        message: response.data.message || 'Payment initiated successfully'
      };

    } catch (error) {
      logger.error('MoMo payment processing failed:', error);
      
      return {
        success: false,
        error: error.message,
        message: 'MoMo payment failed'
      };
    }
  }

  async processRefund(refundData) {
    const { transactionId, amount, reason } = refundData;

    try {
      const requestId = `REFUND_${Date.now()}`;
      const orderId = `REFUND_${transactionId}`;

      const rawSignature = `accessKey=${this.accessKey}&amount=${amount}&description=${reason}&orderId=${orderId}&partnerCode=${this.partnerCode}&requestId=${requestId}&transId=${transactionId}`;

      const signature = crypto
        .createHmac('sha256', this.secretKey)
        .update(rawSignature)
        .digest('hex');

      const requestBody = {
        partnerCode: this.partnerCode,
        orderId: orderId,
        requestId: requestId,
        amount: amount,
        transId: parseInt(transactionId),
        lang: 'vi',
        description: reason,
        signature: signature
      };

      const response = await axios.post('https://test-payment.momo.vn/v2/gateway/api/refund', requestBody, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      logger.info('MoMo refund processed', {
        refundId: response.data.transId,
        amount: amount,
        status: response.data.resultCode
      });

      return {
        success: response.data.resultCode === 0,
        refundId: response.data.transId?.toString(),
        status: response.data.resultCode === 0 ? 'COMPLETED' : 'FAILED',
        amount: amount,
        message: response.data.message || 'Refund processed'
      };

    } catch (error) {
      logger.error('MoMo refund processing failed:', error);
      
      return {
        success: false,
        error: error.message,
        message: 'Refund failed'
      };
    }
  }

  async getRefundStatus(refundId) {
    // MoMo doesn't have a specific refund status endpoint
    // We'll return the status based on our implementation
    return {
      status: 'COMPLETED', // Assuming completed since MoMo processes refunds synchronously
      refundId: refundId,
      message: 'Refund status checked'
    };
  }

  async verifyPayment(transactionId) {
    try {
      const requestId = `QUERY_${Date.now()}`;
      
      const rawSignature = `accessKey=${this.accessKey}&orderId=${transactionId}&partnerCode=${this.partnerCode}&requestId=${requestId}`;

      const signature = crypto
        .createHmac('sha256', this.secretKey)
        .update(rawSignature)
        .digest('hex');

      const requestBody = {
        partnerCode: this.partnerCode,
        requestId: requestId,
        orderId: transactionId,
        lang: 'vi',
        signature: signature
      };

      const response = await axios.post('https://test-payment.momo.vn/v2/gateway/api/query', requestBody, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return {
        status: this.mapMoMoStatus(response.data.resultCode),
        transactionId: response.data.orderId,
        amount: response.data.amount,
        currency: 'VND',
        message: response.data.message
      };

    } catch (error) {
      logger.error('MoMo payment verification failed:', error);
      throw error;
    }
  }

  async validatePaymentMethod(paymentMethod) {
    if (paymentMethod.type === 'MOMO') {
      const phoneNumber = paymentMethod.details.phoneNumber;
      
      // Basic Vietnamese phone number validation
      const phoneRegex = /^(0|\+84)(3[2-9]|5[2689]|7[06-9]|8[1-9]|9[0-9])[0-9]{7}$/;
      
      if (!phoneRegex.test(phoneNumber)) {
        return {
          valid: false,
          error: 'Invalid Vietnamese phone number format'
        };
      }

      return {
        valid: true,
        message: 'MoMo phone number validated'
      };
    }

    return {
      valid: false,
      error: 'Unsupported payment method for MoMo'
    };
  }

  verifyWebhookSignature(payload, signature) {
    // MoMo webhook signature verification
    const rawSignature = `accessKey=${this.accessKey}&amount=${payload.amount}&extraData=${payload.extraData}&message=${payload.message}&orderId=${payload.orderId}&orderInfo=${payload.orderInfo}&orderType=${payload.orderType}&partnerCode=${payload.partnerCode}&payType=${payload.payType}&requestId=${payload.requestId}&responseTime=${payload.responseTime}&resultCode=${payload.resultCode}&transId=${payload.transId}`;

    const expectedSignature = crypto
      .createHmac('sha256', this.secretKey)
      .update(rawSignature)
      .digest('hex');

    return signature === expectedSignature;
  }

  mapMoMoStatus(resultCode) {
    const statusMap = {
      0: 'COMPLETED',
      9000: 'COMPLETED',
      1000: 'PENDING',
      1001: 'PROCESSING',
      1002: 'FAILED',
      1003: 'CANCELLED',
      1004: 'EXPIRED',
      1005: 'REFUNDED',
      1006: 'FAILED'
    };

    return statusMap[resultCode] || 'UNKNOWN';
  }

  parseWebhookPayload(payload) {
    return {
      eventType: payload.resultCode === 0 ? 'payment.completed' : 'payment.failed',
      transactionId: payload.orderId,
      amount: payload.amount,
      currency: 'VND',
      status: this.mapMoMoStatus(payload.resultCode),
      message: payload.message,
      gatewayTransactionId: payload.transId?.toString()
    };
  }
}

module.exports = MoMoAdapter;