const Product = require('../models/Product');
const User = require('../models/User');
const Activity = require('../models/Activity');
const { uploadToImageKit } = require('../utils/imagekit');

exports.getProducts = async (req, res, next) => {
  try {
    const products = await Product.find().populate('seller', 'name').lean();

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (err) {
    next(err);
  }
};

exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('seller', 'name').lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }

    res.status(200).json({
      success: true,
      data: product
    });
  } catch (err) {
    next(err);
  }
};

const ALLOWED_PRODUCT_FIELDS = [
  'name',
  'description',
  'price',
  'discount',
  'category',
  'tier',
  'gender',
  'role',
  'image',
  'images'
];

const pickProductFields = (body) => {
  const payload = {};
  for (const field of ALLOWED_PRODUCT_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
};

exports.createProduct = async (req, res, next) => {
  try {
    const productData = pickProductFields(req.body);
    productData.seller = req.user.id;

    if (productData.images && Array.isArray(productData.images)) {
      productData.image = productData.images.length > 0 ? productData.images[0] : '/uploads/no-photo.jpg';
    } else if (productData.image) {
      productData.images = [productData.image];
    }

    const product = await Product.create(productData);

    await Activity.create({
      admin: req.user.id,
      action: 'CREATE_PRODUCT',
      target: product._id,
      targetType: 'PRODUCT'
    });

    console.log('Product created:', product);

    res.status(201).json({
      success: true,
      data: product
    });
  } catch (err) {
    next(err);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }

    if (product.seller.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this product'
      });
    }

    const updateData = pickProductFields(req.body);

    if (updateData.images && Array.isArray(updateData.images)) {
      updateData.image = updateData.images.length > 0 ? updateData.images[0] : '/uploads/no-photo.jpg';
    } else if (updateData.image) {
      updateData.images = [updateData.image];
    }

    product = await Product.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true
    });

    await Activity.create({
      admin: req.user.id,
      action: 'UPDATE_PRODUCT',
      target: product._id,
      targetType: 'PRODUCT'
    });

    res.status(200).json({
      success: true,
      data: product
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }

    if (product.seller.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this product'
      });
    }

    await product.deleteOne();

    await Activity.create({
      admin: req.user.id,
      action: 'DELETE_PRODUCT',
      target: product._id,
      targetType: 'PRODUCT'
    });

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (err) {
    next(err);
  }
};

exports.productPhotoUpload = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }

    if (product.seller.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this product'
      });
    }

    let images = [];
    if (req.body.images) {
      try {
        images = JSON.parse(req.body.images);
      } catch (e) {
        images = [];
      }
    }

    const uploadedFiles = req.files || (req.file ? [req.file] : []);

    if (uploadedFiles.length > 0) {

      const uploadPromises = uploadedFiles.map((file) =>
        uploadToImageKit(
          file.buffer,
          file.originalname,
          `/products/${req.params.id}`
        )
      );

      const uploadResults = await Promise.all(uploadPromises);

      let fileIndex = 0;
      images = images.map((img) => {
        if (img === 'file' && fileIndex < uploadResults.length) {
          return uploadResults[fileIndex++].url;
        }
        return img;
      });

      while (fileIndex < uploadResults.length) {
        images.push(uploadResults[fileIndex++].url);
      }
    }

    images = images.filter((img) => img && img !== 'file');

    if (images.length === 0 && uploadedFiles.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please upload at least one image file'
      });
    }

    const image = images.length > 0 ? images[0] : '/uploads/no-photo.jpg';

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      { images, image },
      { new: true }
    );

    await Activity.create({
      admin: req.user.id,
      action: 'UPDATE_PRODUCT',
      target: product._id,
      targetType: 'PRODUCT'
    });

    res.status(200).json({
      success: true,
      data: updatedProduct
    });
  } catch (err) {
    console.error('ImageKit upload error:', err);
    next(err);
  }
};
