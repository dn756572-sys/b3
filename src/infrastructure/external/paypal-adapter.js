const paypal = require('paypal-rest-sdk');
const logger = require('../../shared/utils/logger');

class PayPalAdapter {
  constructor() {
    paypal.configure({
      mode: process.env.PAYPAL_MODE || 'sandbox',
      client_id: process.env.PAYPAL_CLIENT_ID,
      client_secret: process.env.PAYPAL_CLIENT_SECRET
    });
  }

  async processPayment(paymentData) {
    const { amount, currency, paymentMethod, metadata } = paymentData;

    try {
      const createPayment = {
        intent: 'sale',
        payer: {
          payment_method: 'paypal'
        },
        transactions: [{
          amount: {
            total: amount.toFixed(2),
            currency: currency.toUpperCase()
          },
          description: `Payment for order ${metadata.orderId}`,
          custom: metadata.paymentId
        }],
        redirect_urls: {
          return_url: process.env.PAYPAL_RETURN_URL || 'https://yourapp.com/payment/success',
          cancel_url: process.env.PAYPAL_CANCEL_URL || 'https://yourapp.com/payment/cancel'
        }
      };

      return new Promise((resolve, reject) => {
        paypal.payment.create(createPayment, (error, payment) => {
          if (error) {
            logger.error('PayPal payment creation failed:', error);
            reject(error);
          } else {
            logger.info('PayPal payment created', {
              paymentId: payment.id,
              state: payment.state
            });

            const approvalUrl = payment.links.find(link => link.rel === 'approval_url');

            resolve({
              success: payment.state === 'created',
              transactionId: payment.id,
              status: payment.state,
              approvalUrl: approvalUrl ? approvalUrl.href : null,
              message: 'Payment created, requires user approval'
            });
          }
        });
      });

    } catch (error) {
      logger.error('PayPal payment processing failed:', error);
      
      return {
        success: false,
        error: error.message,
        message: 'PayPal payment failed'
      };
    }
  }

  async executePayment(paymentId, payerId) {
    try {
      return new Promise((resolve, reject) => {
        paypal.payment.execute(paymentId, { payer_id: payerId }, (error, payment) => {
          if (error) {
            logger.error('PayPal payment execution failed:', error);
            reject(error);
          } else {
            logger.info('PayPal payment executed', {
              paymentId: payment.id,
              state: payment.state
            });

            resolve({
              success: payment.state === 'approved',
              transactionId: payment.id,
              status: payment.state,
              amount: payment.transactions[0].amount.total,
              currency: payment.transactions[0].amount.currency,
              message: 'Payment executed successfully'
            });
          }
        });
      });

    } catch (error) {
      logger.error('PayPal payment execution failed:', error);
      
      return {
        success: false,
        error: error.message,
        message: 'Payment execution failed'
      };
    }
  }

  async processRefund(refundData) {
    const { transactionId, amount, reason } = refundData;

    try {
      const refundRequest = {
        amount: {
          total: amount.toFixed(2),
          currency: 'USD' // PayPal typically uses USD
        },
        description: reason || 'Refund requested by customer'
      };

      return new Promise((resolve, reject) => {
        paypal.sale.refund(transactionId, refundRequest, (error, refund) => {
          if (error) {
            logger.error('PayPal refund failed:', error);
            reject(error);
          } else {
            logger.info('PayPal refund processed', {
              refundId: refund.id,
              state: refund.state
            });

            resolve({
              success: refund.state === 'completed',
              refundId: refund.id,
              status: refund.state,
              amount: refund.amount.total,
              currency: refund.amount.currency,
              message: 'Refund processed successfully'
            });
          }
        });
      });

    } catch (error) {
      logger.error('PayPal refund processing failed:', error);
      
      return {
        success: false,
        error: error.message,
        message: 'Refund failed'
      };
    }
  }

  async getRefundStatus(refundId) {
    try {
      return new Promise((resolve, reject) => {
        paypal.refund.get(refundId, (error, refund) => {
          if (error) {
            logger.error('PayPal refund status check failed:', error);
            reject(error);
          } else {
            resolve({
              status: refund.state,
              refundId: refund.id,
              amount: refund.amount.total,
              currency: refund.amount.currency
            });
          }
        });
      });

    } catch (error) {
      logger.error('PayPal refund status check failed:', error);
      throw error;
    }
  }

  async verifyPayment(transactionId) {
    try {
      return new Promise((resolve, reject) => {
        paypal.payment.get(transactionId, (error, payment) => {
          if (error) {
            logger.error('PayPal payment verification failed:', error);
            reject(error);
          } else {
            resolve({
              status: payment.state,
              transactionId: payment.id,
              amount: payment.transactions[0].amount.total,
              currency: payment.transactions[0].amount.currency,
              createTime: payment.create_time,
              updateTime: payment.update_time
            });
          }
        });
      });

    } catch (error) {
      logger.error('PayPal payment verification failed:', error);
      throw error;
    }
  }

  async validatePaymentMethod(paymentMethod) {
    // PayPal validation is typically done during payment execution
    // For email-based validation, we can do a simple check
    if (paymentMethod.type === 'PAYPAL') {
      const email = paymentMethod.details.email;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      
      if (!emailRegex.test(email)) {
        return {
          valid: false,
          error: 'Invalid PayPal email address'
        };
      }

      return {
        valid: true,
        message: 'PayPal email validated'
      };
    }

    return {
      valid: false,
      error: 'Unsupported payment method for PayPal'
    };
  }
}

module.exports = PayPalAdapter;