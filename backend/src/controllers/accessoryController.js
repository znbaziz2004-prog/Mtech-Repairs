const asyncHandler = require('../middleware/asyncHandler');
const { pool } = require('../config/db');

function parseJson(val, fallback) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function mapAccessory(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    image: row.image || '',
    inStock: row.inStock !== undefined ? row.inStock : row.in_stock,
    description: row.description || '',
    compatibleModels: row.compatible_models || '',
    whatsIncluded: row.whats_included || '',
    specifications: row.specifications || '',
    caseStyles: row.case_styles || '',
    galleryImages: parseJson(row.gallery_images, []),
    variants: parseJson(row.variants, []),
    createdAt: row.createdAt || row.created_at,
    updatedAt: row.updatedAt || row.updated_at,
  };
}

const ACC_SELECT = `
  id,
  name,
  category,
  price,
  image,
  in_stock AS inStock,
  description,
  compatible_models,
  whats_included,
  specifications,
  case_styles,
  gallery_images,
  variants,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

// @route GET /api/accessories
const getAccessories = asyncHandler(async (req, res) => {
  let query = `SELECT ${ACC_SELECT} FROM accessories`;
  const params = [];

  if (req.query.category) {
    query += ' WHERE category = ?';
    params.push(req.query.category);
  }

  query += ' ORDER BY category ASC, name ASC';

  const [accessories] = await pool.query(query, params);

  res.json({
    success: true,
    count: accessories.length,
    data: accessories.map(mapAccessory),
  });
});

// @route GET /api/accessories/:id
const getAccessoryById = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT ${ACC_SELECT} FROM accessories WHERE id = ?`,
    [req.params.id]
  );

  if (!rows.length) {
    res.status(404);
    throw new Error('Accessory not found');
  }

  res.json({
    success: true,
    data: mapAccessory(rows[0]),
  });
});

// @route POST /api/accessories
const createAccessory = asyncHandler(async (req, res) => {
  const {
    name,
    category,
    price,
    image,
    inStock,
    description,
    compatibleModels,
    whatsIncluded,
    specifications,
    caseStyles,
    galleryImages,
    variants,
  } = req.body;

  if (!name || !category || price === undefined) {
    res.status(400);
    throw new Error('Name, category and price are required.');
  }

  const [result] = await pool.query(
    `
    INSERT INTO accessories
    (
      name, category, price, image, in_stock,
      description, compatible_models, whats_included,
      specifications, case_styles, gallery_images, variants
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      name.trim(),
      category,
      Number(price),
      image || '',
      inStock !== undefined ? Number(inStock) : 0,
      description || '',
      compatibleModels || '',
      whatsIncluded || '',
      specifications || '',
      caseStyles || '',
      JSON.stringify(Array.isArray(galleryImages) ? galleryImages : []),
      JSON.stringify(Array.isArray(variants) ? variants : []),
    ]
  );

  const [rows] = await pool.query(
    `SELECT ${ACC_SELECT} FROM accessories WHERE id = ?`,
    [result.insertId]
  );

  res.status(201).json({
    success: true,
    message: 'Accessory created successfully.',
    data: mapAccessory(rows[0]),
  });
});

// @route PATCH /api/accessories/:id
const updateAccessory = asyncHandler(async (req, res) => {
  const allowedFields = {
    name: 'name',
    category: 'category',
    price: 'price',
    image: 'image',
    inStock: 'in_stock',
    description: 'description',
    compatibleModels: 'compatible_models',
    whatsIncluded: 'whats_included',
    specifications: 'specifications',
    caseStyles: 'case_styles',
    galleryImages: 'gallery_images',
    variants: 'variants',
  };

  const updates = [];
  const values = [];

  for (const [field, column] of Object.entries(allowedFields)) {
    if (req.body[field] !== undefined) {
      updates.push(`${column} = ?`);
      if (field === 'price' || field === 'inStock') {
        values.push(Number(req.body[field]));
      } else if (field === 'galleryImages' || field === 'variants') {
        values.push(JSON.stringify(req.body[field] || []));
      } else {
        values.push(req.body[field]);
      }
    }
  }

  if (!updates.length) {
    res.status(400);
    throw new Error('No valid fields provided for update.');
  }

  values.push(req.params.id);

  const [result] = await pool.query(
    `UPDATE accessories SET ${updates.join(', ')} WHERE id = ?`,
    values
  );

  if (!result.affectedRows) {
    res.status(404);
    throw new Error('Accessory not found');
  }

  const [rows] = await pool.query(
    `SELECT ${ACC_SELECT} FROM accessories WHERE id = ?`,
    [req.params.id]
  );

  res.json({
    success: true,
    message: 'Accessory updated successfully.',
    data: mapAccessory(rows[0]),
  });
});

// @route DELETE /api/accessories/:id
const deleteAccessory = asyncHandler(async (req, res) => {
  const [result] = await pool.query(
    'DELETE FROM accessories WHERE id = ?',
    [req.params.id]
  );

  if (!result.affectedRows) {
    res.status(404);
    throw new Error('Accessory not found');
  }

  res.json({
    success: true,
    message: 'Accessory deleted successfully.',
  });
});

module.exports = {
  getAccessories,
  getAccessoryById,
  createAccessory,
  updateAccessory,
  deleteAccessory,
};
