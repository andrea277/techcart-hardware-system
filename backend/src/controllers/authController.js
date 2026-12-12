const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Vendor = require('../models/Vendor');

function generateTokens(user) {
  const accessSecret = process.env.JWT_ACCESS_SECRET || 'dev_access_secret_key';
  const refreshSecret = process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_key';

  const accessToken = jwt.sign(
    { id: user._id, role: user.role, jti: crypto.randomUUID() },
    accessSecret,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m' }
  );

  const refreshToken = jwt.sign(
    { id: user._id, role: user.role, jti: crypto.randomUUID() },
    refreshSecret,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );

  return { accessToken, refreshToken };
}

function setAuthCookies(res, accessToken, refreshToken) {
  const isProd = process.env.NODE_ENV === 'production';
  const cookieOpts = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax'
  };
  res.cookie('accessToken', accessToken, { ...cookieOpts, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...cookieOpts, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

async function register(req, res, next) {
  try {
    const { name, email, password, role, companyName, warehouseCity } = req.body;

    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ message: 'Valid name, email, and 6+ char password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const allowedRole = role === 'vendor' ? 'vendor' : 'customer';
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: allowedRole
    });

    if (allowedRole === 'vendor') {
      await Vendor.create({
        owner: user._id,
        companyName: companyName || `${name} Hardware Supply`,
        warehouseCity: warehouseCity || 'Cairo',
        contactEmail: user.email
      });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    await User.findByIdAndUpdate(user._id, { $push: { refreshTokens: refreshToken } });
    setAuthCookies(res, accessToken, refreshToken);

    res.status(201).json({
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      accessToken,
      refreshToken
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password +refreshTokens');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshTokens.push(refreshToken);
    if (user.refreshTokens.length > 5) {
      user.refreshTokens = user.refreshTokens.slice(-5);
    }
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);

    res.status(200).json({
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      accessToken,
      refreshToken
    });
  } catch (error) {
    next(error);
  }
}

async function refresh(req, res, next) {
  try {
    const token = (req.cookies && req.cookies.refreshToken) || req.body.refreshToken;
    if (!token) {
      return res.status(401).json({ message: 'Refresh token required' });
    }

    const refreshSecret = process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_key';
    const decoded = jwt.verify(token, refreshSecret);
    const user = await User.findById(decoded.id).select('+refreshTokens');

    if (!user || !user.refreshTokens.includes(token)) {
      return res.status(403).json({ message: 'Refresh token revoked or invalid' });
    }

    user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshTokens.push(refreshToken);
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);
    res.status(200).json({ accessToken, refreshToken });
  } catch (error) {
    return res.status(403).json({ message: 'Invalid or expired refresh token' });
  }
}

async function logout(req, res, next) {
  try {
    const token = (req.cookies && req.cookies.refreshToken) || req.body.refreshToken;
    if (token) {
      await User.updateOne({ refreshTokens: token }, { $pull: { refreshTokens: token } });
    }
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res) {
  let vendorProfile = null;
  if (req.user.role === 'vendor') {
    vendorProfile = await Vendor.findOne({ owner: req.user._id });
  }
  res.status(200).json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      vendor: vendorProfile
    }
  });
}

module.exports = { register, login, refresh, logout, getMe };