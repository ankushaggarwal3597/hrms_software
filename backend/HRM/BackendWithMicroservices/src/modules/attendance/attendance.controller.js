// const db = require('../../config/db.config');

const db = require('../../models');

const Attendance = db.Attendance;

const haversine = require('haversine');

const { Op } = require('sequelize');
const AttendanceCorrection =
  db.AttendanceCorrection;



// models
const Shift = db.Shift;
const Employee = db.Employee;
const LocationLog = db.LocationLog;
const Branch = db.Branch;

function recalculateAttendance(
  attendance
) {

  attendance.working_hours =
    Number(
      (
        attendance.total_work_seconds
        / 3600
      ).toFixed(2)
    );

  attendance.is_late =
    attendance.late_minutes > 0;

  if (
    attendance.total_work_seconds
    < 14400
  ) {

    attendance.status =
      'half-day';

  } else {

    attendance.status =
      'present';

  }

}
function getLocalDate() {

  const now = new Date();

  const year = now.getFullYear();

  const month = String(now.getMonth() + 1).padStart(2, '0');

  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}


// location ping and saving to db
exports.logLivLocation = async (req, res) => {

  try {

    const { lat, lng } = req.body;

    const employeeId = req.userId;

    const employee = await db.Employee.findByPk(employeeId);

    if (!employee || !employee.isLocationTrackingEnabled) {

      return res.status(200).send({
        message: "tracking disabled."
      });

    }

    await LocationLog.create({

      employeeId,

      latitude: lat,

      longitude: lng

    });

    res.status(200).send({
      message: "Location saved."
    });

  } catch (error) {

    res.status(500).send({
      message: error.message
    });

  }

};

exports.approveCorrection =
  async (req, res) => {

    const correction =
      await AttendanceCorrection
        .findByPk(
          req.params.id
        );

    if (!correction) {

      return res.status(404)
        .json({
          message: 'Not found'
        });

    }

    const attendance =
      await Attendance.findByPk(
        correction.attendanceId
      );

    attendance.clock_in =
      correction.requestedClockIn;

    attendance.clock_out =
      correction.requestedClockOut;

    const workedSeconds =
      Math.floor(
        (
          new Date(
            correction.requestedClockOut
          ) -
          new Date(
            correction.requestedClockIn
          )
        ) / 1000
      );

    attendance.total_work_seconds =
      workedSeconds;

    recalculateAttendance(
      attendance
    );

    await attendance.save();

    correction.status =
      'approved';

    correction.reviewedBy =
      req.userId;

    correction.reviewedAt =
      new Date();

    await correction.save();

    return res.json({
      message:
        'Approved'
    });

  };
// toggling tracking (hr/manager only)
exports.toggleTracking = async (req, res) => {

  try {

    const { employeeId, status } = req.body;

    const requesterId = req.userId;

    const requester = await db.Employee.findByPk(requesterId);

    const targetEmployee =
      await db.Employee.findByPk(employeeId);

    if (!targetEmployee) {

      return res.status(404).send({
        message: "Employee not found"
      });

    }

    const isHR = requester.role === 'hr';

    const isManager =
      targetEmployee.manager_id === requesterId;

    if (!isHR && !isManager) {

      return res.status(403).send({

        message:
          "Forbidden: Only Manager/hr can change tracking settings"

      });

    }

    targetEmployee.isLocationTrackingEnabled = status;

    await targetEmployee.save();

    res.status(200).send({

      message:
        `Location tracking for ${targetEmployee.first_name} is now ${status ? 'ON' : 'OFF'}`

    });

  } catch (error) {

    res.status(500).send({
      message: error.message
    });

  }

};


