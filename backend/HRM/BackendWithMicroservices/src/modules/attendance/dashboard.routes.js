const express = require('express');

const router = express.Router();

const authFirebase =
  require('../../middleware/auth.middleware');

const controller =
  require('./dashboard.controller');

router.get(
  '/employee-stats',
  [authFirebase.verifyToken],
  controller.getEmployeeDashboardStats
);
router.get(
  '/hr-stats',

  [
    authFirebase.verifyToken,

    authFirebase.allowRoles(
      'hr',
      'admin'
    )
  ],

  controller.getHRDashboardStats
);

module.exports = router;