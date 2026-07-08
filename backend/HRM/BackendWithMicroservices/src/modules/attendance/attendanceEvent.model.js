module.exports = (sequelize, DataTypes) => {

    const AttendanceEvent =
        sequelize.define(
            'AttendanceEvent',
            {
                employeeId: {
                    type: DataTypes.STRING,
                    allowNull: false,
                },
                attendanceId: {
                    type: DataTypes.INTEGER,
                    allowNull: false,
                },
                eventType: {
                    type: DataTypes.ENUM(
                        'CLOCK_IN',
                        'CLOCK_OUT'
                    ),
                    allowNull: false,
                },
            }
        );

    return AttendanceEvent;
};