// clock-in function
exports.geofencedClockIn = async (req, res) => {

  try {

    const employeeId = req.userId;
    const { currentLat, currentLng } = req.body;

    const employee = await Employee.findByPk(
      employeeId,
      {
        include: [Branch]
      }
    );

    const branch = employee?.Branch;

    if (!branch) {

      return res.status(500).send({
        message:
          'Employee branch not assigned'
      });

    }

    const start = {
      latitude: currentLat,
      longitude: currentLng
    };

    const end = {
      latitude:
        parseFloat(branch.latitude),
      longitude:
        parseFloat(branch.longitude)
    };

    const distanceInMeters =
      haversine(start, end, {
        unit: 'meter'
      });

    if (
      distanceInMeters >
      branch.radius
    ) {

      return res.status(403).send({
        message:
          'You are outside office radius'
      });

    }

    const today = getLocalDate();

    const now = new Date();

    let attendance =
      await Attendance.findOne({

        where: {
          employeeId,
          date: today
        }

      });

    const officeStart =
      new Date();

    officeStart.setHours(
      9,
      30,
      0,
      0
    );

    const graceTime =
      new Date();

    graceTime.setHours(
      9,
      45,
      0,
      0
    );

    const halfDayTime =
      new Date();

    halfDayTime.setHours(
      13,
      0,
      0,
      0
    );

    let isLate = false;
    let lateMinutes = 0;
    let attendanceStatus =
      'present';

    if (now > graceTime) {

      isLate = true;

      lateMinutes =
        Math.floor(
          (
            now -
            officeStart
          ) /
          (
            1000 * 60
          )
        );

    }

    if (now >= halfDayTime) {

      attendanceStatus =
        'half-day';

    }

    if (attendance) {

      if (
        attendance.is_clocked_in
      ) {

        return res
          .status(400)
          .send({
            message:
              'Already clocked in'
          });

      }

      if (
        attendance.last_clock_out
      ) {

        const breakSeconds =
          Math.floor(
            (
              now -
              attendance.last_clock_out
            ) / 1000
          );

        attendance.total_break_seconds +=
          breakSeconds;

        attendance.break_count += 1;
      }

      if (!attendance.clock_in) {
        attendance.clock_in = now;
      }

      attendance.last_clock_in = now;
      attendance.is_clocked_in = true;
      attendance.current_status = 'working';
      attendance.total_sessions += 1;

      await attendance.save();
      await db.AttendanceEvent.create({
        employeeId,
        attendanceId: attendance.id,
        eventType: 'CLOCK_IN'
      });

    } else {
      console.log("Creating attendance...");
      console.log({
        employeeId,
        date: today,
        clock_in: now,
        last_clock_in: now,
      });
      attendance =
        await Attendance.create({

          employeeId,

          date: today,

          clock_in: now,

          clock_out: null,

          last_clock_in: now,

          last_clock_out: null,

          total_work_seconds: 0,

          total_break_seconds: 0,

          total_sessions: 1,

          break_count: 0,

          overtime_seconds: 0,

          is_clocked_in: true,

          current_status:
            'working',

          status:
            attendanceStatus,

          is_late:
            isLate,

          late_minutes:
            lateMinutes,

          working_hours: 0

        });
      console.log("Saved attendance");
      console.log(attendance.toJSON());
      await db.AttendanceEvent.create({
        employeeId,
        attendanceId: attendance.id,
        eventType: 'CLOCK_IN'
      });

    }

    return res.status(201).send({

      success: true,

      message:
        'Clock-in successful',

      attendance

    });

  } catch (error) {

    console.error(error);

    return res.status(500).send({
      message: error.message
    });

  }

};



