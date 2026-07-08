const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./models');

const app = express();

app.use(express.json());
app.use(cors());
/*
app.use(
  cors({
    origin: ['https://api.hrms.wwitsolution.com'],
    credentials: true,
  })
);*/
app.use(express.urlencoded({ extended: true }));
app.use(
  '/uploads',
  express.static(
    path.join(__dirname, '../uploads')
  )
);

//Routes
const authRoutes = require('./modules/auth/auth.routes');
const coreRoutes = require('./modules/core_hr/core.routes');
const taskRoutes =require('./modules/tasks/tasks.routes');
const attendanceRoutes = require('./modules/attendance/attendance.routes');
const leaveRoutes = require('./modules/leave/leave.routes');
const uploadRoutes = require('./modules/upload/upload.routes');
const errorMiddleware =require('./middleware/error.middleware');
const managerRoutes =require('./modules/manager/manager.routes');
const dashboardRoutes =require('./modules/attendance/dashboard.routes');
const deviceRoutes =require('./modules/device/device.routes');
//apis
app.use('/api/auth', authRoutes);
app.use('/api/employees', coreRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/dashboard',dashboardRoutes);
app.use('/api/leave', leaveRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/manager', managerRoutes);
app.use('/api/tasks', taskRoutes);
app.use(
  '/api/admin',
  require('./modules/admin/admin.routes')
);
app.use(
  '/api/device',
  deviceRoutes
);
app.use(errorMiddleware);
module.exports = app;

 