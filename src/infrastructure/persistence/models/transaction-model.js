const sql = require('../../database/sql-server-client');

class TransactionModel {
  static async createTable() {
    const query = `
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Transactions' AND xtype='U')
      CREATE TABLE Transactions (
        TransactionId UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        PaymentId UNIQUEIDENTIFIER NOT NULL,
        TransactionType NVARCHAR(50) NOT NULL,
        Amount DECIMAL(10,2) NOT NULL,
        Status NVARCHAR(50) NOT NULL,
        GatewayTransactionId NVARCHAR(255),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        FOREIGN KEY (PaymentId) REFERENCES Payments(PaymentId)
      )
    `;
    await sql.query(query);
  }

  static async createIndexes() {
    const indexes = [
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Transactions_PaymentId') CREATE INDEX IX_Transactions_PaymentId ON Transactions(PaymentId)`,
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Transactions_TransactionType') CREATE INDEX IX_Transactions_TransactionType ON Transactions(TransactionType)`,
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Transactions_Status') CREATE INDEX IX_Transactions_Status ON Transactions(Status)`,
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Transactions_CreatedAt') CREATE INDEX IX_Transactions_CreatedAt ON Transactions(CreatedAt)`
    ];

    for (const indexQuery of indexes) {
      try {
        await sql.query(indexQuery);
      } catch (error) {
        console.log('Index creation skipped:', error.message);
      }
    }
  }

  static async create(transactionData) {
    const query = `
      INSERT INTO Transactions (
        PaymentId, TransactionType, Amount, Status, GatewayTransactionId
      ) 
      OUTPUT INSERTED.*
      VALUES (
        @PaymentId, @TransactionType, @Amount, @Status, @GatewayTransactionId
      )
    `;
    
    const result = await sql.query(query, transactionData);
    return result.recordset[0];
  }

  static async findByPaymentId(paymentId) {
    const query = `
      SELECT * FROM Transactions 
      WHERE PaymentId = @PaymentId 
      ORDER BY CreatedAt DESC
    `;
    
    const result = await sql.query(query, { PaymentId: paymentId });
    return result.recordset;
  }

  static async findByGatewayTransactionId(gatewayTransactionId) {
    const query = `SELECT * FROM Transactions WHERE GatewayTransactionId = @GatewayTransactionId`;
    const result = await sql.query(query, { GatewayTransactionId: gatewayTransactionId });
    return result.recordset[0] || null;
  }

  static async updateStatus(transactionId, status) {
    const query = `
      UPDATE Transactions 
      SET Status = @Status
      WHERE TransactionId = @TransactionId
    `;
    
    await sql.query(query, { TransactionId: transactionId, Status: status });
  }

  static async getTransactionStats(paymentId) {
    const query = `
      SELECT 
        TransactionType,
        Status,
        COUNT(*) as count,
        SUM(Amount) as total_amount
      FROM Transactions 
      WHERE PaymentId = @PaymentId
      GROUP BY TransactionType, Status
    `;
    
    const result = await sql.query(query, { PaymentId: paymentId });
    return result.recordset;
  }
}

module.exports = TransactionModel;