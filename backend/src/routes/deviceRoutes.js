const express = require('express');
const router = express.Router();
const {
  getDevices,
  getDeviceBySlug,
  createDevice,
  updateDevice,
  deleteDevice,
} = require('../controllers/deviceController');

router.get('/', getDevices);
router.post('/', createDevice);
router.get('/:slug', getDeviceBySlug);
router.put('/:id', updateDevice);
router.delete('/:id', deleteDevice);

module.exports = router;
