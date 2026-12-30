const User = require('../models/User');
const Activity = require('../models/Activity');

exports.getUsers = async (req, res, next) => {
  try {
    const users = await User.find();

    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

exports.getSellers = async (req, res, next) => {
  try {
    const sellers = await User.find({ role: 'seller' });

    res.status(200).json({
      success: true,
      count: sellers.length,
      data: sellers
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

exports.getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const allowedPayload = {};
    for (const field of ['name', 'email', 'password', 'role', 'phone', 'address', 'isBlocked']) {
      if (req.body[field] !== undefined) {
        allowedPayload[field] = req.body[field];
      }
    }

    const user = await User.create(allowedPayload);

    res.status(201).json({
      success: true,
      data: user
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'An account with this email already exists'
      });
    }
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        error: messages
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Server Error'
      });
    }
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const allowedUpdate = {};
    for (const field of ['name', 'email', 'role', 'phone', 'address', 'isBlocked']) {
      if (req.body[field] !== undefined) {
        allowedUpdate[field] = req.body[field];
      }
    }

    const user = await User.findByIdAndUpdate(req.params.id, allowedUpdate, {
      new: true,
      runValidators: true
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'An account with this email already exists'
      });
    }
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        error: messages
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Server Error'
      });
    }
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    await user.deleteOne();

    await Activity.create({
      admin: req.user.id,
      action: 'DELETE_USER',
      target: user._id,
      targetType: 'USER'
    });

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

exports.updateProfile = async (req, res, next) => {
  try {

    const fieldsToUpdate = {};
    for (const field of ['name', 'email', 'phone', 'address']) {
      if (req.body[field] !== undefined) {
        fieldsToUpdate[field] = req.body[field];
      }
    }

    const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
      new: true,
      runValidators: true
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'An account with this email already exists'
      });
    }
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        error: messages
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Server Error'
      });
    }
  }
};

exports.blockUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: true },
      {
        new: true,
        runValidators: true
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    await Activity.create({
      admin: req.user.id,
      action: user.role === 'seller' ? 'BLOCK_SELLER' : 'BLOCK_USER',
      target: user._id,
      targetType: user.role === 'seller' ? 'SELLER' : 'USER'
    });

    res.status(200).json({
      success: true,
      data: user,
      message: 'User has been blocked successfully'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

exports.unblockUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: false },
      {
        new: true,
        runValidators: true
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    await Activity.create({
      admin: req.user.id,
      action: user.role === 'seller' ? 'UNBLOCK_SELLER' : 'UNBLOCK_USER',
      target: user._id,
      targetType: user.role === 'seller' ? 'SELLER' : 'USER'
    });

    res.status(200).json({
      success: true,
      data: user,
      message: 'User has been unblocked successfully'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};
