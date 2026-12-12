const Cart = require('../models/Cart');
const Product = require('../models/Product');

const DISCOUNT_THRESHOLD = 10000;
const DISCOUNT_RATE = 0.1;

async function getCart(req, res, next) {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate({
      path: 'items.product',
      populate: [
        { path: 'category', select: 'name' },
        { path: 'vendor', select: 'companyName warehouseCity' }
      ]
    });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    let subtotal = 0;
    const validItems = [];
    for (let i = 0; i < cart.items.length; i++) {
      const item = cart.items[i];
      if (item.product) {
        subtotal += item.product.price * item.quantity;
        validItems.push(item);
      }
    }

    const discountAmount = subtotal >= DISCOUNT_THRESHOLD ? Math.round(subtotal * DISCOUNT_RATE) : 0;
    const totalAmount = subtotal - discountAmount;

    res.status(200).json({ items: validItems, subtotal, discountAmount, totalAmount });
  } catch (error) {
    next(error);
  }
}

async function addToCart(req, res, next) {
  try {
    const { productId, quantity } = req.body;
    const qty = Math.max(1, Number(quantity) || 1);

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    if (product.stock < qty) {
      return res.status(400).json({ message: 'Requested quantity exceeds available stock' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    let found = false;
    for (let i = 0; i < cart.items.length; i++) {
      if (String(cart.items[i].product) === String(productId)) {
        const nextQty = cart.items[i].quantity + qty;
        if (nextQty > product.stock) {
          return res.status(400).json({ message: 'Total cart quantity exceeds available stock' });
        }
        cart.items[i].quantity = nextQty;
        found = true;
        break;
      }
    }

    if (!found) {
      cart.items.push({ product: productId, quantity: qty });
    }

    await cart.save();
    return getCart(req, res, next);
  } catch (error) {
    next(error);
  }
}

async function updateCartItem(req, res, next) {
  try {
    const { productId } = req.params;
    const qty = Number(req.body.quantity);

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    if (qty <= 0) {
      cart.items = cart.items.filter((item) => String(item.product) !== String(productId));
    } else {
      const product = await Product.findById(productId);
      if (!product || qty > product.stock) {
        return res.status(400).json({ message: 'Insufficient product stock' });
      }
      for (let i = 0; i < cart.items.length; i++) {
        if (String(cart.items[i].product) === String(productId)) {
          cart.items[i].quantity = qty;
          break;
        }
      }
    }

    await cart.save();
    return getCart(req, res, next);
  } catch (error) {
    next(error);
  }
}

async function clearCart(req, res, next) {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } }, { upsert: true });
    res.status(200).json({ items: [], subtotal: 0, discountAmount: 0, totalAmount: 0 });
  } catch (error) {
    next(error);
  }
}

module.exports = { getCart, addToCart, updateCartItem, clearCart };