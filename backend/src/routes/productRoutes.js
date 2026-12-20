const express = require('express');
const router = express.Router();
const adminAuth = require('../middleware/adminAuth');

const {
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
} = require('../controllers/productController');

// Public routes (no IMEI exposed)
router.get('/', getProducts);
router.post('/sell-request', submitSellRequest);

// Admin routes (before /:id)
router.get('/sell-requests', adminAuth, getSellRequests);
router.patch('/sell-requests/:id', adminAuth, updateSellRequest);
router.get('/admin/all', adminAuth, getAdminProducts);
router.get('/admin/:id', adminAuth, getAdminProductById);

// Single product public + admin CRUD
router.get('/:id', getProductById);
router.post('/', createProduct);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;
