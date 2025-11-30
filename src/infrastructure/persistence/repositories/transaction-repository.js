const { sql } = require('../../database/sql-server-client');
const TransactionModel = require('../models/transaction-model');

class TransactionRepository {
  async save(transaction) {
    const transactionData = TransactionModel.fromEntity(transaction);
    
    const query = `
      INSERT INTO transactions (
        transaction_id, payment_id, type, amount, currency, status,
        gateway_transaction_id, gateway_response, metadata, created_at
      ) 
      VALUES (
        @transaction_id, @payment_id, @type, @amount, @currency, @status,
        @gateway_transaction_id, @gateway_response, @metadata, @created_at
      )
    `;
    
    await sql.query(query, transactionData);
    return transaction;
  }

  async findById(transactionId) {
    const query = 'SELECT * FROM transactions WHERE transaction_id = @transactionId';
    const result = await sql.query(query, { transactionId });
    
    return result.recordset.length > 0 ? TransactionModel.toEntity(result.recordset[0]) : null;
  }

  async findByPaymentId(paymentId) {
    return await TransactionModel.findByPaymentId(paymentId);
  }

  async findByGatewayId(gatewayTransactionId) {
    return await TransactionModel.findByGatewayId(gatewayTransactionId);
  }

  async findByType(paymentId, type) {
    return await TransactionModel.findByType(paymentId, type);
  }

  async update(transaction) {
    const transactionData = TransactionModel.fromEntity(transaction);
    
    const query = `
      UPDATE transactions 
      SET 
        payment_id = @payment_id,
        type = @type,
        amount = @amount,
        currency = @currency,
        status = @status,
        gateway_transaction_id = @gateway_transaction_id,
        gateway_response = @gateway_response,
        metadata = @metadata
      WHERE transaction_id = @transaction_id
    `;
    
    await sql.query(query, transactionData);
    return transaction;
  }

  async getTransactionSummary(paymentId) {
    return await TransactionModel.getTransactionSummary(paymentId);
  }

  async getLatestTransaction(paymentId, type = null) {
    let query = `
      SELECT TOP 1 * FROM transactions 
      WHERE payment_id = @paymentId
    `;
    
    const params = { paymentId };
    
    if (type) {
      query += ' AND type = @type';
      params.type = type;
    }
    
    query += ' ORDER BY created_at DESC';
    
    const result = await sql.query(query, params);
    return result.recordset.length > 0 ? TransactionModel.toEntity(result.recordset[0]) : null;
  }
}

module.exports = TransactionRepository;