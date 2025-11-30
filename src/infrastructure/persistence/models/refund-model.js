const sql = require('../../database/sql-server-client');

class RefundModel {
  static async createTable() {
    const query = `
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Refunds' AND xtype='U')
      CREATE TABLE Refunds (
        RefundId UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        PaymentId UNIQUEIDENTIFIER NOT NULL,
        Amount DECIMAL(10,2) NOT NULL,
        Reason NVARCHAR(500),
        Status NVARCHAR(50) NOT NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        FOREIGN KEY (PaymentId) REFERENCES Payments(PaymentId)
      )
    `;
    await sql.query(query);
  }

  static async createIndexes() {
    const indexes = [
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Refunds_PaymentId') CREATE INDEX IX_Refunds_PaymentId ON Refunds(PaymentId)`,
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Refunds_Status') CREATE INDEX IX_Refunds_Status ON Refunds(Status)`,
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Refunds_CreatedAt') CREATE INDEX IX_Refunds_CreatedAt ON Refunds(CreatedAt)`
    ];

    for (const indexQuery of indexes) {
      try {
        await sql.query(indexQuery);
      } catch (error) {
        console.log('Index creation skipped:', error.message);
      }
    }
  }

  static async create(refundData) {
    const query = `
      INSERT INTO Refunds (
        PaymentId, Amount, Reason, Status
      ) 
      OUTPUT INSERTED.*
      VALUES (
        @PaymentId, @Amount, @Reason, @Status
      )
    `;
    
    const result = await sql.query(query, refundData);
    return result.recordset[0];
  }

  static async findById(refundId) {
    const query = `SELECT * FROM Refunds WHERE RefundId = @RefundId`;
    const result = await sql.query(query, { RefundId: refundId });
    return result.recordset[0] || null;
  }

  static async findByPaymentId(paymentId) {
    const query = `
      SELECT * FROM Refunds 
      WHERE PaymentId = @PaymentId 
      ORDER BY CreatedAt DESC
    `;
    
    const result = await sql.query(query, { PaymentId: paymentId });
    return result.recordset;
  }

  static async updateStatus(refundId, status) {
    const query = `
      UPDATE Refunds 
      SET Status = @Status
      WHERE RefundId = @RefundId
    `;
    
    await sql.query(query, { RefundId: refundId, Status: status });
    return this.findById(refundId);
  }

  static async getRefundStats(startDate, endDate) {
    const query = `
      SELECT 
        Status,
        COUNT(*) as count,
        SUM(Amount) as total_amount
      FROM Refunds 
      WHERE CreatedAt BETWEEN @StartDate AND @EndDate
      GROUP BY Status
    `;
    
    const result = await sql.query(query, { StartDate: startDate, EndDate: endDate });
    return result.recordset;
  }
}

module.exports = RefundModel;