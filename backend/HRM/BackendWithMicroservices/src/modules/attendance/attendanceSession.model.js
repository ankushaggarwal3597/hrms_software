module.exports = (sequelize, DataTypes) => {

  const AttendanceSession =
    sequelize.define(
      'AttendanceSession',
      {

        id: {
          type: DataTypes.INTEGER,
          primaryKey: true,
          autoIncrement: true
        },

        clock_in: {
          type: DataTypes.DATE,
          allowNull: false
        },

        clock_out: {
          type: DataTypes.DATE,
          allowNull: true
        },

        worked_seconds: {
          type: DataTypes.INTEGER,
          defaultValue: 0
        }

      },
      {
        tableName: 'attendance_sessions'
      }
    );

  return AttendanceSession;
};