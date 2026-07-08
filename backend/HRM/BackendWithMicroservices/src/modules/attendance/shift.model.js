const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db.config');

const Shift = sequelize.define('Shift', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    startTime: {
        type: DataTypes.TIME,
        allowNull: false
    },
    endTime: {
        type: DataTypes.TIME,
        allowNull: false
    },
    lateGraceTime: {
        type: DataTypes.INTEGER,
        defaultValue: 15
    }
}, {
    timestamps: false,
})

module.exports = Shift;