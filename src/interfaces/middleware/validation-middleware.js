const Joi = require('joi');

class ValidationMiddleware {
  constructor() {
    this.schemas = this.initializeSchemas();
  }

  initializeSchemas() {
    return {
      // Order schemas
      createOrder: Joi.object({
        items: Joi.array().items(
          Joi.object({
            productId: Joi.string().uuid().required()
              .messages({
                'string.guid': 'Product ID must be a valid UUID',
                'any.required': 'Product ID is required'
              }),
            productName: Joi.string().min(1).max(255).required()
              .messages({
                'string.min': 'Product name must not be empty',
                'any.required': 'Product name is required'
              }),
            quantity: Joi.number().integer().min(1).max(100).required()
              .messages({
                'number.min': 'Quantity must be at least 1',
                'number.max': 'Quantity cannot exceed 100',
                'any.required': 'Quantity is required'
              }),
            unitPrice: Joi.number().precision(2).min(0).max(10000).required()
              .messages({
                'number.min': 'Unit price cannot be negative',
                'number.max': 'Unit price is too high',
                'any.required': 'Unit price is required'
              }),
            specialInstructions: Joi.string().max(500).optional()
              .messages({
                'string.max': 'Special instructions cannot exceed 500 characters'
              })
          })
        ).min(1).max(50)
          .messages({
            'array.min': 'Order must contain at least 1 item',
            'array.max': 'Order cannot contain more than 50 items'
          }),
        deliveryAddress: Joi.string().min(10).max(1000).required()
          .messages({
            'string.min': 'Delivery address must be at least 10 characters',
            'string.max': 'Delivery address cannot exceed 1000 characters',
            'any.required': 'Delivery address is required'
          }),
        customerNotes: Joi.string().max(1000).optional()
          .messages({
            'string.max': 'Customer notes cannot exceed 1000 characters'
          }),
        paymentMethod: Joi.string().valid('credit_card', 'debit_card', 'momo', 'paypal', 'cash').optional()
      }),

      updateOrderStatus: Joi.object({
        status: Joi.string().valid(
          'pending', 'confirmed', 'preparing', 'ready', 
          'out_for_delivery', 'delivered', 'cancelled'
        ).required()
          .messages({
            'any.only': 'Status must be one of: pending, confirmed, preparing, ready, out_for_delivery, delivered, cancelled',
            'any.required': 'Status is required'
          }),
        notes: Joi.string().max(500).optional()
          .messages({
            'string.max': 'Notes cannot exceed 500 characters'
          })
      }),

      cancelOrder: Joi.object({
        reason: Joi.string().max(1000).optional()
          .messages({
            'string.max': 'Reason cannot exceed 1000 characters'
          })
      }),

      // Cart schemas
      addToCart: Joi.object({
        productId: Joi.string().uuid().required()
          .messages({
            'string.guid': 'Product ID must be a valid UUID',
            'any.required': 'Product ID is required'
          }),
        productName: Joi.string().min(1).max(255).required()
          .messages({
            'string.min': 'Product name must not be empty',
            'any.required': 'Product name is required'
          }),
        quantity: Joi.number().integer().min(1).max(50).required()
          .messages({
            'number.min': 'Quantity must be at least 1',
            'number.max': 'Quantity cannot exceed 50',
            'any.required': 'Quantity is required'
          }),
        unitPrice: Joi.number().precision(2).min(0).max(10000).required()
          .messages({
            'number.min': 'Unit price cannot be negative',
            'number.max': 'Unit price is too high',
            'any.required': 'Unit price is required'
          }),
        specialInstructions: Joi.string().max(500).optional()
          .messages({
            'string.max': 'Special instructions cannot exceed 500 characters'
          })
      }),

      updateCartItem: Joi.object({
        quantity: Joi.number().integer().min(0).max(50).required()
          .messages({
            'number.min': 'Quantity cannot be negative',
            'number.max': 'Quantity cannot exceed 50',
            'any.required': 'Quantity is required'
          }),
        specialInstructions: Joi.string().max(500).optional()
          .messages({
            'string.max': 'Special instructions cannot exceed 500 characters'
          })
      }),

      // Query parameters schemas
      orderQuery: Joi.object({
        page: Joi.number().integer().min(1).default(1),
        limit: Joi.number().integer().min(1).max(100).default(10),
        status: Joi.string().valid(
          'pending', 'confirmed', 'preparing', 'ready', 
          'out_for_delivery', 'delivered', 'cancelled'
        ),
        sortBy: Joi.string().valid('createdAt', 'updatedAt', 'totalAmount').default('createdAt'),
        sortOrder: Joi.string().valid('asc', 'desc').default('desc')
      }),

      // ID validation schema
      idParam: Joi.object({
        id: Joi.string().uuid().required()
          .messages({
            'string.guid': 'ID must be a valid UUID',
            'any.required': 'ID parameter is required'
          })
      })
    };
  }

  validate(schemaName) {
    return (req, res, next) => {
      try {
        const schema = this.schemas[schemaName];
        
        if (!schema) {
          return res.status(500).json({
            success: false,
            message: `Validation schema '${schemaName}' not found`,
            code: 'VALIDATION_SCHEMA_NOT_FOUND'
          });
        }

        // Validate based on request type
        let dataToValidate = {};
        let validationResult;

        if (['GET', 'DELETE'].includes(req.method)) {
          // For GET and DELETE, validate query and params
          dataToValidate = { ...req.query, ...req.params };
          validationResult = schema.validate(dataToValidate, { 
            abortEarly: false,
            stripUnknown: true
          });
        } else {
          // For POST, PUT, PATCH, validate body
          validationResult = schema.validate(req.body, { 
            abortEarly: false,
            stripUnknown: true
          });
        }

        if (validationResult.error) {
          const errorDetails = validationResult.error.details.map(detail => ({
            field: detail.path.join('.'),
            message: detail.message,
            type: detail.type
          }));

          return res.status(400).json({
            success: false,
            message: 'Validation failed',
            code: 'VALIDATION_FAILED',
            errors: errorDetails
          });
        }

        // Replace validated data
        if (['GET', 'DELETE'].includes(req.method)) {
          req.query = { ...req.query, ...validationResult.value };
          req.params = { ...req.params, ...validationResult.value };
        } else {
          req.body = validationResult.value;
        }

        next();
      } catch (error) {
        console.error('Validation middleware error:', error);
        
        return res.status(500).json({
          success: false,
          message: 'Internal validation error',
          code: 'INTERNAL_VALIDATION_ERROR',
          details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
      }
    };
  }

  // Convenience methods for common validations
  validateCreateOrder() {
    return this.validate('createOrder');
  }

  validateUpdateOrderStatus() {
    return this.validate('updateOrderStatus');
  }

  validateCancelOrder() {
    return this.validate('cancelOrder');
  }

  validateAddToCart() {
    return this.validate('addToCart');
  }

  validateUpdateCartItem() {
    return this.validate('updateCartItem');
  }

  validateOrderQuery() {
    return this.validate('orderQuery');
  }

  validateIdParam() {
    return this.validate('idParam');
  }

  // Custom validation for specific fields
  validateObjectId(paramName) {
    return (req, res, next) => {
      const id = req.params[paramName];
      
      if (!id) {
        return res.status(400).json({
          success: false,
          message: `${paramName} parameter is required`,
          code: 'MISSING_PARAMETER'
        });
      }

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      
      if (!uuidRegex.test(id)) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${paramName} format`,
          code: 'INVALID_ID_FORMAT'
        });
      }

      next();
    };
  }
}

module.exports = ValidationMiddleware;