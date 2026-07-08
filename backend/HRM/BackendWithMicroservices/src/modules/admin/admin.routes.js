const express =
  require('express');

const router =
  express.Router();

const controller =
  require('./admin.controller');

const auth =
  require('../../middleware/auth.middleware');

router.get(
  '/dashboard',
  [
    auth.verifyToken,
    auth.allowRoles('admin')
  ],
  controller.getAdminDashboard
);

module.exports = router;