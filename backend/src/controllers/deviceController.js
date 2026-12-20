const asyncHandler = require('../middleware/asyncHandler');
const { pool } = require('../config/db');

function parseJson(val, fallback = {}) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function mapDevice(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    brand: row.brand,
    image: row.image || '',
    slug: row.slug,
    repairPrices: parseJson(row.repair_prices, {}),
    isActive: row.is_active !== undefined ? Boolean(row.is_active) : true,
    createdAt: row.createdAt || row.created_at,
    updatedAt: row.updatedAt || row.updated_at,
  };
}

// @desc    Get all devices (optionally filter by category/brand)
// @route   GET /api/devices?category=Mobile Phone&brand=Apple
// @access  Public
const getDevices = asyncHandler(async (req, res) => {
  let query = `
    SELECT
      id,
      name,
      category,
      brand,
      image,
      slug,
      repair_prices,
      is_active,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM devices
  `;

  const conditions = [];
  const params = [];

  if (req.query.category) {
    conditions.push('category = ?');
    params.push(req.query.category);
  }

  if (req.query.brand) {
    conditions.push('brand = ?');
    params.push(req.query.brand);
  }

  if (conditions.length) {
    query += ` WHERE ${conditions.join(' AND ')}`;
  }

  query += ' ORDER BY brand ASC, name ASC';

  const [devices] = await pool.query(query, params);

  res.json({
    success: true,
    count: devices.length,
    data: devices.map(mapDevice),
  });
});

// @desc    Get single device by slug
// @route   GET /api/devices/:slug
// @access  Public
const getDeviceBySlug = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      name,
      category,
      brand,
      image,
      slug,
      repair_prices,
      is_active,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM devices
    WHERE slug = ? OR id = ?
    `,
    [req.params.slug, req.params.slug]
  );

  if (!rows.length) {
    res.status(404);
    throw new Error('Device not found');
  }

  res.json({
    success: true,
    data: mapDevice(rows[0]),
  });
});

// @desc    Create a device model
// @route   POST /api/devices
// @access  Private (admin)
const createDevice = asyncHandler(async (req, res) => {
  const { name, category, brand, image, slug, repairPrices, isActive } = req.body;

  if (!name || !category || !brand) {
    res.status(400);
    throw new Error('Name, category and brand are required.');
  }

  const resolvedSlug =
    (slug || `${brand}-${name}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString(36).slice(-4);

  const [result] = await pool.query(
    `
    INSERT INTO devices (name, category, brand, image, slug, repair_prices, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      name.trim(),
      category,
      brand.trim(),
      image || '',
      resolvedSlug,
      JSON.stringify(repairPrices || {}),
      isActive !== undefined ? (isActive ? 1 : 0) : 1,
    ]
  );

  const [rows] = await pool.query('SELECT * FROM devices WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, data: mapDevice(rows[0]) });
});

// @desc    Update a device model
// @route   PUT /api/devices/:id
// @access  Private (admin)
const updateDevice = asyncHandler(async (req, res) => {
  const { name, category, brand, image, repairPrices, isActive } = req.body;

  const [existing] = await pool.query('SELECT * FROM devices WHERE id = ?', [req.params.id]);
  if (!existing.length) {
    res.status(404);
    throw new Error('Device not found');
  }

  await pool.query(
    `
    UPDATE devices
    SET name = ?, category = ?, brand = ?, image = ?, repair_prices = ?, is_active = ?
    WHERE id = ?
    `,
    [
      name !== undefined ? name.trim() : existing[0].name,
      category !== undefined ? category : existing[0].category,
      brand !== undefined ? brand.trim() : existing[0].brand,
      image !== undefined ? image : existing[0].image,
      repairPrices !== undefined ? JSON.stringify(repairPrices) : existing[0].repair_prices,
      isActive !== undefined ? (isActive ? 1 : 0) : existing[0].is_active,
      req.params.id,
    ]
  );

  const [rows] = await pool.query('SELECT * FROM devices WHERE id = ?', [req.params.id]);
  res.json({ success: true, data: mapDevice(rows[0]) });
});

// @desc    Delete a device model
// @route   DELETE /api/devices/:id
// @access  Private (admin)
const deleteDevice = asyncHandler(async (req, res) => {
  const [result] = await pool.query('DELETE FROM devices WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) {
    res.status(404);
    throw new Error('Device not found');
  }
  res.json({ success: true, message: 'Device deleted successfully.' });
});

module.exports = {
  getDevices,
  getDeviceBySlug,
  createDevice,
  updateDevice,
  deleteDevice,
};
