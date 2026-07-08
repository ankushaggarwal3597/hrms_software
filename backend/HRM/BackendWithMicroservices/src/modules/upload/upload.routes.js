const express = require('express');

const router = express.Router();

const multer = require('multer');

const path = require('path');

const fs = require('fs');

const { verifyToken } = require('../../middleware/auth.middleware');

const controller = require('./upload.controller');

// ================= STORAGE =================

const storage = multer.diskStorage({

  destination: (req, file, cb) => {

    const dir = 'uploads/profiles';

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    cb(null, dir);
  },

  filename: (req, file, cb) => {

    const ext = path.extname(file.originalname);

    cb(
      null,
      `${req.userId}_${Date.now()}${ext}`
    );

  },

});

const upload = multer({

  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

});

// ================= ROUTES =================

router.post(
  '/profile-photo',
  verifyToken,
  upload.single('photo'),
  controller.uploadProfilePhoto
);

module.exports = router;