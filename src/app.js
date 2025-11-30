const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Simple console logger fallback
const logger = {
  info: (message, meta) => console.log(`[INFO] ${message}`, meta),
  error: (message, meta) => console.error(`[ERROR] ${message}`, meta),
  warn: (message, meta) => console.warn(`[WARN] ${message}`, meta),
  debug: (message, meta) => console.log(`[DEBUG] ${message}`, meta)
};

// Mock service discovery client
const serviceDiscoveryClient = {
  registerWithDiscovery: async () => {
    try {
      const axios = require('axios');
      const discoveryUrl = process.env.SERVICE_DISCOVERY_URL || 'http://localhost:8761';
      
      const serviceData = {
        name: 'payment-service',
        version: '1.0.0',
        url: process.env.SERVICE_URL || 'http://localhost:3004',
        healthCheckUrl: '/health',
        metadata: {
          environment: process.env.NODE_ENV || 'development',
          port: process.env.PORT || 3004
        }
      };

      // Try to register with service discovery
      const response = await axios.post(`${discoveryUrl}/api/v1/registry/register`, serviceData, {
        timeout: 5000
      });
      
      logger.info('✅ Payment Service registered with service discovery', {
        service: 'payment-service',
        environment: process.env.NODE_ENV || 'development'
      });
      
      return response.data;
    } catch (error) {
      logger.warn('Service discovery registration failed, continuing without discovery:', error.message);
      return { success: false, message: 'Service discovery unavailable' };
    }
  }
};

// Import database client
const sqlServerClient = require('./infrastructure/database/sql-server-client');

class PaymentService {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3005;
    
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  async initializeDatabase() {
    try {
      await sqlServerClient.initialize();
      logger.info('✅ SQL Server connected successfully', {
        service: 'payment-service',
        environment: process.env.NODE_ENV || 'development',
        server: process.env.DB_SERVER || 'localhost',
        database: process.env.DB_NAME || 'PaymentServiceDB'
      });
    } catch (error) {
      logger.error('❌ Database connection failed:', {
        service: 'payment-service',
        environment: process.env.NODE_ENV || 'development',
        error: error.message
      });
      // Don't exit process for development
      if (process.env.NODE_ENV === 'production') {
        process.exit(1);
      }
    }
  }