// clock-out function
exports.geofencedClockOut = async (req, res) => {

  try {

    const employeeId =
      req.userId;

    const today =
      getLocalDate();

    const attendance =
      await Attendance.findOne({

        where: {
          employeeId,
          date: today
        }

      });

    if (!attendance) {

      return res.status(404).send({
        message:
          'No active clock-in found'
      });

    }

    if (
      !attendance.is_clocked_in
    ) {

      return res.status(400).send({
        message:
          'Already clocked out'
      });

    }

    const now = new Date();

    const workedSeconds =
      Math.floor(
        (
          now -
          attendance.last_clock_in
        ) / 1000
      );

    attendance.total_work_seconds +=
      workedSeconds;

    attendance.last_clock_out =
      now;

    attendance.clock_out =
      now;

    attendance.is_clocked_in =
      false;

    attendance.current_status =
      'break';

    attendance.working_hours =
      Number(
        (
          attendance.total_work_seconds /
          3600
        ).toFixed(2)
      );

    if (
      attendance.total_work_seconds >
      30600
    ) {

      attendance.overtime_seconds =
        attendance.total_work_seconds -
        30600;

    }

    if (
      attendance.total_work_seconds <
      14400
    ) {

      attendance.status =
        'half-day';

    } else {

      attendance.status =
        'present';

    }

    await attendance.save();
    await db.AttendanceEvent.create({
      employeeId,
      attendanceId: attendance.id,
      eventType: 'CLOCK_OUT'
    });

    return res.status(200).send({

      success: true,

      message:
        'Clock-out successful',

      attendance

    });

  } catch (error) {

    console.error(error);

    return res.status(500).send({
      message: error.message
    });

  }

};

exports.getCurrentStatus =
  async (req, res) => {

    try {

      const employeeId =
        req.userId;

      const today =
        getLocalDate();

      const attendance =
        await Attendance.findOne({

          where: {
            employeeId,
            date: today
          }

        });

      if (!attendance) {

        return res.send({

          isClockedIn: false,

          totalWorkedSeconds: 0,

          totalBreakSeconds: 0,

          currentStatus: 'off-duty'

        });

      }

      return res.send({

        isClockedIn:
          attendance.is_clocked_in,

        currentStatus:
          attendance.current_status,

        lastClockIn:
          attendance.last_clock_in,

        totalWorkedSeconds:
          attendance.total_work_seconds,

        totalBreakSeconds:
          attendance.total_break_seconds,

        workingHours:
          attendance.working_hours

      });

    } catch (error) {

      return res.status(500).send({
        message: error.message
      });

    }

  };
exports.getAllAttendance = async (req, res) => {

  try {

    const attendances =
      await Attendance.findAll();

    res.status(200).send({

      message:
        "Attendance records retrieved successfully",

      attendances

    });

  } catch (error) {

    res.status(500).send({
      message: error.message
    });

  }

};


exports.updateAttendanceStatus = async (req, res) => {

  try {

    const { newStatus } = req.body;

    const { id: attendanceId } = req.params;

    const managerId = req.userId;

    if (!newStatus) {

      return res.status(400).send({
        message: "New status is required."
      });

    }

    const attendanceRecord =
      await Attendance.findByPk(attendanceId, {

        include: {
          model: Employee,
          attributes: ['id', 'manager_id']
        }

      });

    if (!attendanceRecord) {

      return res.status(404).send({
        message: "Attendance record not found."
      });

    }

    const requestingUser =
      await db.Employee.findByPk(managerId, {

        attributes: ['role']

      });

    if (!requestingUser) {

      return res.status(404).send({
        message: "Requesting user not found."
      });

    }

    const isHR =
      requestingUser.role === 'hr';

    const isManager =
      attendanceRecord.Employee.manager_id === managerId;

    if (!isHR && !isManager) {

      return res.status(403).send({

        message:
          "Forbidden: Only HR or assigned manager can update status."

      });

    }

    attendanceRecord.status = newStatus;

    await attendanceRecord.save();

    res.status(200).send({

      message: "Attendance status updated.",

      attendanceRecord

    });

  } catch (error) {

    res.status(500).send({
      message: error.message
    });

  }

};

