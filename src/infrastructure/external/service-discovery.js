const axios = require('axios');

// Import logger với fallback nếu không tìm thấy
let logger;
try {
    logger = require('../../../shared/utils/logger');
} catch (error) {
    // Fallback logger nếu file logger không tồn tại
    console.warn('Logger not found, using console fallback');
    logger = {
        info: (msg, meta) => console.log(`[INFO] ${msg}`, meta || ''),
        error: (msg, meta) => console.error(`[ERROR] ${msg}`, meta || ''),
        warn: (msg, meta) => console.warn(`[WARN] ${msg}`, meta || ''),
        debug: (msg, meta) => console.log(`[DEBUG] ${msg}`, meta || '')
    };
}

class ServiceDiscovery {
    constructor() {
        this.serviceRegistryUrl = process.env.SERVICE_DISCOVERY_URL || 'http://localhost:8761';
        this.serviceName = 'payment-service';
        this.serviceUrl = `http://localhost:${process.env.PORT || 3004}`;
        this.retryCount = 0;
        this.maxRetries = 3;
        this.isRegistered = false;
    }

    async registerWithDiscovery() {
        try {
            // Kiểm tra nếu service discovery không được enable
            if (process.env.SERVICE_DISCOVERY_ENABLED !== 'true') {
                logger.info('Service discovery disabled, skipping registration');
                return { success: true, skipped: true };
            }

            // Kiểm tra nếu đã đăng ký thành công trước đó
            if (this.isRegistered) {
                logger.info('Service already registered with discovery');
                return { success: true, alreadyRegistered: true };
            }

            const serviceData = {
                name: this.serviceName,
                url: this.serviceUrl,
                healthCheck: `${this.serviceUrl}/health`,
                metadata: {
                    version: '1.0.0',
                    environment: process.env.NODE_ENV || 'development',
                    endpoints: [
                        '/api/v1/payments',
                        '/api/v1/webhooks',
                        '/api/v1/refunds',
                        '/health'
                    ],
                    timestamp: new Date().toISOString()
                }
            };

            logger.info('Attempting to register with service discovery', {
                serviceName: this.serviceName,
                url: this.serviceUrl,
                discoveryUrl: this.serviceRegistryUrl
            });

            const response = await axios.post(
                `${this.serviceRegistryUrl}/api/v1/registry/register`,
                serviceData,
                { 
                    timeout: 10000, // Tăng timeout lên 10 giây
                    headers: {
                        'Content-Type': 'application/json',
                        'User-Agent': 'payment-service/1.0.0'
                    }
                }
            );
            
            logger.info(`✅ ${this.serviceName} registered successfully with service discovery`, {
                response: response.data
            });
            
            this.retryCount = 0;
            this.isRegistered = true;
            return response.data;

        } catch (error) {
            this.retryCount++;
            
            const errorDetails = {
                attempt: this.retryCount,
                maxRetries: this.maxRetries,
                error: error.message,
                serviceName: this.serviceName,
                discoveryUrl: this.serviceRegistryUrl
            };

            if (error.response) {
                errorDetails.status = error.response.status;
                errorDetails.data = error.response.data;
            }

            logger.error(`❌ Failed to register with service discovery:`, errorDetails);
            
            // Retry logic với exponential backoff
            if (this.retryCount < this.maxRetries) {
                const retryDelay = Math.pow(2, this.retryCount) * 1000; // 2s, 4s, 8s
                logger.info(`Retrying registration in ${retryDelay}ms...`);
                setTimeout(() => this.registerWithDiscovery(), retryDelay);
            } else {
                logger.error('Max retry attempts reached for service discovery registration');
            }
            
            return { 
                success: false, 
                error: error.message,
                code: error.code,
                attempt: this.retryCount
            };
        }
    }

