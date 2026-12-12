const express = require('express');
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/', protect, authorize('admin', 'vendor'), upload.single('image'), createProduct);
router.put('/:id', protect, authorize('admin', 'vendor'), upload.single('image'), updateProduct);
router.delete('/:id', protect, authorize('admin', 'vendor'), deleteProduct);

module.exports = router;