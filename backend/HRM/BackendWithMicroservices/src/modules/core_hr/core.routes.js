const express = require('express');
const router = express.Router();
const authFirebase = require('../../middleware/auth.middleware');
const controller = require('./employee.controller');
const multer = require('multer');
const path = require('path');
// const { route } = require('./core.routes');  //causing error if uncommented


console.log(' debugging core.routes.js loaded');
console.log('______1__________________');
console.log('authFirebase:', authFirebase);
console.log('______2__________________');
console.log('controller:', controller);
console.log('______3__________________');


const fs = require('fs');

['uploads', 'uploads/profiles'].forEach(dir => {
  const full = path.join(process.cwd(), dir);
  if (!fs.existsSync(full)) {
    fs.mkdirSync(full, { recursive: true });
    console.log('Created:', full);
  }
});
// multer file storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); // ensure this directory exists
    },
    filename: (req, file, cb) => {

        const uniqueName = Date.now() + '-' + file.originalname.replace(/\s+/g, '_');
        cb(null, uniqueName);
    }
})
const upload = multer({ storage: storage });

// multer config for profile photos
const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/profiles/');
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${req.userId}_${Date.now()}${ext}`);
  },
});
const uploadPhoto = multer({ storage: photoStorage, limits: { fileSize: 5 * 1024 * 1024 } });


// -- api for employees
//  only requires valid token. controller will handle role based access

router.get('/', (req, res) => {
    res.send('Core HR Module is working!');
})

router.get('/test', (req, res) => {
    res.send('test router working!');
})

router.get(
    '/me',
    [authFirebase.verifyToken],
    controller.getMyProfile
)

router.get(
    '/all',
    [
        authFirebase.verifyToken,
        authFirebase.allowRoles(
            'admin',
            'hr',
            'manager'
        ),
    ],
    controller.getAllEmployees
)

// gett full profile of employee including documents
router.get(
    '/profile/:id',
    [
        authFirebase.verifyToken
    ],
    controller.getEmployeeProfile
)
router.get(
  '/ex-employees',
  [
    authFirebase.verifyToken,
    authFirebase.allowRoles(
      'admin',
      'hr'
    )
  ],
  controller.getExEmployees
);

// updating employee assigning dept, -hr only
router.put(
    '/update/:id',
    [authFirebase.verifyToken],
    controller.updateEmployeeProfile
)

//uploading document for employee
router.post(
    '/upload-doc',
    [ authFirebase.verifyToken, upload.single('file')],
    controller.uploadDocument
)

router.put(
    '/assign-manager/:id',
    [
        authFirebase.verifyToken,
        authFirebase.isHR
    ],
    controller.assignManager
)

// ✅ MUST be before /:id — otherwise /:id catches 'upload-photo' as an id
router.post(
  '/upload-photo',
  [authFirebase.verifyToken, uploadPhoto.single('photo')],
  controller.uploadProfilePhoto
);
router.put(
  '/deactivate/:id',
  [
    authFirebase.verifyToken,
    authFirebase.allowRoles(
      'admin',
      'hr'
    )
  ],
  controller.deactivateEmployee
);
router.get(
 '/documents/me',
 [authFirebase.verifyToken],
 controller.getMyDocuments
);
router.post(
  '/documents/upload',
  [
    authFirebase.verifyToken,
    upload.single('file')
  ],
  controller.uploadEmployeeDocument
);
router.get(
  '/documents/checklist',
  [
    authFirebase.verifyToken
  ],
  controller.getDocumentChecklist
);
router.put(
  '/documents/verify/:id',
  [
    authFirebase.verifyToken,
    authFirebase.allowRoles(
      'hr',
      'admin'
    )
  ],
  controller.verifyDocument
);
// dynamic :id route must be at the end to avoid conflict with other routes
router.get(
    '/:id',
    [
        authFirebase.verifyToken,
        authFirebase.isHR
    ],
    controller.getEmployeeById
)

module.exports = router;