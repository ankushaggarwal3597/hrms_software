const express = require('express');
const router = express.Router();

const auth =
 require('../../middleware/auth.middleware');

const controller =
 require('./device.controller');
router.get(
  '/all',
  [
    auth.verifyToken,
    auth.allowRoles('admin')
  ],
  controller.getAllDevices
);
router.post(
 '/register',
 [auth.verifyToken],
 controller.registerDevice
);
router.put(
 '/reset-device/:employeeId',
 [
  auth.verifyToken,
  auth.allowRoles(
    'hr',
    'admin'
  )
 ],
 controller.resetDevice
);
module.exports = router;