const express = require('express');
const router = express.Router();

// Simple validation middleware fallback
const validatePayment = (req, res, next) => {
  const { orderId, userId, amount, paymentMethod } = req.body;
  
  if (!orderId || !userId || !amount || !paymentMethod) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Missing required fields: orderId, userId, amount, paymentMethod are required'
      }
    });
  }
  
  if (amount <= 0) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Amount must be greater than 0'
      }
    });
  }
  
  next();
};

// Mock controller for now
const paymentController = {
  processPayment: async (req, res) => {
    try {
      const { orderId, userId, amount, paymentMethod, metadata } = req.body;
      
      // Mock payment processing
      const payment = {
        paymentId: 'mock-' + Date.now(),
        orderId,
        userId,
        amount,
        paymentMethod,
        status: 'COMPLETED',
        gateway: 'mock',
        gatewayTransactionId: 'mock-txn-' + Date.now(),
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      res.status(200).json({
        success: true,
        data: payment,
        message: 'Payment processed successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          code: 'PROCESSING_ERROR',
          message: error.message
        }
      });
    }
  },
  
  getPaymentById: async (req, res) => {
    try {
      const { paymentId } = req.params;
      
      // Mock payment data
      const payment = {
        paymentId,
        orderId: 'mock-order-id',
        userId: 'mock-user-id',
        amount: 25.97,
        paymentMethod: 'MoMo',
        status: 'COMPLETED',
        gateway: 'MoMo',
        gatewayTransactionId: 'MOMO_001',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      res.status(200).json({
        success: true,
        data: payment
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Payment not found'
        }
      });
    }
  },
  
  getPaymentsByOrderId: async (req, res) => {
    try {
      const { orderId } = req.params;
      
      // Mock payments data
      const payments = [{
        paymentId: 'mock-payment-1',
        orderId,
        userId: 'mock-user-id',
        amount: 25.97,
        paymentMethod: 'MoMo',
        status: 'COMPLETED',
        gateway: 'MoMo',
        gatewayTransactionId: 'MOMO_001',
        createdAt: new Date(),
        updatedAt: new Date()
      }];
      
      res.status(200).json({
        success: true,
        data: payments,
        total: payments.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          code: 'FETCH_ERROR',
          message: error.message
        }
      });
    }
  },
  
  getPaymentsByUserId: async (req, res) => {
    try {
      const { userId } = req.params;
      const { limit = 10, offset = 0 } = req.query;
      
      // Mock payments data
      const payments = [{
        paymentId: 'mock-payment-1',
        orderId: 'mock-order-1',
        userId,
        amount: 25.97,
        paymentMethod: 'MoMo',
        status: 'COMPLETED',
        gateway: 'MoMo',
        gatewayTransactionId: 'MOMO_001',
        createdAt: new Date(),
        updatedAt: new Date()
      }];
      
      res.status(200).json({
        success: true,
        data: payments,
        total: payments.length,
        pagination: { limit: parseInt(limit), offset: parseInt(offset) }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          code: 'FETCH_ERROR',
          message: error.message
        }
      });
    }
  },
  
  updatePaymentStatus: async (req, res) => {
    try {
      const { paymentId } = req.params;
      const { status } = req.body;
      
      if (!status) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Status is required'
          }
        });
      }
      
      // Mock updated payment
      const payment = {
        paymentId,
        orderId: 'mock-order-id',
        userId: 'mock-user-id',
        amount: 25.97,
        paymentMethod: 'MoMo',
        status,
        gateway: 'MoMo',
        gatewayTransactionId: 'MOMO_001',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      res.status(200).json({
        success: true,
        data: payment,
        message: 'Payment status updated successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          code: 'UPDATE_ERROR',
          message: error.message
        }
      });
    }
  },
  
  getDailyRevenue: async (req, res) => {
    try {
      const { date } = req.query;
      
      // Mock revenue data
      const revenue = {
        date: date || new Date().toISOString().split('T')[0],
        totalRevenue: 1250.75,
        totalTransactions: 45,
        averageOrderValue: 27.79
      };
      
      res.status(200).json({
        success: true,
        data: revenue
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          code: 'STATS_ERROR',
          message: error.message
        }
      });
    }
  },
  
  getPaymentOverview: async (req, res) => {
    try {
      // Mock overview data
      const overview = {
        totalRevenue: 12507.50,
        totalTransactions: 450,
        successRate: 98.5,
        averageTransactionValue: 27.79,
        paymentMethods: {
          MoMo: 45,
          CreditCard: 30,
          PayPal: 15,
          Cash: 10
        }
      };
      
      res.status(200).json({
        success: true,
        data: overview
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          code: 'STATS_ERROR',
          message: error.message
        }
      });
    }
  }
};

// Process payment
router.post('/process', validatePayment, paymentController.processPayment);

// Get payment by ID
router.get('/:paymentId', paymentController.getPaymentById);

// Get payments by order ID
router.get('/order/:orderId', paymentController.getPaymentsByOrderId);

// Get payments by user ID
router.get('/user/:userId', paymentController.getPaymentsByUserId);

// Update payment status
router.patch('/:paymentId/status', paymentController.updatePaymentStatus);

// Get payment statistics
router.get('/stats/daily-revenue', paymentController.getDailyRevenue);
router.get('/stats/overview', paymentController.getPaymentOverview);

module.exports = router;