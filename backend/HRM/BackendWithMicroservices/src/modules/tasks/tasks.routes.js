const express = require('express');

const router = express.Router();

const authFirebase =
require('../../middleware/auth.middleware');

const taskController =
require('./tasks.controller');

// ======================================
// CREATE TASK
// ======================================

router.post(
'/create',
[authFirebase.verifyToken],
taskController.createTask
);

// ======================================
// GET MY TASKS
// ======================================

router.get(
'/my-tasks',
[authFirebase.verifyToken],
taskController.getMyTasks
);

// ======================================
// GET TASKS CREATED BY ME
// ======================================

router.get(
'/assigned-by-me',
[
authFirebase.verifyToken,
authFirebase.allowRoles(
'manager',
'hr',
'admin'
)
],
taskController.getAssignedTasks
);

// ======================================
// GET ALL TASKS
// ======================================

router.get(
'/all',
[
authFirebase.verifyToken,
authFirebase.allowRoles(
'hr',
'admin'
)
],
taskController.getAllTasks
);

// ======================================
// UPDATE TASK STATUS
// ======================================

router.put(
'/update/:id',
[
authFirebase.verifyToken
],
taskController.updateTaskStatus
);

module.exports = router;
