const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Group = require('../models/Group');
const { isValidUpiId } = require('../utils/upi');

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const signup = async (req, res, next) => {
  try {
    const { name, email, password, upiId } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();
    const cleanUpi = String(upiId || '').trim();

    if (!isValidUpiId(cleanUpi)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid UPI ID (e.g., name@okaxis) or leave it blank.',
      });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please log in instead.',
      });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      upiId: cleanUpi,
    });

    // Automatically link any existing group invitations matching this email
    await Group.updateMany(
      { 'members.email': normalizedEmail, 'members.userId': null },
      {
        $set: {
          'members.$[elem].userId': user._id,
        },
      },
      {
        arrayFilters: [{ 'elem.email': normalizedEmail, 'elem.userId': null }],
      }
    );

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
};

const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
  });
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, upiId } = req.body;
    const cleanUpi = upiId !== undefined ? String(upiId).trim() : req.user.upiId;

    if (!isValidUpiId(cleanUpi)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid UPI ID (e.g., yourname@okicici) or leave it blank.',
      });
    }

    if (name !== undefined) {
      req.user.name = String(name).trim();
    }
    req.user.upiId = cleanUpi;
    await req.user.save();

    // Sync updated display name and UPI ID inside member subdocuments
    await Group.updateMany(
      { 'members.userId': req.user._id },
      {
        $set: {
          'members.$[elem].name': req.user.name,
          'members.$[elem].upiId': req.user.upiId,
        },
      },
      {
        arrayFilters: [{ 'elem.userId': req.user._id }],
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: req.user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  signup,
  login,
  getMe,
  updateProfile,
};
