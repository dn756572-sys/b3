const express = require('express');
const router = express.Router();

module.exports = (cartController, authMiddleware, validationMiddleware) => {
  // Apply auth middleware to all routes
  router.use(authMiddleware.authenticate);

  // Cart routes
  router.get('/', 
    cartController.getCart.bind(cartController)
  );

  router.post('/items', 
    validationMiddleware.validateAddToCart,
    cartController.addToCart.bind(cartController)
  );

  router.put('/items/:productId', 
    validationMiddleware.validateUpdateCartItem,
    cartController.updateCartItem.bind(cartController)
  );

  router.delete('/items/:productId', 
    cartController.removeFromCart.bind(cartController)
  );

  router.delete('/', 
    cartController.clearCart.bind(cartController)
  );

  return router;
};