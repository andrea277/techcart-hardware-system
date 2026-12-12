const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const { uploadImageBuffer } = require('../config/cloudinary');
const { enqueueJob } = require('../services/jobQueue');

async function getProducts(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 8));
    const filter = {};

    if (req.query.search) {
      const regex = new RegExp(req.query.search, 'i');
      filter.$or = [{ name: regex }, { brand: regex }, { sku: regex }, { description: regex }];
    }
    if (req.query.category) {
      filter.category = req.query.category;
    }
    if (req.query.vendor) {
      filter.vendor = req.query.vendor;
    }
    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) {
        filter.price.$gte = Number(req.query.minPrice);
      }
      if (req.query.maxPrice) {
        filter.price.$lte = Number(req.query.maxPrice);
      }
    }
    if (req.query.inStock === 'true') {
      filter.stock = { $gt: 0 };
    }

    let sortObj = { createdAt: -1 };
    if (req.query.sort === 'price_asc') {
      sortObj = { price: 1 };
    } else if (req.query.sort === 'price_desc') {
      sortObj = { price: -1 };
    } else if (req.query.sort === 'rating') {
      sortObj = { ratingAverage: -1 };
    }

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .populate('vendor', 'companyName warehouseCity')
      .sort(sortObj)
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    });
  } catch (error) {
    next(error);
  }
}

async function getProductById(req, res, next) {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug')
      .populate('vendor', 'companyName warehouseCity contactEmail');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.status(200).json({ product });
  } catch (error) {
    next(error);
  }
}

async function createProduct(req, res, next) {
  try {
    let vendorId = req.body.vendor;
    if (req.user.role === 'vendor') {
      const vendorDoc = await Vendor.findOne({ owner: req.user._id });
      if (!vendorDoc) {
        return res.status(400).json({ message: 'Vendor profile missing' });
      }
      vendorId = vendorDoc._id;
    }

    let imageUrl = req.body.imageUrl;
    if (req.file) {
      imageUrl = await uploadImageBuffer(req.file.buffer, req.file.mimetype);
    }

    const product = await Product.create({
      name: req.body.name,
      sku: req.body.sku,
      description: req.body.description,
      brand: req.body.brand,
      price: Number(req.body.price),
      stock: Number(req.body.stock),
      lowStockThreshold: Number(req.body.lowStockThreshold || 5),
      category: req.body.category,
      vendor: vendorId,
      imageUrl: imageUrl || undefined
    });

    const populated = await Product.findById(product._id)
      .populate('category', 'name slug')
      .populate('vendor', 'companyName warehouseCity');

    res.status(201).json({ product: populated });
  } catch (error) {
    next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (req.user.role === 'vendor') {
      const vendorDoc = await Vendor.findOne({ owner: req.user._id });
      if (!vendorDoc || String(product.vendor) !== String(vendorDoc._id)) {
        return res.status(403).json({ message: 'You can only update your own products' });
      }
    }

    const fields = ['name', 'description', 'brand', 'price', 'stock', 'lowStockThreshold', 'category'];
    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    }

    if (req.file) {
      product.imageUrl = await uploadImageBuffer(req.file.buffer, req.file.mimetype);
    }

    await product.save();

    if (product.stock <= product.lowStockThreshold) {
      await enqueueJob('LOW_STOCK_ALERT', {
        productId: product._id,
        sku: product.sku,
        name: product.name,
        stock: product.stock
      });
    }

    res.status(200).json({ product });
  } catch (error) {
    next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (req.user.role === 'vendor') {
      const vendorDoc = await Vendor.findOne({ owner: req.user._id });
      if (!vendorDoc || String(product.vendor) !== String(vendorDoc._id)) {
        return res.status(403).json({ message: 'You can only delete your own products' });
      }
    }

    await product.deleteOne();
    res.status(200).json({ message: 'Product deleted' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};