exports.getTodayActivity =
  async (req, res) => {

    try {

      const employeeId =
        req.userId;

      const today =
        getLocalDate();

      const attendance =
        await Attendance.findOne({
          where: {
            employeeId,
            date: today
          }
        });

      if (!attendance) {

        return res.send({
          timeline: []
        });

      }

      const events =
        await db.AttendanceEvent.findAll({
          where: {
            attendanceId:
              attendance.id
          },
          order: [
            ['createdAt', 'ASC']
          ]
        });

      const timeline = [];

      for (
        let i = 0;
        i < events.length;
        i++
      ) {

        const current =
          events[i];

        timeline.push({
          type:
            current.eventType,

          time:
            current.createdAt
        });

        const next =
          events[i + 1];

        if (
          current.eventType ===
          'CLOCK_OUT' &&
          next &&
          next.eventType ===
          'CLOCK_IN'
        ) {

          const breakMinutes =
            Math.floor(
              (
                new Date(next.createdAt) -
                new Date(current.createdAt)
              ) / 60000
            );

          timeline.push({
            type: 'BREAK',
            duration:
              `${breakMinutes} mins`
          });

        }
      }

      return res.send({
        timeline
      });

    } catch (error) {

      return res.status(500).send({
        message:
          error.message
      });

    }

  };
// update office settings
exports.updateBranch = async (req, res) => {

  const {
    branchId,
    latitude,
    longitude,
    radius
  } = req.body;

  const branch =
    await db.Branch.findByPk(branchId);

  if (!branch) {
    return res.status(404).send({
      message: 'Branch not found'
    });
  }

  branch.latitude = latitude;
  branch.longitude = longitude;
  branch.radius = radius;

  await branch.save();

  return res.status(200).send({
    message: 'Branch updated',
    branch
  });
};
// ==========================================
// EMPLOYEE ATTENDANCE LOGS
// ==========================================

exports.getMyAttendanceLogs =
  async (req, res) => {

    try {

      const employeeId = req.userId;

      const {
        status,
        search,
      } = req.query;

      const whereClause = {
        employeeId
      };

      // status filter

      if (
        status &&
        status !== 'all'
      ) {

        whereClause.status = status;

      }

      // search by date

      if (search) {

        whereClause.date = {
          [Op.like]:
            `%${search}%`
        };

      }

      const logs =
        await Attendance.findAll({

          where: whereClause,

          order: [
            ['date', 'DESC']
          ]

        });

      return res.status(200).json({

        success: true,

        logs

      });

    } catch (error) {

      console.error(error);

      return res.status(500).json({

        success: false,

        message: error.message

      });

    }

  };
// ==========================================
// MANAGER TEAM ATTENDANCE
// ==========================================

exports.getTeamAttendanceLogs =
  async (req, res) => {

    try {

      const managerId =
        req.userId;

      const {
        status,
        search,
      } = req.query;

      // ==========================
      // GET TEAM EMPLOYEES
      // ==========================

      const employees =
        await Employee.findAll({

          where: {
            manager_id:
              managerId
          },

          attributes: ['id']

        });

      const employeeIds =
        employees.map(
          emp => emp.id
        );

      // ==========================
      // FILTERS
      // ==========================

      const whereClause = {

        employeeId: {
          [Op.in]:
            employeeIds
        }

      };

      if (
        status &&
        status !== 'all'
      ) {

        whereClause.status =
          status;

      }

      // ==========================
      // FETCH
      // ==========================

      const logs =
        await Attendance.findAll({

          where: whereClause,

          include: [

            {
              model: Employee,

              attributes: [
                'id',
                'first_name',
                'last_name',
                'role'
              ]

            }

          ],

          order: [
            ['date', 'DESC']
          ]

        });

      // ==========================
      // SEARCH FILTER
      // ==========================

      let filteredLogs = logs;

      if (search) {

        filteredLogs =
          logs.filter(log => {

            const fullName =
              `${log.Employee.first_name} ${log.Employee.last_name}`;

            return fullName
              .toLowerCase()
              .includes(
                search.toLowerCase()
              );

          });

      }

      return res.status(200).json({

        success: true,

        logs: filteredLogs

      });

    } catch (error) {

      console.error(error);

      return res.status(500).json({

        success: false,

        message: error.message

      });

    }

  };