  initializeMiddlewares() {
    // Security middleware
    this.app.use(helmet());
    this.app.use(cors());
    
    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));
    
    // Compression
    this.app.use(compression());
    
    // Logging
    this.app.use(morgan('combined', { 
      stream: { write: message => logger.info(message.trim()) } 
    }));
    
    // Request logging middleware
    this.app.use((req, res, next) => {
      req.correlationId = req.headers['x-correlation-id'] || `pay-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      logger.info('Payment Request', {
        correlationId: req.correlationId,
        method: req.method,
        url: req.url,
        userAgent: req.get('User-Agent'),
        ip: req.ip
      });
      next();
    });
  }

  initializeRoutes() {
    // Health check endpoint
    this.app.get('/health', async (req, res) => {
      const dbHealth = await sqlServerClient.healthCheck();
      
      res.status(200).json({
        status: 'OK',
        service: 'payment-service',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        database: dbHealth ? 'connected' : 'disconnected',
        environment: process.env.NODE_ENV || 'development'
      });
    });

    // API routes - Sử dụng try-catch để tránh lỗi nếu routes chưa có
    try {
      const paymentRoutes = require('./interfaces/routes/payment-routes');
      this.app.use('/api/v1/payments', paymentRoutes);
      logger.info('✅ Payment routes loaded');
    } catch (error) {
      logger.warn('Payment routes not available yet:', {
        service: 'payment-service',
        environment: process.env.NODE_ENV || 'development'
      });
    }

    try {
      const webhookRoutes = require('./interfaces/routes/webhook-routes');
      this.app.use('/api/v1/webhooks', webhookRoutes);
      logger.info('✅ Webhook routes loaded');
    } catch (error) {
      logger.warn('Webhook routes not available yet:', {
        service: 'payment-service',
        environment: process.env.NODE_ENV || 'development'
      });
    }

    try {
      const refundRoutes = require('./interfaces/routes/refund-routes');
      this.app.use('/api/v1/refunds', refundRoutes);
      logger.info('✅ Refund routes loaded');
    } catch (error) {
      logger.warn('Refund routes not available yet:', {
        service: 'payment-service',
        environment: process.env.NODE_ENV || 'development'
      });
    }

    // Service discovery endpoint
    this.app.get('/discovery', (req, res) => {
      res.json({
        service: 'payment-service',
        version: '1.0.0',
        status: 'running',
        port: this.port,
        endpoints: [
          '/api/v1/payments',
          '/api/v1/webhooks',
          '/api/v1/refunds',
          '/health'
        ],
        timestamp: new Date().toISOString()
      });
    });

    // Basic info endpoint
    this.app.get('/', (req, res) => {
      res.json({
        service: 'payment-service',
        version: '1.0.0',
        status: 'running',
        description: 'Payment Processing Service for Food Ordering System',
        timestamp: new Date().toISOString()
      });
    });
  }

  initializeErrorHandling() {
    // 404 handler
    this.app.use((req, res) => {
      logger.warn('Route not found', {
        correlationId: req.correlationId,
        method: req.method,
        url: req.url
      });
      
      res.status(404).json({
        error: 'Route not found',
        code: 'ROUTE_NOT_FOUND',
        correlationId: req.correlationId,
        path: req.url,
        timestamp: new Date().toISOString()
      });
    });

    // Global error handler
    this.app.use((error, req, res, next) => {
      logger.error('Payment Service Error', {
        correlationId: req.correlationId,
        error: error.message,
        stack: error.stack,
        url: req.url,
        method: req.method
      });

      const statusCode = error.statusCode || 500;
      const response = {
        error: error.message || 'Internal Server Error',
        code: error.code || 'INTERNAL_ERROR',
        correlationId: req.correlationId,
        timestamp: new Date().toISOString()
      };

      if (process.env.NODE_ENV === 'development') {
        response.stack = error.stack;
      }

      res.status(statusCode).json(response);
    });
  }

  async initializeServiceDiscovery() {
    if (process.env.SERVICE_DISCOVERY_ENABLED !== 'false') {
      try {
        await serviceDiscoveryClient.registerWithDiscovery();
      } catch (error) {
        logger.warn('Service discovery initialization failed, continuing without discovery:', error.message);
      }
    }
  }

  async start() {
    // Initialize database first
    await this.initializeDatabase();
    
    // Initialize service discovery
    await this.initializeServiceDiscovery();
    
    this.server = this.app.listen(this.port, () => {
      logger.info(`🚀 Payment Service running on port ${this.port}`);
      logger.info(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`⏰ Started at: ${new Date().toISOString()}`);
    });

    // Graceful shutdown
    process.on('SIGTERM', this.gracefulShutdown.bind(this));
    process.on('SIGINT', this.gracefulShutdown.bind(this));
    
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', { promise, reason });
    });

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception thrown:', error);
      process.exit(1);
    });
  }

  async gracefulShutdown() {
    logger.info('🛑 Payment Service shutting down gracefully...');
    
    // Close server
    if (this.server) {
      this.server.close(async () => {
        logger.info('✅ HTTP server closed');
        
        // Close database connections
        await sqlServerClient.close();
        logger.info('✅ Database connections closed');
        
        process.exit(0);
      });

      // Force close after 10 seconds
      setTimeout(() => {
        logger.error('❌ Forcing shutdown after timeout');
        process.exit(1);
      }, 10000);
    } else {
      process.exit(0);
    }
  }
}

// Start the service if this file is run directly
if (require.main === module) {
  const paymentService = new PaymentService();
  paymentService.start().catch(error => {
    logger.error('Failed to start Payment Service:', error);
    process.exit(1);
  });
}

module.exports = PaymentService;