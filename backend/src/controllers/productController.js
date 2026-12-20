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

function mapProduct(row, includePrivate = false) {
  const variants = parseJson(row.variants, []);
  const sanitizedVariants = Array.isArray(variants)
    ? variants.map((v) => {
        if (includePrivate) return v;
        const { imei, ...rest } = v || {};
        return rest;
      })
    : [];

  const mapped = {
    id: row.id,
    name: row.name,
    brand: row.brand,
    category: row.category || '',
    condition: row.condition || row.condition_type,
    price: row.price,
    storage: row.storage || '',
    color: row.color || '',
    image: row.image || '',
    stock: row.stock !== undefined ? row.stock : row.in_stock,
    description: row.description || '',
    listingType: row.listingType || row.listing_type || 'buy',
    batteryHealth: row.battery_health || '',
    networkStatus: row.network_status || '',
    warranty: row.warranty || '',
    visibleMarks: row.visible_marks || '',
    testingResults: row.testing_results || '',
    knownRepairHistory: row.known_repair_history || '',
    includedItems: row.included_items || '',
    specifications: parseJson(row.specifications, {}),
    galleryImages: parseJson(row.gallery_images, []),
    variants: sanitizedVariants,
    createdAt: row.createdAt || row.created_at,
    updatedAt: row.updatedAt || row.updated_at,
  };

  if (includePrivate) {
    mapped.imei = row.imei || '';
    mapped.sellDetails = parseJson(row.sell_details, null);
  }

  return mapped;
}

const PRODUCT_SELECT = `
  id,
  name,
  brand,
  category,
  condition_type AS \`condition\`,
  price,
  storage,
  color,
  image,
  in_stock AS stock,
  description,
  listing_type AS listingType,
  battery_health,
  network_status,
  warranty,
  imei,
  visible_marks,
  testing_results,
  known_repair_history,
  included_items,
  specifications,
  gallery_images,
  variants,
  sell_details,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

// @desc    Get all products for sale (public - no IMEI)
// @route   GET /api/products
const getProducts = asyncHandler(async (req, res) => {
  let query = `SELECT ${PRODUCT_SELECT} FROM products WHERE listing_type = 'buy'`;
  const params = [];

  if (req.query.condition) {
    query += ' AND condition_type = ?';
    params.push(req.query.condition);
  }

  if (req.query.brand) {
    query += ' AND brand = ?';
    params.push(req.query.brand);
  }

  query += ' ORDER BY created_at DESC';

  const [products] = await pool.query(query, params);

  res.json({
    success: true,
    count: products.length,
    data: products.map((p) => mapProduct(p, false)),
  });
});

// @desc    Get all products for admin (includes private IMEI)
// @route   GET /api/products/admin/all
const getAdminProducts = asyncHandler(async (req, res) => {
  const [products] = await pool.query(
    `SELECT ${PRODUCT_SELECT} FROM products WHERE listing_type = 'buy' ORDER BY created_at DESC`
  );

  res.json({
    success: true,
    count: products.length,
    data: products.map((p) => mapProduct(p, true)),
  });
});

// @desc    Get single product (public - no IMEI)
// @route   GET /api/products/:id
const getProductById = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT ${PRODUCT_SELECT} FROM products WHERE id = ?`,
    [req.params.id]
  );

  if (!rows.length) {
    res.status(404);
    throw new Error('Product not found');
  }

  res.json({
    success: true,
    data: mapProduct(rows[0], false),
  });
});

