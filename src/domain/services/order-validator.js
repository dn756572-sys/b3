const Order = require('../entities/order-entity');
const OrderItem = require('../entities/order-item-entity');
class OrderValidator {
  constructor(catalogClient) {
    this.catalogClient = catalogClient;
  }

  async validateOrderCreation(orderData) {
    const errors = [];

    // Validate user
    if (!orderData.userId) {
      errors.push('User ID is required');
    }

    // Validate delivery address
    if (!orderData.deliveryAddress) {
      errors.push('Delivery address is required');
    }

    // Validate items
    if (!orderData.items || orderData.items.length === 0) {
      errors.push('Order must contain at least one item');
    } else {
      // Validate each item
      for (const item of orderData.items) {
        const itemErrors = await this.validateOrderItem(item);
        if (itemErrors.length > 0) {
          errors.push(`Item ${item.productId}: ${itemErrors.join(', ')}`);
        }
      }
    }

    return errors;
  }

  async validateOrderItem(item) {
    const errors = [];

    if (!item.productId) {
      errors.push('Product ID is required');
    }

    if (!item.quantity || item.quantity <= 0) {
      errors.push('Valid quantity is required');
    }

    if (!item.unitPrice || item.unitPrice < 0) {
      errors.push('Valid unit price is required');
    }

    // Check product availability
    try {
      const product = await this.catalogClient.getProduct(item.productId);
      
      if (!product) {
        errors.push('Product not found');
      } else if (!product.isAvailable) {
        errors.push('Product is not available');
      } else if (product.inventory < item.quantity) {
        errors.push(`Insufficient inventory. Available: ${product.inventory}`);
      }
    } catch (error) {
      errors.push('Error validating product');
    }

    return errors;
  }

  validateOrderStatusTransition(currentStatus, newStatus) {
    const validTransitions = {
      'Pending': ['Confirmed', 'Cancelled'],
      'Confirmed': ['Preparing', 'Cancelled'],
      'Preparing': ['Ready', 'Cancelled'],
      'Ready': ['OutForDelivery'],
      'OutForDelivery': ['Delivered'],
      'Delivered': [],
      'Cancelled': []
    };

    if (!validTransitions[currentStatus]) {
      return `Invalid current status: ${currentStatus}`;
    }

    if (!validTransitions[currentStatus].includes(newStatus)) {
      return `Cannot transition from ${currentStatus} to ${newStatus}`;
    }

    return null;
  }

  validateDeliveryAddress(address) {
    const errors = [];

    if (!address.addressLine1 || address.addressLine1.trim().length < 5) {
      errors.push('Valid address line 1 is required');
    }

    if (!address.city || address.city.trim().length < 2) {
      errors.push('City is required');
    }

    if (!address.state || address.state.trim().length < 2) {
      errors.push('State is required');
    }

    if (!address.zipCode || address.zipCode.trim().length < 4) {
      errors.push('Valid zip code is required');
    }

    return errors;
  }

  async validateCartForOrder(cart) {
    const errors = [];

    if (cart.isEmpty()) {
      errors.push('Cart is empty');
    }

    // Validate each cart item
    for (const item of cart.items) {
      const itemErrors = await this.validateOrderItem({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice
      });
      
      if (itemErrors.length > 0) {
        errors.push(`Cart item ${item.productName}: ${itemErrors.join(', ')}`);
      }
    }

    return errors;
  }
}

module.exports = OrderValidator;