const express = require('express');
const {
  checkout,
  getMyOrders,
  getFulfillmentQueue,
  updateShipmentStatus
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/checkout', protect, authorize('customer', 'admin'), checkout);
router.get('/mine', protect, authorize('customer', 'admin'), getMyOrders);
router.get('/fulfillment', protect, authorize('vendor', 'admin'), getFulfillmentQueue);
router.patch('/shipments/:shipmentId', protect, authorize('vendor', 'admin'), updateShipmentStatus);

module.exports = router;