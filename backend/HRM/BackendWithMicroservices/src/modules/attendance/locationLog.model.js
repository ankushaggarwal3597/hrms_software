const { DataTypes } = require('sequelize')
const sequelize = require('../../config/db.config')

const LocationLog = sequelize.define('LocationLog', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },

    //  added later 
    employeeId: {
        type: DataTypes.STRING,
        allowNull: false,
        references: {
            model: 'employees',
            key: 'id'
        }
    },
    latitude: {
        type: DataTypes.DECIMAL(10, 8),
        allowNull: false
    },
    longitude: {
        type: DataTypes.DECIMAL(11, 8),
        allowNull: false
    },
    timestamp: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'location_logs',   // previous LocationLog
    timestamps: false
})

module.exports = LocationLog;