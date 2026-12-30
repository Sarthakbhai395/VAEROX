const express = require('express');
const {
  getSellerContactMessages,
  sendContactResponse,
  getSellerContactResponses,
  deleteContactMessage
} = require('../controllers/sellerContactController');

const router = express.Router();

const { protect, authorize } = require('../middleware/auth');

router.route('/')
  .get(protect, authorize('seller'), getSellerContactMessages);

router.route('/:id/response')
  .post(protect, authorize('seller'), sendContactResponse);

router.route('/responses')
  .get(protect, authorize('seller'), getSellerContactResponses);

router.route('/:id')
  .delete(protect, authorize('seller'), deleteContactMessage);

module.exports = router;
