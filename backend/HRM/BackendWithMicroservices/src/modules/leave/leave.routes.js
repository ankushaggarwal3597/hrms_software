const express = require('express');
const router = express.Router();
const authFirebase = require('../../middleware/auth.middleware');
const controller = require('./leave.controller');





// -- Employee routes -- //

// GET /api/leave/types
// will answer frontend questions
router.get('/types', [authFirebase.verifyToken], controller.getAllLeaveTypes);


// POST /api/leaves/request
// employee creates a leave request
router.post('/request', [authFirebase.verifyToken], controller.createLeaveRequest);

// GET /api/leave/my-requests
// Employee sees their own request history
router.get('/my-requests', [authFirebase.verifyToken], controller.getMyLeaveRequests);


// --- Manager & HR Routes ---

// GET /api/leave/pending
// Manager/HR see requests they need to approve
router.get(
    '/pending',
    [authFirebase.verifyToken], // Controller handles role logic
    controller.getPendingRequests
);

// PUT /api/leave/approve/:id
// Manager/HR approves or rejects a request
router.put(
    '/approve/:id', // :id is the LeaveRequest ID
    [
        authFirebase.verifyToken
    ], // Controller handles role logic
    controller.approveLeaveRequest
);

router.post(
    '/type',
    [
        authFirebase.verifyToken,
        authFirebase.isHR
    ],
    controller.createLeaveType
)

// GET /api/leave/calender
router.get(
    '/calendar',
    [
        authFirebase.verifyToken
    ],
    controller.getCalenderEvents
)
module.exports = router;


