const { CreateOrderDTO, AddToCartDTO } = require('../../application/dtos/order-dto');

class OrderValidationMiddleware {
  validateOrderCreation(req, res, next) {
    try {
      const dto = new CreateOrderDTO(req.body);
      const errors = dto.validate();
      
      if (errors.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors
        });
      }
      
      next();
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  validateOrderStatusUpdate(req, res, next) {
    const { newStatus, notes } = req.body;
    const errors = [];

    if (!newStatus) {
      errors.push('New status is required');
    }

    const validStatuses = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'OutForDelivery', 'Delivered', 'Cancelled'];
    if (!validStatuses.includes(newStatus)) {
      errors.push(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }

    if (notes && notes.length > 500) {
      errors.push('Notes too long');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    next();
  }

  validateAddToCart(req, res, next) {
    try {
      const dto = new AddToCartDTO(req.body);
      const errors = dto.validate();
      
      if (errors.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors
        });
      }
      
      next();
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  validateUpdateCartItem(req, res, next) {
    const { quantity, specialInstructions } = req.body;
    const errors = [];

    if (quantity !== undefined && (quantity <= 0 || quantity > 50)) {
      errors.push('Quantity must be between 1 and 50');
    }

    if (specialInstructions && specialInstructions.length > 500) {
      errors.push('Special instructions too long');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    next();
  }

  validatePayment(req, res, next) {
    const { paymentMethod } = req.body;
    const errors = [];

    if (!paymentMethod) {
      errors.push('Payment method is required');
    }

    const validPaymentMethods = ['CreditCard', 'DebitCard', 'PayPal', 'MoMo', 'Cash'];
    if (!validPaymentMethods.includes(paymentMethod)) {
      errors.push(`Invalid payment method. Must be one of: ${validPaymentMethods.join(', ')}`);
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    next();
  }
}

module.exports = OrderValidationMiddleware;