// @desc    Get single product for admin (includes private IMEI)
// @route   GET /api/products/admin/:id
const getAdminProductById = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT ${PRODUCT_SELECT} FROM products WHERE id = ?`,
    [req.params.id]
  );

  if (!rows.length) {
    res.status(404);
    throw new Error('Product not found');
  }

  res.json({
    success: true,
    data: mapProduct(rows[0], true),
  });
});

// @desc    Create product
// @route   POST /api/products
const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    brand,
    category,
    condition,
    price,
    storage,
    color,
    image,
    inStock,
    stock,
    description,
    listingType,
    batteryHealth,
    networkStatus,
    warranty,
    imei,
    visibleMarks,
    testingResults,
    knownRepairHistory,
    includedItems,
    specifications,
    galleryImages,
    variants,
  } = req.body;

  if (!name || !brand || !condition || price === undefined) {
    res.status(400);
    throw new Error('Name, brand, condition and price are required.');
  }

  const finalStock =
    stock !== undefined
      ? Number(stock)
      : inStock !== undefined
        ? Boolean(inStock)
          ? 1
          : 0
        : 1;

  const [result] = await pool.query(
    `
    INSERT INTO products
    (
      name, brand, category, condition_type, price, storage, color,
      image, in_stock, description, listing_type,
      battery_health, network_status, warranty, imei,
      visible_marks, testing_results, known_repair_history,
      included_items, specifications, gallery_images, variants
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      name.trim(),
      brand.trim(),
      category?.trim() || '',
      condition,
      Number(price),
      storage || '',
      color || '',
      image || '',
      finalStock,
      description || '',
      listingType || 'buy',
      batteryHealth || '',
      networkStatus || '',
      warranty || '',
      imei || '',
      visibleMarks || '',
      testingResults || '',
      knownRepairHistory || '',
      includedItems || '',
      JSON.stringify(specifications || {}),
      JSON.stringify(Array.isArray(galleryImages) ? galleryImages : []),
      JSON.stringify(Array.isArray(variants) ? variants : []),
    ]
  );

  const [rows] = await pool.query(
    `SELECT ${PRODUCT_SELECT} FROM products WHERE id = ?`,
    [result.insertId]
  );

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    data: mapProduct(rows[0], true),
  });
});

// @desc    Update product
// @route   PUT /api/products/:id
const updateProduct = asyncHandler(async (req, res) => {
  const {
    name,
    brand,
    category,
    condition,
    price,
    storage,
    color,
    image,
    stock,
    inStock,
    description,
    listingType,
    batteryHealth,
    networkStatus,
    warranty,
    imei,
    visibleMarks,
    testingResults,
    knownRepairHistory,
    includedItems,
    specifications,
    galleryImages,
    variants,
  } = req.body;

  const [existingRows] = await pool.query(
    'SELECT * FROM products WHERE id = ?',
    [req.params.id]
  );

  if (!existingRows.length) {
    res.status(404);
    throw new Error('Product not found');
  }

  const ex = existingRows[0];

  const finalStock =
    stock !== undefined
      ? Number(stock)
      : inStock !== undefined
        ? Boolean(inStock)
          ? 1
          : 0
        : ex.in_stock;

  await pool.query(
    `
    UPDATE products
    SET
      name = ?,
      brand = ?,
      category = ?,
      condition_type = ?,
      price = ?,
      storage = ?,
      color = ?,
      image = ?,
      in_stock = ?,
      description = ?,
      listing_type = ?,
      battery_health = ?,
      network_status = ?,
      warranty = ?,
      imei = ?,
      visible_marks = ?,
      testing_results = ?,
      known_repair_history = ?,
      included_items = ?,
      specifications = ?,
      gallery_images = ?,
      variants = ?
    WHERE id = ?
    `,
    [
      name !== undefined ? name.trim() : ex.name,
      brand !== undefined ? brand.trim() : ex.brand,
      category !== undefined ? category.trim() : ex.category || '',
      condition !== undefined ? condition : ex.condition_type,
      price !== undefined ? Number(price) : ex.price,
      storage !== undefined ? storage : ex.storage || '',
      color !== undefined ? color : ex.color || '',
      image !== undefined ? image : ex.image || '',
      finalStock,
      description !== undefined ? description : ex.description || '',
      listingType !== undefined ? listingType : ex.listing_type || 'buy',
      batteryHealth !== undefined ? batteryHealth : ex.battery_health || '',
      networkStatus !== undefined ? networkStatus : ex.network_status || '',
      warranty !== undefined ? warranty : ex.warranty || '',
      imei !== undefined ? imei : ex.imei || '',
      visibleMarks !== undefined ? visibleMarks : ex.visible_marks || '',
      testingResults !== undefined ? testingResults : ex.testing_results || '',
      knownRepairHistory !== undefined ? knownRepairHistory : ex.known_repair_history || '',
      includedItems !== undefined ? includedItems : ex.included_items || '',
      specifications !== undefined ? JSON.stringify(specifications) : ex.specifications || '{}',
      galleryImages !== undefined ? JSON.stringify(galleryImages) : ex.gallery_images || '[]',
      variants !== undefined ? JSON.stringify(variants) : ex.variants || '[]',
      req.params.id,
    ]
  );

  const [rows] = await pool.query(
    `SELECT ${PRODUCT_SELECT} FROM products WHERE id = ?`,
    [req.params.id]
  );

  res.json({
    success: true,
    message: 'Product updated successfully.',
    data: mapProduct(rows[0], true),
  });
});

