const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getMessages,
  updateMessage,
  deleteMessage,
} = require('../controllers/contactController');

router.route('/').post(sendMessage).get(getMessages);
router.route('/:id').patch(updateMessage).delete(deleteMessage);

module.exports = router;
