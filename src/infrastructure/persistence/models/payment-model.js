// SỬA PATH IMPORT - THỬ CÁC OPTIONS
let sql;
try {
  // Thử path đầu tiên
  sql = require('../../database/sql-server-client');
} catch (error) {
  try {
    // Thử path thứ hai
    sql = require('../database/sql-server-client');
  } catch (error2) {
    try {
      // Thử path thứ ba
      sql = require('../../../infrastructure/database/sql-server-client');
    } catch (error3) {
      console.error('❌ Không thể tìm thấy sql-server-client module');
      console.error('Tried paths:');
      console.error('1. ../../database/sql-server-client');
      console.error('2. ../database/sql-server-client'); 
      console.error('3. ../../../infrastructure/database/sql-server-client');
      throw error3;
    }
  }
}

class PaymentModel {
  static async createTable() {
    try {
      const query = `
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Payments' AND xtype='U')
        CREATE TABLE Payments (
          PaymentId UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
          OrderId UNIQUEIDENTIFIER NOT NULL,
          UserId UNIQUEIDENTIFIER NOT NULL,
          Amount DECIMAL(10,2) NOT NULL,
          Currency NVARCHAR(3) DEFAULT 'VND',
          PaymentMethod NVARCHAR(50) NOT NULL,
          PaymentStatus NVARCHAR(50) NOT NULL DEFAULT 'Pending',
          PaymentGateway NVARCHAR(100),
          TransactionId NVARCHAR(255),
          GatewayResponse NVARCHAR(MAX),
          PaymentDate DATETIME2 DEFAULT GETDATE(),
          CreatedAt DATETIME2 DEFAULT GETDATE()
        )
      `;
      await sql.query(query);
      console.log('✅ Payments table created successfully');
    } catch (error) {
      console.error('❌ Failed to create Payments table:', error.message);
      throw error;
    }
  }

  static async createIndexes() {
    const indexes = [
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Payments_OrderId') CREATE INDEX IX_Payments_OrderId ON Payments(OrderId)`,
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Payments_UserId') CREATE INDEX IX_Payments_UserId ON Payments(UserId)`,
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Payments_PaymentStatus') CREATE INDEX IX_Payments_PaymentStatus ON Payments(PaymentStatus)`,
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Payments_CreatedAt') CREATE INDEX IX_Payments_CreatedAt ON Payments(CreatedAt)`,
      `IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name = 'IX_Payments_TransactionId') CREATE INDEX IX_Payments_TransactionId ON Payments(TransactionId) WHERE TransactionId IS NOT NULL`
    ];

    for (const indexQuery of indexes) {
      try {
        await sql.query(indexQuery);
        console.log(`✅ Index created: ${indexQuery.substring(0, 50)}...`);
      } catch (error) {
        // Index might already exist
        console.log('⚠️ Index creation skipped:', error.message);
      }
    }
  }

  static toEntity(row) {
    try {
      // SỬA PATH DOMAIN ENTITY
      let Payment;
      try {
        Payment = require('../../../domain/entities/payment-entity');
      } catch (error) {
        // Fallback nếu không tìm thấy domain entity
        console.log('⚠️ Payment domain entity not found, using simple object');
        return {
          id: row.PaymentId,
          orderId: row.OrderId,
          userId: row.UserId,
          amount: parseFloat(row.Amount),
          currency: row.Currency,
          paymentMethod: row.PaymentMethod,
          paymentStatus: row.PaymentStatus,
          paymentGateway: row.PaymentGateway,
          transactionId: row.TransactionId,
          gatewayResponse: row.GatewayResponse ? JSON.parse(row.GatewayResponse) : null,
          paymentDate: new Date(row.PaymentDate),
          createdAt: new Date(row.CreatedAt)
        };
      }
      
      return new Payment({
        id: row.PaymentId,
        orderId: row.OrderId,
        userId: row.UserId,
        amount: parseFloat(row.Amount),
        currency: row.Currency,
        paymentMethod: row.PaymentMethod,
        paymentStatus: row.PaymentStatus,
        paymentGateway: row.PaymentGateway,
        transactionId: row.TransactionId,
        gatewayResponse: row.GatewayResponse ? JSON.parse(row.GatewayResponse) : null,
        paymentDate: new Date(row.PaymentDate),
        createdAt: new Date(row.CreatedAt)
      });
    } catch (error) {
      console.error('❌ Error converting to entity:', error);
      throw error;
    }
  }

