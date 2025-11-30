const axios = require('axios');

class CatalogClient {
  constructor(serviceDiscovery, circuitBreaker) {
    this.serviceDiscovery = serviceDiscovery;
    this.circuitBreaker = circuitBreaker;
    this.baseURL = null;
  }

  async getBaseURL() {
    if (!this.baseURL) {
      this.baseURL = await this.serviceDiscovery.getServiceURL('catalog-service');
    }
    return this.baseURL;
  }

  async getProduct(productId) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/products/${productId}`;

      const response = await this.circuitBreaker.callService(() => 
        axios.get(url, { timeout: 5000 })
      );

      return {
        id: response.data.id,
        productName: response.data.productName,
        price: response.data.price,
        isAvailable: response.data.isAvailable,
        inventory: response.data.inventory,
        categoryId: response.data.categoryId,
        preparationTime: response.data.preparationTime
      };
    } catch (error) {
      if (error.response && error.response.status === 404) {
        return null;
      }
      throw new Error(`Failed to get product: ${error.message}`);
    }
  }

  async getProducts(productIds) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/products/batch`;

      const response = await this.circuitBreaker.callService(() =>
        axios.post(url, { productIds }, { timeout: 5000 })
      );

      return response.data.products;
    } catch (error) {
      throw new Error(`Failed to get products: ${error.message}`);
    }
  }

  async updateInventory(productId, quantityChange) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/products/${productId}/inventory`;

      const response = await this.circuitBreaker.callService(() =>
        axios.patch(url, { quantityChange }, { timeout: 5000 })
      );

      return response.data;
    } catch (error) {
      throw new Error(`Failed to update inventory: ${error.message}`);
    }
  }

  async validateProducts(productIds) {
    try {
      const baseURL = await this.getBaseURL();
      const url = `${baseURL}/api/products/validate`;

      const response = await this.circuitBreaker.callService(() =>
        axios.post(url, { productIds }, { timeout: 5000 })
      );

      return response.data;
    } catch (error) {
      throw new Error(`Failed to validate products: ${error.message}`);
    }
  }

  async checkAvailability(productId, quantity) {
    try {
      const product = await this.getProduct(productId);
      
      if (!product) {
        return { available: false, reason: 'Product not found' };
      }

      if (!product.isAvailable) {
        return { available: false, reason: 'Product not available' };
      }

      if (product.inventory < quantity) {
        return { 
          available: false, 
          reason: 'Insufficient inventory',
          availableQuantity: product.inventory 
        };
      }

      return { available: true, product };
    } catch (error) {
      return { available: false, reason: error.message };
    }
  }
}

module.exports = CatalogClient;