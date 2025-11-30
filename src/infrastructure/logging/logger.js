const { createLogger, format, transports } = require('winston');
const path = require('path');
const fs = require('fs');
const logsDir = path.join(__dirname, '../../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}
class Logger {
  constructor(serviceName = 'order-service') {
    this.serviceName = serviceName;
    this.logger = this.initializeLogger();
  }

  initializeLogger() {
    const logFormat = format.combine(
      format.timestamp({
        format: 'YYYY-MM-DD HH:mm:ss.SSS'
      }),
      format.errors({ stack: true }),
      format.json(),
      format.printf(({ timestamp, level, message, stack, ...meta }) => {
        let log = `${timestamp} [${level.toUpperCase()}] ${this.serviceName}: ${message}`;
        
        if (stack) {
          log += `\n${stack}`;
        }
        
        if (Object.keys(meta).length > 0) {
          log += `\n${JSON.stringify(meta, null, 2)}`;
        }
        
        return log;
      })
    );

    const consoleFormat = format.combine(
      format.colorize(),
      format.timestamp({
        format: 'YYYY-MM-DD HH:mm:ss.SSS'
      }),
      format.printf(({ timestamp, level, message, stack, ...meta }) => {
        let log = `${timestamp} [${level}] ${this.serviceName}: ${message}`;
        
        if (stack) {
          log += `\n${stack}`;
        }
        
        if (Object.keys(meta).length > 0 && process.env.NODE_ENV === 'development') {
          log += `\n${JSON.stringify(meta, null, 2)}`;
        }
        
        return log;
      })
    );

    const logger = createLogger({
      level: process.env.LOG_LEVEL || 'info',
      defaultMeta: { 
        service: this.serviceName,
        environment: process.env.NODE_ENV || 'development'
      },
      transports: [
        // Console transport for development
        new transports.Console({
          format: consoleFormat,
          handleExceptions: true,
          handleRejections: true
        }),
        
        // File transport for errors
        new transports.File({
          filename: path.join(__dirname, '../../../logs/error.log'),
          level: 'error',
          format: logFormat,
          maxsize: 5242880, // 5MB
          maxFiles: 5
        }),
        
        // File transport for all logs
        new transports.File({
          filename: path.join(__dirname, '../../../logs/combined.log'),
          format: logFormat,
          maxsize: 5242880, // 5MB
          maxFiles: 5
        })
      ],
      exceptionHandlers: [
        new transports.File({ 
          filename: path.join(__dirname, '../../../logs/exceptions.log'),
          format: logFormat
        })
      ],
      rejectionHandlers: [
        new transports.File({ 
          filename: path.join(__dirname, '../../../logs/rejections.log'),
          format: logFormat
        })
      ]
    });

    // Create a stream for Morgan HTTP logging
    logger.stream = {
      write: (message) => {
        logger.info(message.trim());
      }
    };

    return logger;
  }

  // Log methods with structured context
  info(message, meta = {}) {
    this.logger.info(message, meta);
  }

  error(message, error = null, meta = {}) {
    const logMeta = { ...meta };
    
    if (error instanceof Error) {
      logMeta.stack = error.stack;
      logMeta.errorMessage = error.message;
      logMeta.errorName = error.name;
    } else if (typeof error === 'string') {
      logMeta.errorDetails = error;
    }
    
    this.logger.error(message, logMeta);
  }

  warn(message, meta = {}) {
    this.logger.warn(message, meta);
  }

  debug(message, meta = {}) {
    this.logger.debug(message, meta);
  }

  verbose(message, meta = {}) {
    this.logger.verbose(message, meta);
  }

  // HTTP request logging
  httpRequest(req, res, responseTime, meta = {}) {
    const httpMeta = {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
      userId: req.user ? req.user.id : 'anonymous',
      ...meta
    };

    if (res.statusCode >= 400) {
      this.warn(`HTTP ${req.method} ${req.url}`, httpMeta);
    } else {
      this.info(`HTTP ${req.method} ${req.url}`, httpMeta);
    }
  }

  // Database query logging
  dbQuery(query, duration, meta = {}) {
    this.debug(`Database query executed`, {
      query: typeof query === 'string' ? query : query.sql,
      duration: `${duration}ms`,
      ...meta
    });
  }

  // Business event logging
  orderCreated(orderId, userId, totalAmount, meta = {}) {
    this.info(`Order created`, {
      orderId,
      userId,
      totalAmount,
      event: 'order_created',
      ...meta
    });
  }

  orderStatusChanged(orderId, oldStatus, newStatus, userId, meta = {}) {
    this.info(`Order status changed`, {
      orderId,
      oldStatus,
      newStatus,
      userId,
      event: 'order_status_changed',
      ...meta
    });
  }

  paymentProcessed(orderId, paymentId, amount, status, meta = {}) {
    this.info(`Payment processed`, {
      orderId,
      paymentId,
      amount,
      status,
      event: 'payment_processed',
      ...meta
    });
  }

  // Security logging
  authSuccess(userId, method, meta = {}) {
    this.info(`Authentication successful`, {
      userId,
      method,
      event: 'auth_success',
      ...meta
    });
  }

  authFailure(reason, method, ip, meta = {}) {
    this.warn(`Authentication failed`, {
      reason,
      method,
      ip,
      event: 'auth_failure',
      ...meta
    });
  }

  // Performance logging
  performance(operation, duration, meta = {}) {
    if (duration > 1000) { // Log slow operations as warnings
      this.warn(`Slow operation detected`, {
        operation,
        duration: `${duration}ms`,
        event: 'slow_operation',
        ...meta
      });
    } else {
      this.debug(`Operation completed`, {
        operation,
        duration: `${duration}ms`,
        event: 'operation_completed',
        ...meta
      });
    }
  }

  // Get the underlying Winston logger for advanced usage
  getWinstonLogger() {
    return this.logger;
  }
}

// Create default instance
const defaultLogger = new Logger();

// Export both class and default instance
module.exports = {
  Logger,
  logger: defaultLogger
};