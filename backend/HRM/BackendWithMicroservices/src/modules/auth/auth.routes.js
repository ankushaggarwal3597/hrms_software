const express = require('express');
const router = express.Router();

//1. bouncer middleware
const authFirebase = require('../../middleware/auth.middleware')

//2. controller
const authController = require('./auth.controller');

// //3. routes
// router.post(
//     '/create-profile',
//     [authFirebase.verifyToken],
//     authController.createProfile
// )


// only HR can create profiles
router.post(
    '/create-profile',
    [
        authFirebase.verifyToken,
        authFirebase.isHR  //protect this! Don't let random employees create profiles
    ],
    authController.createProfile
    
)

module.exports = router;
