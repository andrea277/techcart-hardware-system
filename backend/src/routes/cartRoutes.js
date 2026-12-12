const express = require('express');
const { getCart, addToCart, updateCartItem, clearCart } = require('../controllers/cartController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('customer', 'admin'));
router.get('/', getCart);
router.post('/items', addToCart);
router.put('/items/:productId', updateCartItem);
router.delete('/', clearCart);

module.exports = router;