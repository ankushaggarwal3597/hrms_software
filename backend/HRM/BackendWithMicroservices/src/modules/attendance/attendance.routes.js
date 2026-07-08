const express = require('express');
const router = express.Router();


const authFirebase = require('../../middleware/auth.middleware');
const attendanceController = require('./attendance.controller');
const dashboardController =require('./dashboard.controller');
const dashboardRoutes =require('./dashboard.routes');
const deviceMiddleware=require('../../middleware/device.middleware');
router.get(
  '/dashboard-stats',
  [authFirebase.verifyToken],
  dashboardController.getEmployeeDashboardStats
);
router.post(
    '/log-location',
    [
        authFirebase.verifyToken
    ],
    attendanceController.logLivLocation
)

router.put(
    '/toggle-tracking',
    [
        authFirebase.verifyToken
    ],
    attendanceController.toggleTracking
)
router.get(
  '/today-activity',
  [authFirebase.verifyToken],
  attendanceController.getTodayActivity
);
router.post(
    '/clock-in/geofenced',
    [ authFirebase.verifyToken ],
    attendanceController.geofencedClockIn
)

router.post(
    '/clock-out/geofenced',
    [ authFirebase.verifyToken ],
    attendanceController.geofencedClockOut
)

router.get(
    '/all',
    [ authFirebase.verifyToken ],
    attendanceController.getAllAttendance
)

router.put(
    '/update-status/:id', // :id will be the attendance record's ID
    [authFirebase.verifyToken], // Requires a valid token
    attendanceController.updateAttendanceStatus
);

router.put(
    '/branch',
    [authFirebase.verifyToken, authFirebase.isHR],
    attendanceController.updateBranch
)
router.use('/dashboard', dashboardRoutes);
// ==========================================
// EMPLOYEE ATTENDANCE LOGS
// ==========================================

router.get(
  '/logs/my',
  [authFirebase.verifyToken],
  attendanceController.getMyAttendanceLogs
);

// ==========================================
// MANAGER TEAM LOGS
// ==========================================

router.get(
  '/logs/team',
  [
    authFirebase.verifyToken,
    authFirebase.allowRoles(
      'manager',
      'hr',
      'admin'
    )
  ],
  attendanceController.getTeamAttendanceLogs
);
router.get(
 '/correction-request/my',
 [authFirebase.verifyToken],
 attendanceController
  .getMyCorrectionRequests
);
router.get(
 '/corrections/pending',
 [
   authFirebase.verifyToken,
   authFirebase.allowRoles(
     'hr',
     'admin'
   )
 ],
 attendanceController
  .getPendingCorrections
);
// ==========================================
// HR MASTER LOGS
// ==========================================

router.get(
  '/logs/hr',
  [
    authFirebase.verifyToken,
    deviceMiddleware.verifyDevice,
    authFirebase.allowRoles(
      'hr',
      'admin'
      
    )
  ],
  attendanceController.getHRAttendanceLogs
);

router.get(
  '/current-status',
  [authFirebase.verifyToken],
  attendanceController.getCurrentStatus
);
router.post(
 '/correction-request',
 [authFirebase.verifyToken],
 attendanceController
   .createCorrectionRequest
);
module.exports = router;
