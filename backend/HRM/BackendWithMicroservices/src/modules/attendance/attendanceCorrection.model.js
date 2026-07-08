const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db.config');

const AttendanceCorrection =
  sequelize.define(
    'AttendanceCorrection',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },

      attendanceId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },

      employeeId: {
        type: DataTypes.STRING,
        allowNull: false
      },

      attendanceDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },

      currentClockIn: {
        type: DataTypes.DATE
      },

      currentClockOut: {
        type: DataTypes.DATE
      },

      requestedClockIn: {
        type: DataTypes.DATE
      },

      requestedClockOut: {
        type: DataTypes.DATE
      },

      reason: {
        type: DataTypes.TEXT,
        allowNull: false
      },

      status: {
        type: DataTypes.ENUM(
          'pending',
          'approved',
          'rejected'
        ),
        defaultValue: 'pending'
      },

      reviewedBy: {
        type: DataTypes.STRING
      },

      reviewRemarks: {
        type: DataTypes.TEXT
      },

      reviewedAt: {
        type: DataTypes.DATE
      }
    },
    {
      tableName:
        'attendance_corrections'
    }
  );

module.exports =
  AttendanceCorrection;