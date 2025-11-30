const { sql } = require('../../database/sql-server-client');
const PaymentModel = require('../models/payment-model');

class PaymentRepository {
  async save(payment) {
    const paymentData = PaymentModel.fromEntity(payment);
    
    const query = `
      INSERT INTO payments (
        payment_id, order_id, user_id, amount, currency, payment_method, 
        status, gateway, gateway_transaction_id, gateway_response, metadata, created_at, updated_at
      ) 
      VALUES (
        @payment_id, @order_id, @user_id, @amount, @currency, @payment_method,
        @status, @gateway, @gateway_transaction_id, @gateway_response, @metadata, @created_at, @updated_at
      )
    `;
    
    await sql.query(query, paymentData);
    return payment;
  }

  async findById(paymentId) {
    const query = 'SELECT * FROM payments WHERE payment_id = @paymentId';
    const result = await sql.query(query, { paymentId });
    
    return result.recordset.length > 0 ? PaymentModel.toEntity(result.recordset[0]) : null;
  }

  async findByOrderId(orderId) {
    return await PaymentModel.findByOrderId(orderId);
  }

  async findByUserId(userId, limit = 50, offset = 0) {
    return await PaymentModel.findByUserId(userId, limit, offset);
  }

  async findByGatewayTransactionId(gatewayTransactionId) {
    return await PaymentModel.findByGatewayTransactionId(gatewayTransactionId);
  }

  async findByStatus(status, limit = 100) {
    return await PaymentModel.findByStatus(status, limit);
  }

  async update(payment) {
    const paymentData = PaymentModel.fromEntity(payment);
    
    const query = `
      UPDATE payments 
      SET 
        order_id = @order_id,
        user_id = @user_id,
        amount = @amount,
        currency = @currency,
        payment_method = @payment_method,
        status = @status,
        gateway = @gateway,
        gateway_transaction_id = @gateway_transaction_id,
        gateway_response = @gateway_response,
        metadata = @metadata,
        updated_at = @updated_at
      WHERE payment_id = @payment_id
    `;
    
    await sql.query(query, paymentData);
    return payment;
  }

  async delete(paymentId) {
    const query = 'DELETE FROM payments WHERE payment_id = @paymentId';
    await sql.query(query, { paymentId });
  }

  async findRefundsByPaymentId(paymentId) {
    const RefundRepository = require('./refund-repository');
    const refundRepository = new RefundRepository();
    return await refundRepository.findByPaymentId(paymentId);
  }

  async getPaymentStats(startDate, endDate) {
    return await PaymentModel.getPaymentStats(startDate, endDate);
  }

  async searchPayments(criteria) {
    let query = 'SELECT * FROM payments WHERE 1=1';
    const params = {};

    if (criteria.userId) {
      query += ' AND user_id = @userId';
      params.userId = criteria.userId;
    }

    if (criteria.status) {
      query += ' AND status = @status';
      params.status = criteria.status;
    }

    if (criteria.paymentMethod) {
      query += ' AND payment_method = @paymentMethod';
      params.paymentMethod = criteria.paymentMethod;
    }

    if (criteria.startDate) {
      query += ' AND created_at >= @startDate';
      params.startDate = criteria.startDate;
    }

    if (criteria.endDate) {
      query += ' AND created_at <= @endDate';
      params.endDate = criteria.endDate;
    }

    query += ' ORDER BY created_at DESC';

    if (criteria.limit) {
      query += ' OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY';
      params.limit = criteria.limit;
      params.offset = criteria.offset || 0;
    }

    const result = await sql.query(query, params);
    return result.recordset.map(row => PaymentModel.toEntity(row));
  }
}

module.exports = PaymentRepository;