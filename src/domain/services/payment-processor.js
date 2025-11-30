class PaymentProcessor {
  constructor(gatewayFactory, paymentRepository, transactionRepository) {
    this.gatewayFactory = gatewayFactory;
    this.paymentRepository = paymentRepository;
    this.transactionRepository = transactionRepository;
  }

  async processPayment(paymentData) {
    const { paymentId, amount, currency, paymentMethod, gateway, metadata } = paymentData;

    try {
      // Get the appropriate gateway adapter
      const gatewayAdapter = this.gatewayFactory.create(gateway);
      
      // Validate payment method with gateway
      await gatewayAdapter.validatePaymentMethod(paymentMethod);

      // Process payment with gateway
      const gatewayResponse = await gatewayAdapter.processPayment({
        amount,
        currency,
        paymentMethod,
        orderId: metadata.orderId,
        metadata: {
          paymentId,
          userId: metadata.userId
        }
      });

      // Create transaction record
      const Transaction = require('../entities/transaction-entity');
      const transaction = new Transaction({
        paymentId,
        type: 'PAYMENT',
        amount,
        currency,
        gatewayTransactionId: gatewayResponse.transactionId,
        gatewayResponse
      });

      if (gatewayResponse.success) {
        transaction.complete(gatewayResponse.transactionId, gatewayResponse);
      } else {
        transaction.fail(gatewayResponse);
        throw new Error(`Payment failed: ${gatewayResponse.message}`);
      }

      // Save transaction
      await this.transactionRepository.save(transaction);

      return {
        success: true,
        transactionId: transaction.transactionId,
        gatewayTransactionId: gatewayResponse.transactionId,
        amount,
        currency,
        status: 'COMPLETED',
        gatewayResponse
      };

    } catch (error) {
      // Log the error and create failed transaction
      const Transaction = require('../entities/transaction-entity');
      const transaction = new Transaction({
        paymentId,
        type: 'PAYMENT',
        amount,
        currency,
        gatewayResponse: { error: error.message }
      });
      
      transaction.fail({ error: error.message });
      await this.transactionRepository.save(transaction);

      throw error;
    }
  }

  async handle3DSecure(paymentId, secureData) {
    const payment = await this.paymentRepository.findById(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    const gatewayAdapter = this.gatewayFactory.create(payment.gateway);
    
    try {
      const secureResponse = await gatewayAdapter.process3DSecure({
        transactionId: payment.gatewayTransactionId,
        secureData
      });

      if (secureResponse.success) {
        payment.complete(secureResponse.transactionId, secureResponse);
      } else {
        payment.fail(secureResponse);
      }

      await this.paymentRepository.update(payment);

      return {
        success: secureResponse.success,
        paymentStatus: payment.status,
        gatewayResponse: secureResponse
      };

    } catch (error) {
      payment.fail({ error: error.message });
      await this.paymentRepository.update(payment);
      throw error;
    }
  }

  async authorizePayment(paymentData) {
    const { paymentId, amount, currency, paymentMethod, gateway } = paymentData;

    try {
      const gatewayAdapter = this.gatewayFactory.create(gateway);
      
      const authResponse = await gatewayAdapter.authorizePayment({
        amount,
        currency,
        paymentMethod,
        metadata: { paymentId }
      });

      // Create authorization transaction
      const Transaction = require('../entities/transaction-entity');
      const transaction = new Transaction({
        paymentId,
        type: 'AUTHORIZATION',
        amount,
        currency,
        gatewayTransactionId: authResponse.transactionId,
        gatewayResponse: authResponse
      });

      if (authResponse.success) {
        transaction.complete(authResponse.transactionId, authResponse);
      } else {
        transaction.fail(authResponse);
        throw new Error(`Authorization failed: ${authResponse.message}`);
      }

      await this.transactionRepository.save(transaction);

      return {
        success: true,
        authorizationId: authResponse.transactionId,
        amount: authResponse.amountAuthorized || amount,
        status: 'AUTHORIZED',
        gatewayResponse: authResponse
      };

    } catch (error) {
      throw error;
    }
  }

  async capturePayment(authorizationId, amount = null) {
    // Find authorization transaction
    const authTransaction = await this.transactionRepository.findByGatewayId(authorizationId);
    if (!authTransaction || authTransaction.type !== 'AUTHORIZATION') {
      throw new Error('Authorization not found');
    }

    const payment = await this.paymentRepository.findById(authTransaction.paymentId);
    const captureAmount = amount || authTransaction.amount;

    try {
      const gatewayAdapter = this.gatewayFactory.create(payment.gateway);
      
      const captureResponse = await gatewayAdapter.capturePayment({
        authorizationId,
        amount: captureAmount,
        currency: payment.currency
      });

      // Create capture transaction
      const Transaction = require('../entities/transaction-entity');
      const captureTransaction = new Transaction({
        paymentId: payment.paymentId,
        type: 'CAPTURE',
        amount: captureAmount,
        currency: payment.currency,
        gatewayTransactionId: captureResponse.transactionId,
        gatewayResponse: captureResponse
      });

      if (captureResponse.success) {
        captureTransaction.complete(captureResponse.transactionId, captureResponse);
        payment.complete(captureResponse.transactionId, captureResponse);
      } else {
        captureTransaction.fail(captureResponse);
        throw new Error(`Capture failed: ${captureResponse.message}`);
      }

      await this.transactionRepository.save(captureTransaction);
      await this.paymentRepository.update(payment);

      return {
        success: true,
        captureId: captureResponse.transactionId,
        amount: captureAmount,
        status: 'CAPTURED',
        gatewayResponse: captureResponse
      };

    } catch (error) {
      throw error;
    }
  }

  async voidPayment(authorizationId) {
    const authTransaction = await this.transactionRepository.findByGatewayId(authorizationId);
    if (!authTransaction || authTransaction.type !== 'AUTHORIZATION') {
      throw new Error('Authorization not found');
    }

    const payment = await this.paymentRepository.findById(authTransaction.paymentId);

    try {
      const gatewayAdapter = this.gatewayFactory.create(payment.gateway);
      
      const voidResponse = await gatewayAdapter.voidPayment(authorizationId);

      // Update authorization transaction
      authTransaction.cancel();
      authTransaction.gatewayResponse = voidResponse;

      // Update payment status
      payment.cancel();
      payment.gatewayResponse = voidResponse;

      await this.transactionRepository.update(authTransaction);
      await this.paymentRepository.update(payment);

      return {
        success: true,
        voided: true,
        gatewayResponse: voidResponse
      };

    } catch (error) {
      throw error;
    }
  }
}

module.exports = PaymentProcessor;