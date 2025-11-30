const sql = require('mssql');

// Simple console logger fallback
const logger = {
  info: (message, meta) => console.log(`[INFO] ${message}`, meta),
  error: (message, meta) => console.error(`[ERROR] ${message}`, meta),
  warn: (message, meta) => console.warn(`[WARN] ${message}`, meta)
};

class SQLServerClient {
  constructor() {
    this.pool = null;
    this.config = {
      server: process.env.DB_SERVER || 'localhost',
      database: process.env.DB_NAME || 'PaymentServiceDB',
      user: process.env.DB_USER || 'sa',
      password: process.env.DB_PASSWORD || '123456',
      port: parseInt(process.env.DB_PORT) || 1433,
      pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
      },
      options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true
      }
    };
    this.isConnected = false;
  }

  async initialize() {
    try {
      this.pool = await sql.connect(this.config);
      this.isConnected = true;
      logger.info('✅ SQL Server connected successfully', {
        server: this.config.server,
        database: this.config.database
      });

      // Initialize database tables
      await this.initializeTables();
      
      return this.pool;
    } catch (error) {
      logger.error('❌ SQL Server connection failed:', error);
      this.isConnected = false;
      throw error;
    }
  }

  async initializeTables() {
    try {
      // Import models and create tables
      const PaymentModel = require('../persistence/models/payment-model');
      const TransactionModel = require('../persistence/models/transaction-model');
      const RefundModel = require('../persistence/models/refund-model');

      await PaymentModel.createTable();
      await PaymentModel.createIndexes();
      
      // Skip other models if they don't exist yet
      try {
        if (TransactionModel && typeof TransactionModel.createTable === 'function') {
          await TransactionModel.createTable();
          await TransactionModel.createIndexes();
        }
      } catch (error) {
        logger.warn('Transaction model initialization skipped:', error.message);
      }
      
      try {
        if (RefundModel && typeof RefundModel.createTable === 'function') {
          await RefundModel.createTable();
          await RefundModel.createIndexes();
        }
      } catch (error) {
        logger.warn('Refund model initialization skipped:', error.message);
      }

      logger.info('✅ Database tables initialized successfully');
    } catch (error) {
      logger.error('❌ Database table initialization failed:', error);
      throw error;
    }
  }

  async query(query, params = {}) {
    if (!this.isConnected) {
      await this.initialize();
    }

    try {
      const request = this.pool.request();
      
      // Add parameters to request
      Object.keys(params).forEach(key => {
        request.input(key, params[key]);
      });

      const result = await request.query(query);
      return result;
    } catch (error) {
      logger.error('❌ Database query failed:', {
        query: query.substring(0, 200) + '...',
        params,
        error: error.message
      });
      throw error;
    }
  }

  async close() {
    try {
      if (this.pool) {
        await this.pool.close();
        this.isConnected = false;
        logger.info('✅ Database connection closed');
      }
    } catch (error) {
      logger.error('❌ Error closing database connection:', error);
    }
  }

  checkConnection() {
    return this.isConnected;
  }

  async healthCheck() {
    try {
      const result = await this.query('SELECT 1 as health');
      return result.recordset.length > 0;
    } catch (error) {
      return false;
    }
  }
}

// Create singleton instance
const sqlServerClient = new SQLServerClient();

// Export the instance directly with all methods
module.exports = sqlServerClient;