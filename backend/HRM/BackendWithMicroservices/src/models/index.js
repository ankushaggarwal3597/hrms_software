const sequelize = require('../config/db.config');
const { BelongsTo } = require('sequelize');

process.env.TZ = 'Asia/Kolkata';
const Employee = require('../modules/core_hr/employee.model');
const Department = require('../modules/core_hr/department.model');
const Document = require('../modules/core_hr/document.model');
const JobRole = require('../modules/core_hr/jobRole.model')
const LeaveType = require('../modules/leave/leaveType.model');
const LeaveBalance = require('../modules/leave/leaveBalance.model');
const LeaveRequest = require('../modules/leave/leaveRequest.model');
const Attendance = require('../modules/attendance/attendance.model');
const Shift = require('../modules/attendance/shift.model');
const Holiday = require('../modules/attendance/holiday.model');
const LocationLog = require('../modules/attendance/locationLog.model')
const OfficeSettings = require('../modules/attendance/officeSettings.model');
const Task =require('../modules/tasks/tasks.model');
const Branch = require('../modules/core_hr/branch.model');
const AttendanceSession =require('../modules/attendance/attendanceSession.model')(
    sequelize,
    require('sequelize').DataTypes
  );
const AttendanceEvent =
  require('../modules/attendance/attendanceEvent.model')(
    sequelize,
    require('sequelize').DataTypes
  );
const AttendanceCorrection =
 require(
   '../modules/attendance/attendanceCorrection.model'
 );
Employee.hasMany( LeaveRequest, { foreignKey: 'employeeId' } );
LeaveRequest.belongsTo( Employee, { foreignKey: 'employeeId' } );

LeaveType.hasMany( LeaveRequest, { foreignKey: 'leaveTypeId' } );
LeaveRequest.belongsTo( LeaveType, { foreignKey: 'leaveTypeId' } );

Employee.hasMany( Document, { foreignKey: 'employeeId' } );
Document.belongsTo( Employee, { foreignKey: 'employeeId' } );

Employee.hasMany( Attendance, { foreignKey: 'employeeId' } );
Attendance.belongsTo( Employee, { foreignKey: 'employeeId' } );
Attendance.hasMany(
  AttendanceCorrection,
  {
    foreignKey:
      'attendanceId'
  }
);

AttendanceCorrection.belongsTo(
  Attendance,
  {
    foreignKey:
      'attendanceId'
  }
);

Employee.hasMany(
  AttendanceCorrection,
  {
    foreignKey:
      'employeeId'
  }
);

AttendanceCorrection.belongsTo(
  Employee,
  {
    foreignKey:
      'employeeId'
  }
);
Employee.hasMany( Holiday, { foreignKey: 'employeeId' } );
Holiday.belongsTo( Employee, { foreignKey: 'employeeId' } );

Employee.hasMany( LeaveBalance, { foreignKey: 'employeeId' } );
LeaveBalance.belongsTo( Employee, { foreignKey: 'employeeId' } );

// 1. department relationships
Department.hasMany(Employee, { foreignKey: 'departmentId' })
Employee.belongsTo(Department, { foreignKey: 'departmentId' })

// 2. document relationship
Document.belongsTo( Employee, { foreignKey: 'employeeId' } );

// to assign manager 

Employee.belongsTo( Employee, { as: 'manager', foreignKey: 'manager_id'})
Employee.hasMany( Employee, { as: 'subordinates', foreignKey: 'manager_id'})

// employee belongs to shift
Shift.hasMany( Employee, { foreignKey: 'shiftId' } );
Employee.belongsTo( Shift, { foreignKey: 'shiftId' } );   // previous changed from Attendance to Employee

// to join the job role with employee
JobRole.hasMany(Employee, { foreignKey: 'jobRoleId' })
Employee.belongsTo(JobRole, { foreignKey: 'jobRoleId'})

// employees with location logs
Employee.hasMany(LocationLog, { foreignKey: 'employeeId'})
LocationLog.belongsTo(Employee, { foreignKey: 'employeeId'})
/* =====================================
TASK RELATIONSHIPS
===================================== */

// Employee RECEIVES tasks
Employee.hasMany(Task, {
foreignKey: 'assignedTo',
as: 'assignedTasks'
});

// Employee ASSIGNS tasks
Employee.hasMany(Task, {
foreignKey: 'assignedBy',
as: 'createdTasks'
});

// Task belongs to ASSIGNEE
Task.belongsTo(Employee, {
foreignKey: 'assignedTo',
as: 'Assignee'
});

// Task belongs to CREATOR
Task.belongsTo(Employee, {
foreignKey: 'assignedBy',
as: 'Creator'
});
const db = {};

// assigning to db object
db.sequelize = sequelize;
db.Employee = Employee;
db.Department = Department;
db.Document = Document;
db.Attendance = Attendance;
db.LocationLog = LocationLog;
db.Shift = Shift;
db.OfficeSettings = OfficeSettings;
db.JobRole = JobRole;
db.Holiday = Holiday;
db.LeaveType = LeaveType;
db.LeaveBalance = LeaveBalance;
db.LeaveRequest = LeaveRequest;
db.Task = Task;
db.Branch = Branch;
db.AttendanceSession =
  AttendanceSession;
db.AttendanceEvent =
  AttendanceEvent;
db.AttendanceCorrection =
 AttendanceCorrection;
Employee.belongsTo(Branch, {
  foreignKey: 'branchId'
});

Branch.hasMany(Employee, {
  foreignKey: 'branchId'
});
Attendance.hasMany(
  AttendanceSession,
  {
    foreignKey: 'attendanceId'
  }
);

AttendanceSession.belongsTo(
  Attendance,
  {
    foreignKey: 'attendanceId'
  }
);
Attendance.hasMany(
  AttendanceEvent,
  {
    foreignKey: 'attendanceId'
  }
);

AttendanceEvent.belongsTo(
  Attendance,
  {
    foreignKey: 'attendanceId'
  }
);
module.exports = db;