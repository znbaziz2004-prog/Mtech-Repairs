const asyncHandler = require('../middleware/asyncHandler');
const { pool } = require('../config/db');

// @desc    Submit contact form
// @route   POST /api/contact
// @access  Public
const sendMessage = asyncHandler(async (req, res) => {
  const { name, email, phone, subject, message } = req.body;

  if (!name || !email || !message) {
    res.status(400);
    throw new Error('Name, email, and message are required');
  }

  const [result] = await pool.query(
    `
    INSERT INTO contact_messages (name, email, phone, subject, message)
    VALUES (?, ?, ?, ?, ?)
    `,
    [
      name.trim(),
      email.toLowerCase().trim(),
      phone || '',
      subject || 'General Enquiry',
      message.trim(),
    ]
  );

  const [rows] = await pool.query(
    `
    SELECT
      id, name, email, phone, subject, message,
      is_read AS \`read\`,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM contact_messages
    WHERE id = ?
    `,
    [result.insertId]
  );

  res.status(201).json({
    success: true,
    data: rows[0],
  });
});

// @desc    Get all contact messages
// @route   GET /api/contact
// @access  Private (admin)
const getMessages = asyncHandler(async (req, res) => {
  const [messages] = await pool.query(
    `
    SELECT
      id, name, email, phone, subject, message,
      is_read AS \`read\`,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM contact_messages
    ORDER BY created_at DESC
    `
  );

  res.json({
    success: true,
    count: messages.length,
    data: messages,
  });
});

// @desc    Mark message read/unread
// @route   PATCH /api/contact/:id
// @access  Private (admin)
const updateMessage = asyncHandler(async (req, res) => {
  const { read } = req.body;
  const [result] = await pool.query(
    `UPDATE contact_messages SET is_read = ? WHERE id = ?`,
    [read ? 1 : 0, req.params.id]
  );

  if (!result.affectedRows) {
    res.status(404);
    throw new Error('Message not found');
  }

  const [rows] = await pool.query(
    `
    SELECT
      id, name, email, phone, subject, message,
      is_read AS \`read\`,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM contact_messages
    WHERE id = ?
    `,
    [req.params.id]
  );

  res.json({
    success: true,
    data: rows[0],
  });
});

// @desc    Delete contact message
// @route   DELETE /api/contact/:id
// @access  Private (admin)
const deleteMessage = asyncHandler(async (req, res) => {
  const [result] = await pool.query(
    'DELETE FROM contact_messages WHERE id = ?',
    [req.params.id]
  );

  if (!result.affectedRows) {
    res.status(404);
    throw new Error('Message not found');
  }

  res.json({
    success: true,
    message: 'Message deleted successfully.',
  });
});

module.exports = {
  sendMessage,
  getMessages,
  updateMessage,
  deleteMessage,
};