// ==========================================
// HR MASTER ATTENDANCE LOGS
// ==========================================
exports.createCorrectionRequest =
  async (req, res) => {

    try {

      console.log(req.body);

      const employeeId = req.userId;

      const {
        attendanceId,
        requestedClockIn,
        requestedClockOut,
        reason
      } = req.body;

      const attendance =
        await Attendance.findByPk(
          attendanceId
        );

      if (!attendance) {

        return res.status(404).json({
          message: 'Attendance not found'
        });

      }

      const existing =
        await AttendanceCorrection.findOne({
          where: {
            attendanceId,
            status: 'pending'
          }
        });

      if (existing) {

        return res.status(400).json({
          message: 'Already pending'
        });

      }

      // Convert HH:mm into full datetime
      console.log("attendance.date =", attendance.date);
      console.log("requestedClockIn =", requestedClockIn);
      console.log("requestedClockOut =", requestedClockOut);
      const clockInDate =
        new Date(
          `${attendance.date}T${requestedClockIn}:00`
        );

      const clockOutDate =
        new Date(
          `${attendance.date}T${requestedClockOut}:00`
        );

      console.log(
        'clockInDate',
        clockInDate
      );

      console.log(
        'clockOutDate',
        clockOutDate
      );

      if (
        isNaN(clockInDate.getTime()) ||
        isNaN(clockOutDate.getTime())
      ) {

        return res.status(400).json({
          message:
            'Invalid time format. Use HH:mm'
        });

      }

      await AttendanceCorrection.create({

        employeeId,

        attendanceId,

        attendanceDate:
          attendance.date,

        currentClockIn:
          attendance.clock_in,

        currentClockOut:
          attendance.clock_out,

        requestedClockIn:
          clockInDate,

        requestedClockOut:
          clockOutDate,

        reason

      });

      return res.json({

        success: true,

        message:
          'Request submitted'

      });

    }

    catch (error) {

      console.error(error);

      return res.status(500).json({
        message: error.message
      });

    }

  };
exports.getMyCorrectionRequests =
  async (req, res) => {

    const requests =
      await AttendanceCorrection
        .findAll({

          where: {
            employeeId:
              req.userId
          },

          order: [
            ['createdAt', 'DESC']
          ]

        });

    return res.json({
      requests
    });

  };
exports.getPendingCorrections =
  async (req, res) => {

    const requests =
      await AttendanceCorrection
        .findAll({

          where: {
            status: 'pending'
          },

          include: [
            {
              model: Employee,
              attributes: [
                'first_name',
                'last_name'
              ]
            }
          ]

        });

    return res.json({
      requests
    });

  };
exports.getHRAttendanceLogs =
  async (req, res) => {

    try {

      const {
        status,
        search,
        department,
      } = req.query;

      const whereClause = {};

      // ==========================
      // STATUS
      // ==========================

      if (
        status &&
        status !== 'all'
      ) {

        whereClause.status =
          status;

      }

      // ==========================
      // FETCH
      // ==========================

      const logs =
        await Attendance.findAll({

          where: whereClause,

          include: [

            {

              model: Employee,

              attributes: [
                'id',
                'first_name',
                'last_name',
                'role',
                'departmentId'
              ],

              include: [

                {
                  model: db.Department,
                  attributes: ['name']
                }

              ]

            }

          ],

          order: [
            ['date', 'DESC']
          ]

        });

      // ==========================
      // SEARCH + DEPARTMENT
      // ==========================

      let filteredLogs = logs;

      // employee search

      if (search) {

        filteredLogs =
          filteredLogs.filter(log => {

            const fullName =
              `${log.Employee.first_name} ${log.Employee.last_name}`;

            return fullName
              .toLowerCase()
              .includes(
                search.toLowerCase()
              );

          });

      }

      // department filter

      if (
        department &&
        department !== 'All'
      ) {

        filteredLogs =
          filteredLogs.filter(log =>

            log.Employee.Department &&
            log.Employee.Department.name
              .toLowerCase() ===
            department.toLowerCase()

          );

      }

      return res.status(200).json({

        success: true,

        logs: filteredLogs

      });

    } catch (error) {

      console.error(error);

      return res.status(500).json({

        success: false,

        message: error.message

      });

    }

  };