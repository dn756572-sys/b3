const express = require('express');
const router = express.Router();

module.exports = (orderController, authMiddleware, validationMiddleware) => {
  // Apply auth middleware to all routes
  router.use(authMiddleware.authenticate);

  // Order routes
  router.post('/', 
    validationMiddleware.validateOrderCreation,
    orderController.createOrder.bind(orderController)
  );

  router.get('/', 
    orderController.getOrderHistory.bind(orderController)
  );

  router.get('/:orderId', 
    orderController.getOrder.bind(orderController)
  );

  router.patch('/:orderId/status',
    validationMiddleware.validateOrderStatusUpdate,
    orderController.updateOrderStatus.bind(orderController)
  );

  router.post('/:orderId/cancel',
    orderController.cancelOrder.bind(orderController)
  );

  router.post('/:orderId/payment',
    validationMiddleware.validatePayment,
    orderController.processPayment.bind(orderController)
  );

  return router;
};