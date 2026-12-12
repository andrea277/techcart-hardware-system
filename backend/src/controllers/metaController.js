const Category = require('../models/Category');
const Vendor = require('../models/Vendor');

async function getCategories(req, res, next) {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.status(200).json({ categories });
  } catch (error) {
    next(error);
  }
}

async function createCategory(req, res, next) {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const category = await Category.create({ name, slug, description });
    res.status(201).json({ category });
  } catch (error) {
    next(error);
  }
}

async function getVendors(req, res, next) {
  try {
    const vendors = await Vendor.find().populate('owner', 'name email').sort({ companyName: 1 });
    res.status(200).json({ vendors });
  } catch (error) {
    next(error);
  }
}

module.exports = { getCategories, createCategory, getVendors };