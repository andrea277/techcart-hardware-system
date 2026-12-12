const express = require('express');
const { getCategories, createCategory, getVendors } = require('../controllers/metaController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/categories', getCategories);
router.post('/categories', protect, authorize('admin'), createCategory);
router.get('/vendors', getVendors);

module.exports = router;