const logger = require('../../shared/utils/logger');
const ProcessPayment = require('../../application/use-cases/process-payment');
const GetPayment = require('../../application/use-cases/get-payment');
const UpdatePaymentStatus = require('../../application/use-cases/update-payment-status');

class PaymentController {
    constructor() {
        this.processPayment = this.processPayment.bind(this);
        this.getPaymentById = this.getPaymentById.bind(this);
        this.getPaymentsByOrderId = this.getPaymentsByOrderId.bind(this);
        this.getPaymentsByUserId = this.getPaymentsByUserId.bind(this);
        this.updatePaymentStatus = this.updatePaymentStatus.bind(this);
        this.getDailyRevenue = this.getDailyRevenue.bind(this);
        this.getPaymentOverview = this.getPaymentOverview.bind(this);
    }

    async processPayment(req, res) {
        try {
            const { orderId, userId, amount, paymentMethod, currency = 'VND' } = req.body;
            
            const payment = await ProcessPayment.execute({
                orderId,
                userId,
                amount,
                paymentMethod,
                currency
            });

            res.status(201).json({
                success: true,
                data: payment,
                message: 'Payment processed successfully'
            });
        } catch (error) {
            logger.error('Payment processing failed:', error);
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    }

    async getPaymentById(req, res) {
        try {
            const { paymentId } = req.params;
            const payment = await GetPayment.byId(paymentId);
            
            if (!payment) {
                return res.status(404).json({
                    success: false,
                    error: 'Payment not found'
                });
            }

            res.json({
                success: true,
                data: payment
            });
        } catch (error) {
            logger.error('Get payment failed:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    async getPaymentsByOrderId(req, res) {
        try {
            const { orderId } = req.params;
            const payments = await GetPayment.byOrderId(orderId);
            
            res.json({
                success: true,
                data: payments,
                count: payments.length
            });
        } catch (error) {
            logger.error('Get payments by order failed:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    async getPaymentsByUserId(req, res) {
        try {
            const { userId } = req.params;
            const { limit = 50, offset = 0 } = req.query;
            
            const payments = await GetPayment.byUserId(userId, parseInt(limit), parseInt(offset));
            
            res.json({
                success: true,
                data: payments,
                count: payments.length
            });
        } catch (error) {
            logger.error('Get payments by user failed:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    async updatePaymentStatus(req, res) {
        try {
            const { paymentId } = req.params;
            const { status, gatewayResponse } = req.body;
            
            const payment = await UpdatePaymentStatus.execute(paymentId, status, gatewayResponse);
            
            res.json({
                success: true,
                data: payment,
                message: 'Payment status updated successfully'
            });
        } catch (error) {
            logger.error('Update payment status failed:', error);
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    }

    async getDailyRevenue(req, res) {
        try {
            const { days = 30 } = req.query;
            const revenueStats = await GetPayment.dailyRevenue(parseInt(days));
            
            res.json({
                success: true,
                data: revenueStats
            });
        } catch (error) {
            logger.error('Get daily revenue failed:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    async getPaymentOverview(req, res) {
        try {
            const { startDate, endDate } = req.query;
            const overview = await GetPayment.overview(startDate, endDate);
            
            res.json({
                success: true,
                data: overview
            });
        } catch (error) {
            logger.error('Get payment overview failed:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}

module.exports = new PaymentController();