  static fromEntity(payment) {
    return {
      PaymentId: payment.id,
      OrderId: payment.orderId,
      UserId: payment.userId,
      Amount: payment.amount,
      Currency: payment.currency,
      PaymentMethod: payment.paymentMethod,
      PaymentStatus: payment.paymentStatus,
      PaymentGateway: payment.paymentGateway,
      TransactionId: payment.transactionId,
      GatewayResponse: payment.gatewayResponse ? JSON.stringify(payment.gatewayResponse) : null,
      PaymentDate: payment.paymentDate,
      CreatedAt: payment.createdAt
    };
  }

  static async create(paymentData) {
    try {
      const query = `
        INSERT INTO Payments (
          PaymentId, OrderId, UserId, Amount, Currency, PaymentMethod, 
          PaymentStatus, PaymentGateway, TransactionId, GatewayResponse, PaymentDate
        ) 
        OUTPUT INSERTED.*
        VALUES (
          @PaymentId, @OrderId, @UserId, @Amount, @Currency, @PaymentMethod, 
          @PaymentStatus, @PaymentGateway, @TransactionId, @GatewayResponse, @PaymentDate
        )
      `;
      
      const result = await sql.query(query, paymentData);
      return result.recordset.length > 0 ? this.toEntity(result.recordset[0]) : null;
    } catch (error) {
      console.error('❌ Error creating payment:', error);
      throw error;
    }
  }

  static async findById(paymentId) {
    try {
      const query = 'SELECT * FROM Payments WHERE PaymentId = @PaymentId';
      const result = await sql.query(query, { PaymentId: paymentId });
      return result.recordset.length > 0 ? this.toEntity(result.recordset[0]) : null;
    } catch (error) {
      console.error('❌ Error finding payment by ID:', error);
      throw error;
    }
  }

  static async findByOrderId(orderId) {
    try {
      const query = `
        SELECT * FROM Payments 
        WHERE OrderId = @OrderId
        ORDER BY CreatedAt DESC
      `;
      
      const result = await sql.query(query, { OrderId: orderId });
      return result.recordset.map(row => this.toEntity(row));
    } catch (error) {
      console.error('❌ Error finding payments by order ID:', error);
      throw error;
    }
  }

  static async findByUserId(userId, limit = 50, offset = 0) {
    try {
      const query = `
        SELECT * FROM Payments 
        WHERE UserId = @UserId
        ORDER BY CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `;
      
      const result = await sql.query(query, { 
        UserId: userId, 
        Limit: limit, 
        Offset: offset 
      });
      return result.recordset.map(row => this.toEntity(row));
    } catch (error) {
      console.error('❌ Error finding payments by user ID:', error);
      throw error;
    }
  }

  static async findByStatus(status, limit = 100) {
    try {
      const query = `
        SELECT * FROM Payments 
        WHERE PaymentStatus = @PaymentStatus
        ORDER BY CreatedAt DESC
      `;
      
      const result = await sql.query(query, { PaymentStatus: status, Limit: limit });
      return result.recordset.map(row => this.toEntity(row));
    } catch (error) {
      console.error('❌ Error finding payments by status:', error);
      throw error;
    }
  }

  static async findByTransactionId(transactionId) {
    try {
      const query = `
        SELECT * FROM Payments 
        WHERE TransactionId = @TransactionId
      `;
      
      const result = await sql.query(query, { TransactionId: transactionId });
      return result.recordset.length > 0 ? this.toEntity(result.recordset[0]) : null;
    } catch (error) {
      console.error('❌ Error finding payment by transaction ID:', error);
      throw error;
    }
  }

  static async updateStatus(paymentId, status, gatewayResponse = null) {
    try {
      const query = `
        UPDATE Payments 
        SET PaymentStatus = @PaymentStatus, 
            GatewayResponse = @GatewayResponse,
            CreatedAt = GETDATE()
        WHERE PaymentId = @PaymentId
      `;
      
      await sql.query(query, { 
        PaymentId: paymentId, 
        PaymentStatus: status, 
        GatewayResponse: gatewayResponse 
      });
      return this.findById(paymentId);
    } catch (error) {
      console.error('❌ Error updating payment status:', error);
      throw error;
    }
  }

  static async getPaymentStats(startDate, endDate) {
    try {
      const query = `
        SELECT 
          PaymentStatus as status,
          COUNT(*) as count,
          SUM(Amount) as total_amount,
          AVG(Amount) as average_amount
        FROM Payments 
        WHERE CreatedAt BETWEEN @StartDate AND @EndDate
        GROUP BY PaymentStatus
      `;
      
      const result = await sql.query(query, { StartDate: startDate, EndDate: endDate });
      return result.recordset;
    } catch (error) {
      console.error('❌ Error getting payment stats:', error);
      throw error;
    }
  }

  // Thêm method health check
  static async healthCheck() {
    try {
      const result = await sql.query('SELECT 1 as health');
      return result.recordset.length > 0;
    } catch (error) {
      return false;
    }
  }
}

module.exports = PaymentModel;