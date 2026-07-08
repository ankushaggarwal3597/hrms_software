const express = require('express');

const router = express.Router();

const authFirebase =
  require('../../middleware/auth.middleware');

const managerController =
  require('./manager.controller');

// ==========================================
// GET TEAM MEMBERS UNDER MANAGER
// ==========================================

router.get(
  '/team',
  [authFirebase.verifyToken],
  managerController.getMyTeam
);

module.exports = router;
