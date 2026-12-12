const Review = require('../models/Review');
const Product = require('../models/Product');

async function getProductReviews(req, res, next) {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate('user', 'name')
      .sort({ createdAt: -1 });
    res.status(200).json({ reviews });
  } catch (error) {
    next(error);
  }
}

async function createReview(req, res, next) {
  try {
    const { rating, comment } = req.body;
    const productId = req.params.productId;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const review = await Review.findOneAndUpdate(
      { product: productId, user: req.user._id },
      { rating: Number(rating), comment },
      { new: true, upsert: true, runValidators: true }
    );

    const allReviews = await Review.find({ product: productId });
    let sum = 0;
    for (let i = 0; i < allReviews.length; i++) {
      sum += allReviews[i].rating;
    }
    product.ratingCount = allReviews.length;
    product.ratingAverage = Number((sum / allReviews.length).toFixed(1));
    await product.save();

    res.status(201).json({ review });
  } catch (error) {
    next(error);
  }
}

module.exports = { getProductReviews, createReview };