    async discoverService(serviceName) {
        try {
            logger.debug(`Discovering service: ${serviceName}`);

            const response = await axios.get(
                `${this.serviceRegistryUrl}/api/v1/discovery/${serviceName}`,
                { 
                    timeout: 5000,
                    headers: {
                        'Accept': 'application/json',
                        'User-Agent': 'payment-service/1.0.0'
                    }
                }
            );

            logger.debug(`Service discovery successful for: ${serviceName}`, {
                service: response.data
            });

            return response.data;

        } catch (error) {
            logger.error(`❌ Failed to discover service ${serviceName}:`, {
                error: error.message,
                url: `${this.serviceRegistryUrl}/api/v1/discovery/${serviceName}`
            });

            // Return fallback service URLs nếu discovery fail
            const fallbackServices = {
                'user-service': 'http://localhost:3001',
                'catalog-service': 'http://localhost:3002',
                'order-service': 'http://localhost:3003',
                'notification-service': 'http://localhost:3005'
            };

            const fallbackUrl = fallbackServices[serviceName];
            if (fallbackUrl) {
                logger.warn(`Using fallback URL for ${serviceName}: ${fallbackUrl}`);
                return {
                    name: serviceName,
                    url: fallbackUrl,
                    healthCheck: `${fallbackUrl}/health`,
                    isFallback: true
                };
            }

            return null;
        }
    }

    async healthCheck() {
        try {
            const response = await axios.get(`${this.serviceUrl}/health`, { 
                timeout: 3000,
                headers: {
                    'User-Agent': 'payment-service/1.0.0'
                }
            });
            
            const isHealthy = response.status === 200;
            if (!isHealthy) {
                logger.warn('Service health check returned non-200 status', {
                    status: response.status,
                    data: response.data
                });
            }
            
            return isHealthy;

        } catch (error) {
            logger.error('Service health check failed:', {
                error: error.message,
                url: `${this.serviceUrl}/health`
            });
            return false;
        }
    }

    // Hàm để kiểm tra trạng thái kết nối service discovery
    async checkServiceDiscoveryHealth() {
        try {
            const response = await axios.get(`${this.serviceRegistryUrl}/health`, {
                timeout: 5000,
                headers: {
                    'User-Agent': 'payment-service/1.0.0'
                }
            });
            
            const isHealthy = response.status === 200;
            logger.debug('Service discovery health check:', {
                healthy: isHealthy,
                status: response.status
            });
            
            return isHealthy;

        } catch (error) {
            logger.error('Service discovery health check failed:', {
                error: error.message,
                url: `${this.serviceRegistryUrl}/health`
            });
            return false;
        }
    }

    // Hàm để unregister service khi shutdown
    async unregisterService() {
        try {
            if (!this.isRegistered) {
                return { success: true, message: 'Service was not registered' };
            }

            const response = await axios.delete(
                `${this.serviceRegistryUrl}/api/v1/registry/unregister/${this.serviceName}`,
                {
                    timeout: 5000,
                    headers: {
                        'User-Agent': 'payment-service/1.0.0'
                    }
                }
            );

            logger.info(`✅ ${this.serviceName} unregistered successfully`);
            this.isRegistered = false;
            return response.data;

        } catch (error) {
            logger.error('Failed to unregister service:', {
                error: error.message,
                serviceName: this.serviceName
            });
            return { success: false, error: error.message };
        }
    }
}

// Tạo instance và export
const serviceDiscovery = new ServiceDiscovery();

// Export functions để tương thích với code hiện tại
module.exports = {
    registerWithDiscovery: () => serviceDiscovery.registerWithDiscovery(),
    discoverService: (serviceName) => serviceDiscovery.discoverService(serviceName),
    healthCheck: () => serviceDiscovery.healthCheck(),
    checkServiceDiscoveryHealth: () => serviceDiscovery.checkServiceDiscoveryHealth(),
    unregisterService: () => serviceDiscovery.unregisterService(),
    // Export instance để có thể truy cập trực tiếp nếu cần
    instance: serviceDiscovery
};