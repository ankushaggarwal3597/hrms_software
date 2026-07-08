const db = require('../../models');
const { Op } = require('sequelize');
exports.getEmployeeDashboardStats =
  async (req, res) => {

    try {

      const employeeId =
        req.userId;

      // ===========================
      // LATE DAYS
      // ===========================

      const lateDays =
        await db.Attendance.count({

          where: {
            employeeId,
            is_late: true
          }

        });

      // ===========================
      // TOTAL LEAVES LEFT
      // ===========================

      const leaveLeft =
        await db.LeaveBalance.sum(
          'remaining_leaves',
          {
            where: {
              employeeId
            }
          }
        );

      // ===========================
      // PRESENT DAYS
      // ===========================

      const presentDays =
        await db.Attendance.count({

          where: {
            employeeId,
            status: 'present'
          }

        });

      // ===========================
      // HALF DAYS
      // ===========================

      const halfDays =
        await db.Attendance.count({

          where: {
            employeeId,
            status: 'half-day'
          }

        });

      // ===========================
      // TOTAL LATE MINUTES
      // ===========================

      const totalLateMinutes =
        await db.Attendance.sum(
          'late_minutes',
          {
            where: {
              employeeId
            }
          }
        );
      const totalAttendance =
        presentDays + halfDays;

      const attendanceRate =
        totalAttendance > 0
          ? Math.round(
            (presentDays / totalAttendance) * 100
          )
          : 0;

      res.status(200).send({

        lateDays,

        leaveLeft:
          leaveLeft || 0,

        presentDays,

        halfDays,

        attendanceRate,

        totalLateMinutes:
          totalLateMinutes || 0

      });
    } catch (error) {

      res.status(500).send({
        message: error.message
      });

    }

  };
exports.getHRDashboardStats =
  async (req, res) => {

    try {

      // ==========================
      // TODAY DATE
      // ==========================

      const today = new Date();

      const yyyy =
        today.getFullYear();

      const mm = String(
        today.getMonth() + 1
      ).padStart(2, '0');

      const dd = String(
        today.getDate()
      ).padStart(2, '0');

      const formattedDate =
        `${yyyy}-${mm}-${dd}`;

      // ==========================
      // TOTAL EMPLOYEES
      // ==========================

      const totalEmployees =
    await db.Employee.count({
        where: {
            isActive: true
        }
    });

      // ==========================
      // ON DUTY TODAY
      // ==========================

      const onDutyToday =
        await db.Attendance.count({

          where: {

            date: formattedDate,

            clock_in: {
              [Op.ne]: null
            },

            clock_out: null

          }

        });

      // ==========================
      // ON LEAVE
      // ==========================

      const onLeave =
        await db.LeaveRequest.count({

          where: {

            finalStatus: 'approved',

            startDate: {
              [Op.lte]:
                formattedDate
            },

            endDate: {
              [Op.gte]:
                formattedDate
            }

          }

        });

      // ==========================
      // PENDING REQUESTS
      // ==========================

      const pendingRequests =
        await db.LeaveRequest.count({

          where: {
            finalStatus: 'pending'
          }

        });

      // ==========================
      // RESPONSE
      // ==========================

      res.status(200).send({

        totalEmployees,

        onDutyToday,

        onLeave,

        pendingRequests

      });

    } catch (error) {

      console.error(error);

      res.status(500).send({

        message: error.message

      });

    }

  };
