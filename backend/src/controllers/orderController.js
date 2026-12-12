const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Shipment = require('../models/Shipment');
const Vendor = require('../models/Vendor');
const { createPaymentIntent } = require('../services/paymentService');
const { enqueueJob } = require('../services/jobQueue');
const { emitEvent } = require('../services/socketService');

const DISCOUNT_THRESHOLD = 10000;
const DISCOUNT_RATE = 0.1;

async function checkout(req, res, next) {
  try {
    const { street, city, phone } = req.body;
    if (!street || !city || !phone) {
      return res.status(400).json({ message: 'Shipping street, city, and phone are required' });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Shopping cart is empty' });
    }

    const orderItems = [];
    const vendorIds = new Set();
    let subtotal = 0;

    for (let i = 0; i < cart.items.length; i++) {
      const item = cart.items[i];
      const product = item.product;
      if (!product || product.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${product ? product.name : 'item'}`
        });
      }
      orderItems.push({
        product: product._id,
        vendor: product.vendor,
        name: product.name,
        price: product.price,
        quantity: item.quantity
      });
      vendorIds.add(String(product.vendor));
      subtotal += product.price * item.quantity;
    }

    const discountAmount = subtotal >= DISCOUNT_THRESHOLD ? Math.round(subtotal * DISCOUNT_RATE) : 0;
    const totalAmount = subtotal - discountAmount;

    const orderNumber = `TC-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const payment = await createPaymentIntent(totalAmount, { orderNumber, userId: String(req.user._id) });

    const order = await Order.create({
      orderNumber,
      customer: req.user._id,
      items: orderItems,
      totalAmount,
      shippingAddress: { street, city, phone },
      paymentStatus: 'paid',
      paymentIntentId: payment.id,
      status: 'queued'
    });

    for (let i = 0; i < orderItems.length; i++) {
      const oi = orderItems[i];
      const updated = await Product.findByIdAndUpdate(
        oi.product,
        { $inc: { stock: -oi.quantity } },
        { new: true }
      );
      if (updated && updated.stock <= updated.lowStockThreshold) {
        await enqueueJob('LOW_STOCK_ALERT', {
          productId: updated._id,
          sku: updated.sku,
          name: updated.name,
          stock: updated.stock
        });
      }
    }

    const shipments = [];
    const vendorList = Array.from(vendorIds);
    for (let i = 0; i < vendorList.length; i++) {
      const vId = vendorList[i];
      const vendorDoc = await Vendor.findById(vId);
      const trackingCode = `TRK-${orderNumber}-${i + 1}`;
      const shipment = await Shipment.create({
        order: order._id,
        vendor: vId,
        trackingCode,
        status: 'queued',
        events: [
          {
            status: 'queued',
            location: vendorDoc ? vendorDoc.warehouseCity : 'Central Hub',
            note: 'Order entered vendor fulfillment queue'
          }
        ]
      });
      shipments.push(shipment);
    }

    cart.items = [];
    await cart.save();

    await enqueueJob('ORDER_CONFIRMATION_EMAIL', {
      userId: String(req.user._id),
      email: req.user.email,
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount
    });

    emitEvent('role:vendor', 'order:new', {
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount
    });
    emitEvent('role:admin', 'order:new', {
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount
    });

    res.status(201).json({ order, shipments, payment, subtotal, discountAmount });
  } catch (error) {
    next(error);
  }
}

async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ customer: req.user._id }).sort({ createdAt: -1 });
    const orderIds = orders.map((o) => o._id);
    const shipments = await Shipment.find({ order: { $in: orderIds } }).populate('vendor', 'companyName warehouseCity');

    const enriched = orders.map((order) => {
      const related = shipments.filter((s) => String(s.order) === String(order._id));
      return { ...order.toObject(), shipments: related };
    });

    res.status(200).json({ orders: enriched });
  } catch (error) {
    next(error);
  }
}

async function getFulfillmentQueue(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === 'vendor') {
      const vendorDoc = await Vendor.findOne({ owner: req.user._id });
      if (!vendorDoc) {
        return res.status(404).json({ message: 'Vendor profile not found' });
      }
      filter.vendor = vendorDoc._id;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const shipments = await Shipment.find(filter)
      .populate({
        path: 'order',
        populate: { path: 'customer', select: 'name email' }
      })
      .populate('vendor', 'companyName warehouseCity')
      .sort({ createdAt: -1 });

    res.status(200).json({ shipments });
  } catch (error) {
    next(error);
  }
}

async function updateShipmentStatus(req, res, next) {
  try {
    const { status, location, note } = req.body;
    const allowed = ['queued', 'picking', 'packed', 'dispatched', 'in_transit', 'delivered'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid shipment status' });
    }

    const shipment = await Shipment.findById(req.params.shipmentId).populate('order');
    if (!shipment) {
      return res.status(404).json({ message: 'Shipment not found' });
    }

    if (req.user.role === 'vendor') {
      const vendorDoc = await Vendor.findOne({ owner: req.user._id });
      if (!vendorDoc || String(shipment.vendor) !== String(vendorDoc._id)) {
        return res.status(403).json({ message: 'Not authorized to update this shipment' });
      }
    }

    shipment.status = status;
    shipment.events.push({
      status,
      location: location || 'Logistics Hub',
      note: note || `Shipment status changed to ${status}`
    });
    await shipment.save();

    const orderStatusMap = {
      queued: 'queued',
      picking: 'processing',
      packed: 'packed',
      dispatched: 'shipped',
      in_transit: 'shipped',
      delivered: 'delivered'
    };

    const order = await Order.findById(shipment.order._id);
    if (order) {
      order.status = orderStatusMap[status] || order.status;
      await order.save();

      emitEvent(`user:${order.customer}`, 'shipment:updated', {
        orderNumber: order.orderNumber,
        trackingCode: shipment.trackingCode,
        status: shipment.status
      });
    }

    res.status(200).json({ shipment });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  checkout,
  getMyOrders,
  getFulfillmentQueue,
  updateShipmentStatus
};