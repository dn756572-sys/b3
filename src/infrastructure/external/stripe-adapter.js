const Stripe = require('stripe');
const logger = require('../../shared/utils/logger');

class StripeAdapter {
  constructor() {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2023-10-16',
    });
    this.currency = 'vnd'; // Default currency for Vietnam
  }

  async processPayment(paymentData) {
    const { amount, currency, paymentMethod, metadata } = paymentData;

    try {
      // Create payment intent
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: currency.toLowerCase(),
        payment_method: paymentMethod.stripePaymentMethodId,
        confirm: true,
        capture_method: 'automatic',
        metadata: metadata,
        return_url: process.env.STRIPE_RETURN_URL || 'https://yourapp.com/payment/success'
      });

      logger.info('Stripe payment processed', {
        paymentIntentId: paymentIntent.id,
        status: paymentIntent.status,
        amount: amount
      });

      return {
        success: paymentIntent.status === 'succeeded',
        transactionId: paymentIntent.id,
        status: paymentIntent.status,
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency,
        requiresAction: paymentIntent.status === 'requires_action',
        clientSecret: paymentIntent.client_secret,
        paymentMethod: paymentIntent.payment_method,
        message: this.getStatusMessage(paymentIntent.status)
      };

    } catch (error) {
      logger.error('Stripe payment processing failed:', error);
      
      return {
        success: false,
        error: error.message,
        code: error.type,
        declineCode: error.decline_code,
        message: this.getErrorMessage(error)
      };
    }
  }

  async process3DSecure(paymentData) {
    const { transactionId, secureData } = paymentData;

    try {
      const paymentIntent = await this.stripe.paymentIntents.confirm(transactionId, {
        payment_method: secureData.paymentMethodId
      });

      return {
        success: paymentIntent.status === 'succeeded',
        transactionId: paymentIntent.id,
        status: paymentIntent.status,
        message: this.getStatusMessage(paymentIntent.status)
      };

    } catch (error) {
      logger.error('Stripe 3D Secure processing failed:', error);
      
      return {
        success: false,
        error: error.message,
        code: error.type
      };
    }
  }

  async authorizePayment(paymentData) {
    const { amount, currency, paymentMethod, metadata } = paymentData;

    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100),
        currency: currency.toLowerCase(),
        payment_method: paymentMethod.stripePaymentMethodId,
        capture_method: 'manual',
        metadata: metadata
      });

      return {
        success: true,
        transactionId: paymentIntent.id,
        status: paymentIntent.status,
        amountAuthorized: paymentIntent.amount / 100,
        clientSecret: paymentIntent.client_secret,
        message: 'Payment authorized successfully'
      };

    } catch (error) {
      logger.error('Stripe authorization failed:', error);
      
      return {
        success: false,
        error: error.message,
        code: error.type
      };
    }
  }

  async capturePayment(captureData) {
    const { authorizationId, amount, currency } = captureData;

    try {
      const captureAmount = amount ? Math.round(amount * 100) : undefined;
      
      const paymentIntent = await this.stripe.paymentIntents.capture(authorizationId, {
        amount_to_capture: captureAmount
      });

      return {
        success: paymentIntent.status === 'succeeded',
        transactionId: paymentIntent.id,
        status: paymentIntent.status,
        amountCaptured: paymentIntent.amount_received / 100,
        message: 'Payment captured successfully'
      };

    } catch (error) {
      logger.error('Stripe capture failed:', error);
      
      return {
        success: false,
        error: error.message,
        code: error.type
      };
    }
  }

  async voidPayment(authorizationId) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.cancel(authorizationId);

      return {
        success: paymentIntent.status === 'canceled',
        transactionId: paymentIntent.id,
        status: paymentIntent.status,
        message: 'Payment voided successfully'
      };

    } catch (error) {
      logger.error('Stripe void failed:', error);
      
      return {
        success: false,
        error: error.message,
        code: error.type
      };
    }
  }

  async processRefund(refundData) {
    const { transactionId, amount, reason } = refundData;

    try {
      const refund = await this.stripe.refunds.create({
        payment_intent: transactionId,
        amount: Math.round(amount * 100),
        reason: reason || 'requested_by_customer'
      });

      return {
        success: refund.status === 'succeeded',
        refundId: refund.id,
        status: refund.status,
        amount: refund.amount / 100,
        currency: refund.currency,
        message: 'Refund processed successfully'
      };

    } catch (error) {
      logger.error('Stripe refund failed:', error);
      
      return {
        success: false,
        error: error.message,
        code: error.type
      };
    }
  }

  async getRefundStatus(refundId) {
    try {
      const refund = await this.stripe.refunds.retrieve(refundId);

      return {
        status: refund.status,
        refundId: refund.id,
        amount: refund.amount / 100,
        currency: refund.currency,
        reason: refund.reason
      };

    } catch (error) {
      logger.error('Stripe refund status check failed:', error);
      throw error;
    }
  }

  async cancelRefund(refundId) {
    try {
      // Note: Stripe doesn't support refund cancellation once created
      // This would need to be handled differently in your application
      return {
        success: false,
        message: 'Stripe does not support refund cancellation once created'
      };

    } catch (error) {
      logger.error('Stripe refund cancellation failed:', error);
      throw error;
    }
  }

  async verifyPayment(transactionId) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(transactionId);

      return {
        status: paymentIntent.status,
        transactionId: paymentIntent.id,
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency,
        captured: paymentIntent.amount_captured > 0,
        refunded: paymentIntent.amount_refunded > 0
      };

    } catch (error) {
      logger.error('Stripe payment verification failed:', error);
      throw error;
    }
  }

  async validatePaymentMethod(paymentMethod) {
    try {
      // For Stripe, we need to create a payment method first
      const stripePaymentMethod = await this.stripe.paymentMethods.create({
        type: 'card',
        card: {
          number: paymentMethod.details.cardNumber,
          exp_month: paymentMethod.details.expiryMonth,
          exp_year: paymentMethod.details.expiryYear,
          cvc: paymentMethod.details.cvv,
        },
        billing_details: {
          name: paymentMethod.details.cardHolder,
        }
      });

      return {
        valid: true,
        stripePaymentMethodId: stripePaymentMethod.id,
        brand: stripePaymentMethod.card.brand,
        last4: stripePaymentMethod.card.last4
      };

    } catch (error) {
      logger.error('Stripe payment method validation failed:', error);
      
      return {
        valid: false,
        error: error.message,
        code: error.type
      };
    }
  }

  getStatusMessage(status) {
    const statusMessages = {
      'succeeded': 'Payment completed successfully',
      'processing': 'Payment is processing',
      'requires_payment_method': 'Payment method required',
      'requires_action': 'Additional action required',
      'requires_capture': 'Payment requires capture',
      'canceled': 'Payment canceled'
    };

    return statusMessages[status] || 'Unknown status';
  }

  getErrorMessage(error) {
    const errorMessages = {
      'card_declined': 'Your card was declined',
      'expired_card': 'Your card has expired',
      'incorrect_cvc': 'Incorrect CVC code',
      'insufficient_funds': 'Insufficient funds',
      'invalid_amount': 'Invalid amount',
      'invalid_card': 'Invalid card details'
    };

    return errorMessages[error.code] || error.message;
  }
}

module.exports = StripeAdapter;