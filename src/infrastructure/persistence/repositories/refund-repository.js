const { sql } = require('../../database/sql-server-client');
const RefundModel = require('../models/refund-model');

class RefundRepository {
  async save(refund) {
    const refundData = RefundModel.fromEntity(refund);
    
    const query = `
      INSERT INTO refunds (
        refund_id, payment_id, amount, currency, reason, status,
        gateway_refund_id, gateway_response, processed_by, metadata, created_at, processed_at
      ) 
      VALUES (
        @refund_id, @payment_id, @amount, @currency, @reason, @status,
        @gateway_refund_id, @gateway_response, @processed_by, @metadata, @created_at, @processed_at
      )
    `;
    
    await sql.query(query, refundData);
    return refund;
  }

  async findById(refundId) {
    const query = 'SELECT * FROM refunds WHERE refund_id = @refundId';
    const result = await sql.query(query, { refundId });
    
    return result.recordset.length > 0 ? RefundModel.toEntity(result.recordset[0]) : null;
  }

  async findByPaymentId(paymentId) {
    return await RefundModel.findByPaymentId(paymentId);
  }

  async findByGatewayRefundId(gatewayRefundId) {
    return await RefundModel.findByGatewayRefundId(gatewayRefundId);
  }

  async findByStatus(status, limit = 100) {
    return await RefundModel.findByStatus(status, limit);
  }

  async update(refund) {
    const refundData = RefundModel.fromEntity(refund);
    
    const query = `
      UPDATE refunds 
      SET 
        payment_id = @payment_id,
        amount = @amount,
        currency = @currency,
        reason = @reason,
        status = @status,
        gateway_refund_id = @gateway_refund_id,
        gateway_response = @gateway_response,
        processed_by = @processed_by,
        metadata = @metadata,
        processed_at = @processed_at
      WHERE refund_id = @refund_id
    `;
    
    await sql.query(query, refundData);
    return refund;
  }

  async getRefundStats(paymentId) {
    return await RefundModel.getRefundStats(paymentId);
  }

  async getTotalRefunded(paymentId) {
    return await RefundModel.getTotalRefunded(paymentId);
  }

  async searchRefunds(criteria) {
    let query = 'SELECT * FROM refunds WHERE 1=1';
    const params = {};

    if (criteria.paymentId) {
      query += ' AND payment_id = @paymentId';
      params.paymentId = criteria.paymentId;
    }

    if (criteria.status) {
      query += ' AND status = @status';
      params.status = criteria.status;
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
    return result.recordset.map(row => RefundModel.toEntity(row));
  }
}

module.exports = RefundRepository;