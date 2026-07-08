const db = require('../../models');

const Employee = db.Employee;

const Attendance = db.Attendance;

const { Op } = require('sequelize');

// ==========================================
// GET MANAGER TEAM
// ==========================================

exports.getMyTeam = async (req, res) => {

  try {

    const managerId = req.userId;

    // ======================================
    // GET TODAY DATE
    // ======================================

    const today = new Date();

    const yyyy = today.getFullYear();

    const mm = String(
      today.getMonth() + 1
    ).padStart(2, '0');

    const dd = String(
      today.getDate()
    ).padStart(2, '0');

    const formattedDate =
      `${yyyy}-${mm}-${dd}`;

    // ======================================
    // GET TEAM MEMBERS
    // ======================================

    const employees =
      await Employee.findAll({

        where: {
          manager_id: managerId
        },

        attributes: [
          'id',
          'first_name',
          'last_name',
          'role'
        ]

      });

    // ======================================
    // ATTACH TODAY STATUS
    // ======================================

    const members = await Promise.all(

      employees.map(async (emp) => {

        const attendance =
          await Attendance.findOne({

            where: {
              employeeId: emp.id,
              date: formattedDate
            },

            order: [['createdAt', 'DESC']]

          });

        let status = 'absent';

        if (attendance) {

          if (
            attendance.status === 'on-leave'
          ) {

            status = 'leave';

          } else {

            status =
              attendance.clock_in
                ? 'present'
                : 'absent';

          }

        }

        return {

          id: emp.id,

          first_name: emp.first_name,

          last_name: emp.last_name,

          role: emp.role,

          status

        };

      })

    );

    return res.status(200).json({

      success: true,

      members

    });

  } catch (error) {

    console.error(error);

    return res.status(500).json({

      success: false,

      message: error.message

    });

  }

};