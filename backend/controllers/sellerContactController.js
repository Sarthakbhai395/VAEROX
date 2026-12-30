const Contact = require('../models/Contact');

exports.getSellerContactMessages = async (req, res, next) => {
  try {

    const contacts = await Contact.find({
      isSellerResponse: { $ne: true }
    })
      .populate('user', 'name email')
      .populate('response')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: contacts.length,
      data: contacts
    });
  } catch (err) {
    console.error('Error fetching seller contact messages:', err);
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

exports.sendContactResponse = async (req, res, next) => {
  try {
    const { responseMessage } = req.body;
    const contactId = req.params.id;

    const contact = await Contact.findById(contactId).populate('user', 'name email');

    if (!contact) {
      return res.status(404).json({
        success: false,
        error: 'Contact message not found'
      });
    }

    const response = new Contact({
      name: `${req.user.name} (Seller Response)`,
      email: req.user.email,
      subject: `Re: ${contact.subject}`,
      message: responseMessage,
      isSellerResponse: true,

      user: contact.user ? contact.user._id : null
    });

    const savedResponse = await response.save();

    contact.response = savedResponse._id;
    await contact.save();

    const populatedResponse = await Contact.findById(savedResponse._id).populate('user', 'name email');

    res.status(201).json({
      success: true,
      data: populatedResponse
    });
  } catch (err) {
    console.error('Error sending contact response:', err);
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

exports.getSellerContactResponses = async (req, res, next) => {
  try {

    const responses = await Contact.find({
      isSellerResponse: true
    })
    .populate('user', 'name email')
    .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: responses.length,
      data: responses
    });
  } catch (err) {
    console.error('Error fetching seller responses:', err);
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

exports.deleteContactMessage = async (req, res, next) => {
  try {
    const contactId = req.params.id;

    const contact = await Contact.findById(contactId);

    if (!contact) {
      return res.status(404).json({
        success: false,
        error: 'Contact message not found'
      });
    }

    if (contact.name.includes('Seller Response')) {

      const originalMessage = await Contact.findOne({ response: contactId });
      if (originalMessage) {
        originalMessage.response = undefined;
        await originalMessage.save();
      }
    } else {

      if (contact.response) {
        await Contact.findByIdAndDelete(contact.response);
      }
    }

    await Contact.findByIdAndDelete(contactId);

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (err) {
    console.error('Error deleting contact message:', err);
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};
