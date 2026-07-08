const db = require('../../models');
const { Op } = require('sequelize');

exports.getAdminDashboard =
async (req, res) => {

  try {

    const today =
      new Date()
        .toISOString()
        .split('T')[0];

    const totalEmployees =
      await db.Employee.count({
        where: {
          isActive: true
        }
      });

    const totalHRs =
      await db.Employee.count({
        where: {
          role: 'hr',
          isActive: true
        }
      });

    const totalManagers =
      await db.Employee.count({
        where: {
          role: 'manager',
          isActive: true
        }
      });

    const presentToday =
      await db.Attendance.count({
        where: {
          date: today,
          status: {
            [Op.in]: [
              'present',
              'full-day',
              'half-day'
            ]
          }
        }
      });

    const absentToday =
      Math.max(
        totalEmployees - presentToday,
        0
      );

    const pendingLeaves =
      await db.LeaveRequest.count({
        where: {
          finalStatus: 'pending'
        }
      });

    const totalDevices =
      await db.Employee.count({
        where: {
          device_registered: true
        }
      });

    return res.status(200).json({
      totalEmployees,
      totalHRs,
      totalManagers,
      presentToday,
      absentToday,
      pendingLeaves,
      totalDevices
    });

  } catch (error) {

    return res.status(500).json({
      message: error.message
    });

  }

};