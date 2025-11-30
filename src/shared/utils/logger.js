const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Đảm bảo thư mục logs tồn tại
const logsDir = path.join(__dirname, '../../../logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Tạo logger cơ bản
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
        winston.format.timestamp({
            format: 'YYYY-MM-DD HH:mm:ss'
        }),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { 
        service: 'payment-service',
        environment: process.env.NODE_ENV || 'development'
    },
    transports: [
        // Console transport
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.timestamp({
                    format: 'YYYY-MM-DD HH:mm:ss'
                }),
                winston.format.printf(({ timestamp, level, message, ...meta }) => {
                    return `${timestamp} [${level}]: ${message} ${
                        Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''
                    }`;
                })
            )
        }),
        // File transport for errors
        new winston.transports.File({ 
            filename: path.join(logsDir, 'payment-service-error.log'), 
            level: 'error',
            format: winston.format.combine(
                winston.format.timestamp(),
                winston.format.json()
            )
        }),
        // File transport for all logs
        new winston.transports.File({ 
            filename: path.join(logsDir, 'payment-service-combined.log'),
            format: winston.format.combine(
                winston.format.timestamp(),
                winston.format.json()
            )
        })
    ],
    // Không throw lỗi nếu có vấn đề với transports
    exceptionHandlers: [
        new winston.transports.Console(),
        new winston.transports.File({ 
            filename: path.join(logsDir, 'payment-service-exceptions.log') 
        })
    ],
    rejectionHandlers: [
        new winston.transports.Console(),
        new winston.transports.File({ 
            filename: path.join(logsDir, 'payment-service-rejections.log') 
        })
    ]
});

// Tạo stream cho morgan
logger.stream = {
    write: (message) => {
        logger.info(message.trim());
    }
};

// Helper methods
logger.debug = function(msg, meta) {
    this.log('debug', msg, meta);
};

logger.info = function(msg, meta) {
    this.log('info', msg, meta);
};

logger.warn = function(msg, meta) {
    this.log('warn', msg, meta);
};

logger.error = function(msg, meta) {
    this.log('error', msg, meta);
};

module.exports = logger;