const express = require('express');
const router = express.Router();

// Simple validation middleware fallback
const validateRefund = (req, res, next) => {
  const { paymentId, amount, reason } = req.body;
  
  if (!paymentId || !amount || !reason) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Missing required fields: paymentId, amount, reason are required'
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
const refundController = {
  createRefund: async (req, res) => {
    try {
      const { paymentId, amount, reason, metadata } = req.body;
      
      // Mock refund processing
      const refund = {
        refundId: 'mock-refund-' + Date.now(),
        paymentId,
        amount,
        reason,
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      res.status(201).json({
        success: true,
        data: refund,
        message: 'Refund requested successfully'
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
  
  getRefundById: async (req, res) => {
    try {
      const { refundId } = req.params;
      
      // Mock refund data
      const refund = {
        refundId,
        paymentId: 'mock-payment-id',
        amount: 25.97,
        reason: 'Customer requested refund',
        status: 'COMPLETED',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      res.status(200).json({
        success: true,
        data: refund
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Refund not found'
        }
      });
    }
  },
  
  getRefundsByPaymentId: async (req, res) => {
    try {
      const { paymentId } = req.params;
      
      // Mock refunds data
      const refunds = [{
        refundId: 'mock-refund-1',
        paymentId,
        amount: 25.97,
        reason: 'Customer requested refund',
        status: 'COMPLETED',
        createdAt: new Date(),
        updatedAt: new Date()
      }];
      
      res.status(200).json({
        success: true,
        data: refunds,
        total: refunds.length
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
  
  updateRefundStatus: async (req, res) => {
    try {
      const { refundId } = req.params;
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
      
      // Mock updated refund
      const refund = {
        refundId,
        paymentId: 'mock-payment-id',
        amount: 25.97,
        reason: 'Customer requested refund',
        status,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      res.status(200).json({
        success: true,
        data: refund,
        message: 'Refund status updated successfully'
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
  
  getRefundOverview: async (req, res) => {
    try {
      // Mock overview data
      const overview = {
        totalRefunds: 12,
        totalRefundAmount: 311.64,
        averageRefundAmount: 25.97,
        refundRate: 2.7,
        statusBreakdown: {
          PENDING: 2,
          PROCESSING: 1,
          COMPLETED: 8,
          FAILED: 1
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

// Create refund
router.post('/', validateRefund, refundController.createRefund);

// Get refund by ID
router.get('/:refundId', refundController.getRefundById);

// Get refunds by payment ID
router.get('/payment/:paymentId', refundController.getRefundsByPaymentId);

// Update refund status
router.patch('/:refundId/status', refundController.updateRefundStatus);

// Get refund statistics
router.get('/stats/overview', refundController.getRefundOverview);

module.exports = router;