// @desc    Delete product
// @route   DELETE /api/products/:id
const deleteProduct = asyncHandler(async (req, res) => {
  const [result] = await pool.query(
    'DELETE FROM products WHERE id = ?',
    [req.params.id]
  );

  if (!result.affectedRows) {
    res.status(404);
    throw new Error('Product not found');
  }

  res.json({
    success: true,
    message: 'Product deleted successfully.',
  });
});

// @desc    Customer sell request
// @route   POST /api/products/sell-request
const submitSellRequest = asyncHandler(async (req, res) => {
  const {
    name,
    brand,
    condition,
    storage,
    color,
    description,
    image,
    sellDetails,
  } = req.body;

  if (!name || !brand) {
    res.status(400);
    throw new Error('Please provide device name and brand');
  }

  const validCondition = ['New', 'Used', 'Refurbished'].includes(condition)
    ? condition
    : 'Used';

  const detailsObj = {
    ...(sellDetails || {}),
    quoteStatus: 'new',
    offeredPrice: null,
    staffNotes: '',
  };

  const firstPhoto =
    image ||
    (Array.isArray(detailsObj.photos) && detailsObj.photos.length
      ? detailsObj.photos[0]
      : '');

  const [result] = await pool.query(
    `
    INSERT INTO products
    (
      name, brand, condition_type, price, storage, color,
      image, description, listing_type, in_stock, sell_details
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      name.trim(),
      brand.trim(),
      validCondition,
      0,
      storage || '',
      color || '',
      firstPhoto,
      description || '',
      'sell-request',
      0,
      JSON.stringify(detailsObj),
    ]
  );

  const [rows] = await pool.query(
    `SELECT ${PRODUCT_SELECT} FROM products WHERE id = ?`,
    [result.insertId]
  );

  res.status(201).json({
    success: true,
    data: mapProduct(rows[0], true),
  });
});

// @desc    Get all customer sell requests (Admin)
// @route   GET /api/products/sell-requests
const getSellRequests = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT ${PRODUCT_SELECT} FROM products WHERE listing_type = 'sell-request' ORDER BY created_at DESC`
  );

  res.json({
    success: true,
    count: rows.length,
    data: rows.map((r) => mapProduct(r, true)),
  });
});

// @desc    Update a customer sell request (Admin)
// @route   PATCH /api/products/sell-requests/:id
const updateSellRequest = asyncHandler(async (req, res) => {
  const [existingRows] = await pool.query(
    `SELECT * FROM products WHERE id = ? AND listing_type = 'sell-request'`,
    [req.params.id]
  );

  if (!existingRows.length) {
    res.status(404);
    throw new Error('Sell request not found');
  }

  const ex = existingRows[0];
  const currentDetails = parseJson(ex.sell_details, {});
  const updatedDetails = {
    ...currentDetails,
    ...(req.body.sellDetails || {}),
  };

  if (req.body.quoteStatus !== undefined) updatedDetails.quoteStatus = req.body.quoteStatus;
  if (req.body.offeredPrice !== undefined) updatedDetails.offeredPrice = req.body.offeredPrice;
  if (req.body.staffNotes !== undefined) updatedDetails.staffNotes = req.body.staffNotes;

  const offeredNum =
    updatedDetails.offeredPrice !== undefined &&
    updatedDetails.offeredPrice !== null &&
    updatedDetails.offeredPrice !== ''
      ? Number(updatedDetails.offeredPrice)
      : ex.price;

  await pool.query(
    `UPDATE products SET price = ?, sell_details = ? WHERE id = ?`,
    [offeredNum, JSON.stringify(updatedDetails), req.params.id]
  );

  const [rows] = await pool.query(
    `SELECT ${PRODUCT_SELECT} FROM products WHERE id = ?`,
    [req.params.id]
  );

  res.json({
    success: true,
    data: mapProduct(rows[0], true),
  });
});

module.exports = {
  getProducts,
  getAdminProducts,
  getProductById,
  getAdminProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  submitSellRequest,
  getSellRequests,
  updateSellRequest,
};
