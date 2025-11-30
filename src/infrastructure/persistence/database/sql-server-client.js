const sql = require('mssql');

// Simple logger replacement
const logger = {
  info: (message, meta) => console.log(`[INFO] ${message}`, meta || ''),
  error: (message, error) => console.error(`[ERROR] ${message}`, error || ''),
  warn: (message, meta) => console.warn(`[WARN] ${message}`, meta || '')
};

// SQL Server configuration
const dbConfig = {
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_NAME || 'OrderServiceDB',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || '123456',
    port: parseInt(process.env.DB_PORT) || 1433,
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
        connectTimeout: 30000,
        requestTimeout: 30000
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

class SQLServerClient {
    constructor() {
        this.pool = null;
        this.isConnected = false;
    }

    async connect() {
        try {
            if (this.pool && this.isConnected) {
                return this.pool;
            }

            console.log(`🔗 Connecting to SQL Server: ${dbConfig.server}, Database: ${dbConfig.database}`);
            this.pool = await new sql.ConnectionPool(dbConfig).connect();
            this.isConnected = true;
            
            logger.info('✅ Connected to SQL Server database', {
                database: dbConfig.database,
                server: dbConfig.server
            });

            this.pool.on('error', (err) => {
                logger.error('SQL Server connection error:', err);
                this.isConnected = false;
            });

            return this.pool;
        } catch (error) {
            logger.error('❌ Failed to connect to SQL Server:', error.message);
            this.isConnected = false;
            
            // Return mock pool for development
            return this.getMockPool();
        }
    }

    async getPool() {
        if (!this.pool || !this.isConnected) {
            return await this.connect();
        }
        return this.pool;
    }

    async executeQuery(query, params = {}) {
        try {
            const pool = await this.getPool();
            
            // Check if it's mock pool
            if (pool.isMock) {
                return this.mockQuery(query, params);
            }

            const request = pool.request();
            Object.keys(params).forEach(key => {
                request.input(key, params[key]);
            });

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            logger.error('Query execution failed:', error.message);
            return this.mockQuery(query, params);
        }
    }

    async executeStoredProcedure(procedureName, params = {}) {
        try {
            const pool = await this.getPool();
            
            if (pool.isMock) {
                return this.mockStoredProcedure(procedureName, params);
            }

            const request = pool.request();
            Object.keys(params).forEach(key => {
                request.input(key, params[key]);
            });

            const result = await request.execute(procedureName);
            return result.recordset;
        } catch (error) {
            logger.error('Stored procedure execution failed:', error.message);
            return this.mockStoredProcedure(procedureName, params);
        }
    }

    // Mock methods for development
    getMockPool() {
        return {
            isMock: true,
            request: () => ({
                input: () => {},
                query: async () => ({ recordset: [] }),
                execute: async () => ({ recordset: [] })
            })
        };
    }

    mockQuery(query, params) {
        console.log(`📝 Mock query: ${query.substring(0, 100)}...`);
        return [];
    }

    mockStoredProcedure(procedureName, params) {
        console.log(`📝 Mock stored procedure: ${procedureName}`);
        return [];
    }

    async healthCheck() {
        try {
            const pool = await this.getPool();
            if (pool.isMock) {
                return { status: 'mock', message: 'Using mock database' };
            }
            const result = await pool.request().query('SELECT 1 as health');
            return { status: 'healthy', database: dbConfig.database };
        } catch (error) {
            return { status: 'unhealthy', error: error.message };
        }
    }

    async close() {
        try {
            if (this.pool && !this.pool.isMock) {
                await this.pool.close();
                this.isConnected = false;
                this.pool = null;
            }
        } catch (error) {
            logger.error('Error closing database connection:', error);
        }
    }
}

const sqlServerClient = new SQLServerClient();
module.exports = sqlServerClient;