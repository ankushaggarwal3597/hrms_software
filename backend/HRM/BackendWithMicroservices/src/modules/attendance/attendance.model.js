const { DataTypes } = require('sequelize');

const sequelize =
  require('../../config/db.config');

const Attendance =
  sequelize.define(
    'Attendance',
    {

      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },

      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },

      clock_in: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      clock_out: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      status: {
        type: DataTypes.ENUM(
          'present',
          'absent',
          'on-leave',
          'holiday',
          'duty-on',
          'duty-off',
          'work-from-home',
          'full-day',
          'half-day',
          'short-fall'
        ),

        allowNull: false,

        defaultValue: 'absent',
      },

      // ===========================
      // LATE MINUTES
      // ===========================
      late_minutes: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 0,
      },

      // ===========================
      // IS LATE
      // ===========================
      is_late: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
      },

      // ===========================
      // WORKING HOURS
      // ===========================
      working_hours: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: true,
        defaultValue: 0.00,
      },
      last_clock_in: {
        type: DataTypes.DATE,
        allowNull: true
      },

      last_clock_out: {
        type: DataTypes.DATE,
        allowNull: true
      },

      total_work_seconds: {
        type: DataTypes.INTEGER,
        defaultValue: 0
      },

      total_break_seconds: {
        type: DataTypes.INTEGER,
        defaultValue: 0
      },

      is_clocked_in: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
      },
      total_sessions: {
        type: DataTypes.INTEGER,
        defaultValue: 0
      },

      break_count: {
        type: DataTypes.INTEGER,
        defaultValue: 0
      },

      overtime_seconds: {
        type: DataTypes.INTEGER,
        defaultValue: 0
      },

      current_status: {
        type: DataTypes.ENUM(
          'working',
          'break',
          'off-duty'
        ),
        defaultValue: 'off-duty'
      },
    },
    {

      tableName: 'attendance',

      timestamps: true,

    }
  );

module.exports = Attendance;