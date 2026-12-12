const express = require('express');
const { getAdminDashboard, triggerInventoryReport } = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', protect, authorize('admin'), getAdminDashboard);
router.post('/reports/inventory', protect, authorize('admin'), triggerInventoryReport);

module.exports = router;