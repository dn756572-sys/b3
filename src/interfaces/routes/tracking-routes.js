const express = require('express');
const router = express.Router();

module.exports = (trackingController, authMiddleware) => {
  // Public tracking route (no auth required)
  router.get('/', 
    trackingController.trackOrder.bind(trackingController)
  );

  // Authenticated tracking routes
  router.get('/:orderId/timeline',
    authMiddleware.authenticate,
    trackingController.getOrderTimeline.bind(trackingController)
  );

  router.get('/:orderId/eta',
    authMiddleware.authenticate,
    trackingController.getDeliveryETA.bind(trackingController)
  );

  return router;
};