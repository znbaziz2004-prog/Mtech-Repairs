const asyncHandler = require('../middleware/asyncHandler');
const { pool } = require('../config/db');

const BOOKING_SELECT = `
  id,
  customer_name AS customerName,
  email,
  phone,
  device_category AS deviceCategory,
  device_model AS deviceModel,
  device_type AS deviceType,
  brand,
  repair_type AS repairType,
  estimated_price AS estimatedPrice,
  issue,
  preferred_date AS preferredDate,
  status,
  notes,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

// @desc    Create a new repair booking
// @route   POST /api/bookings
// @access  Public
const createBooking = asyncHandler(async (req, res) => {
  const {
    customerName,
    email,
    phone,
    deviceCategory,
    deviceModel,
    deviceType,
    brand,
    repairType,
    estimatedPrice,
    issue,
    preferredDate,
    notes,
  } = req.body;

  const resolvedCategory =
    deviceCategory ||
    [deviceType, brand].filter(Boolean).join(' — ') ||
    'Device';

  if (
    !customerName ||
    !phone ||
    !deviceModel ||
    !issue
  ) {
    res.status(400);
    throw new Error('Please fill in all required fields');
  }

  const [result] = await pool.query(
    `
    INSERT INTO bookings
    (
      customer_name,
      email,
      phone,
      device_category,
      device_model,
      device_type,
      brand,
      repair_type,
      estimated_price,
      issue,
      preferred_date,
      notes
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      customerName.trim(),
      email ? email.toLowerCase().trim() : '',
      phone.trim(),
      resolvedCategory,
      deviceModel.trim(),
      deviceType || '',
      brand || '',
      repairType || '',
      estimatedPrice !== undefined && estimatedPrice !== '' && estimatedPrice !== null
        ? Number(estimatedPrice)
        : null,
      issue,
      preferredDate || null,
      notes || '',
    ]
  );

  const [rows] = await pool.query(
    `SELECT ${BOOKING_SELECT} FROM bookings WHERE id = ?`,
    [result.insertId]
  );

  res.status(201).json({
    success: true,
    data: rows[0],
  });
});

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Private (admin)
const getBookings = asyncHandler(async (req, res) => {
  const [bookings] = await pool.query(
    `SELECT ${BOOKING_SELECT} FROM bookings ORDER BY created_at DESC`
  );

  res.json({
    success: true,
    count: bookings.length,
    data: bookings,
  });
});

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private (admin)
const getBookingById = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT ${BOOKING_SELECT} FROM bookings WHERE id = ?`,
    [req.params.id]
  );

  if (!rows.length) {
    res.status(404);
    throw new Error('Booking not found');
  }

  res.json({
    success: true,
    data: rows[0],
  });
});

// @desc    Update booking
// @route   PATCH /api/bookings/:id
// @access  Private (admin)
const updateBooking = asyncHandler(async (req, res) => {
  const allowedFields = {
    customerName: 'customer_name',
    email: 'email',
    phone: 'phone',
    deviceCategory: 'device_category',
    deviceModel: 'device_model',
    deviceType: 'device_type',
    brand: 'brand',
    repairType: 'repair_type',
    estimatedPrice: 'estimated_price',
    issue: 'issue',
    preferredDate: 'preferred_date',
    status: 'status',
    notes: 'notes',
  };

  const updates = [];
  const values = [];

  for (const [field, column] of Object.entries(allowedFields)) {
    if (req.body[field] !== undefined) {
      updates.push(`${column} = ?`);
      if (field === 'preferredDate' && !req.body[field]) {
        values.push(null);
      } else if (field === 'estimatedPrice') {
        values.push(
          req.body[field] === '' || req.body[field] === null
            ? null
            : Number(req.body[field])
        );
      } else {
        values.push(req.body[field]);
      }
    }
  }

  if (!updates.length) {
    res.status(400);
    throw new Error('No valid fields provided for update');
  }

  values.push(req.params.id);

  const [result] = await pool.query(
    `UPDATE bookings SET ${updates.join(', ')} WHERE id = ?`,
    values
  );

  if (!result.affectedRows) {
    res.status(404);
    throw new Error('Booking not found');
  }

  const [rows] = await pool.query(
    `SELECT ${BOOKING_SELECT} FROM bookings WHERE id = ?`,
    [req.params.id]
  );

  res.json({
    success: true,
    data: rows[0],
  });
});

module.exports = {
  createBooking,
  getBookings,
  getBookingById,
  updateBooking,
};
