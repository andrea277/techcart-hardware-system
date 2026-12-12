const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Shipment = require('../models/Shipment');
const Job = require('../models/Job');
const { enqueueJob } = require('../services/jobQueue');

async function getAdminDashboard(req, res, next) {
  try {
    const [totalUsers, totalProducts, totalOrders, lowStockProducts, recentJobs] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Product.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] } })
        .select('name sku stock lowStockThreshold')
        .limit(10),
      Job.find().sort({ createdAt: -1 }).limit(15)
    ]);

    const revenueAgg = await Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } }
    ]);
    const totalRevenue = revenueAgg.length > 0 ? revenueAgg[0].totalRevenue : 0;

    const ordersByStatus = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { status: '$_id', count: 1, _id: 0 } }
    ]);

    const revenueByCategory = await Order.aggregate([
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'productDoc'
        }
      },
      { $unwind: '$productDoc' },
      {
        $lookup: {
          from: 'categories',
          localField: 'productDoc.category',
          foreignField: '_id',
          as: 'categoryDoc'
        }
      },
      { $unwind: '$categoryDoc' },
      {
        $group: {
          _id: '$categoryDoc.name',
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          unitsSold: { $sum: '$items.quantity' }
        }
      },
      { $project: { category: '$_id', revenue: 1, unitsSold: 1, _id: 0 } },
      { $sort: { revenue: -1 } }
    ]);

    const shipmentsByStatus = await Shipment.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { status: '$_id', count: 1, _id: 0 } }
    ]);

    res.status(200).json({
      kpis: {
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue
      },
      ordersByStatus,
      revenueByCategory,
      shipmentsByStatus,
      lowStockProducts,
      recentJobs
    });
  } catch (error) {
    next(error);
  }
}

async function triggerInventoryReport(req, res, next) {
  try {
    const job = await enqueueJob('INVENTORY_REPORT', {
      requestedBy: req.user.email
    });
    res.status(202).json({ message: 'Inventory report job queued', job });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAdminDashboard, triggerInventoryReport };