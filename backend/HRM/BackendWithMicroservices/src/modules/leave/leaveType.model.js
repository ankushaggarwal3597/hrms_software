const { DataTypes} = require('sequelize');
const sequelize = require('../../config/db.config');

const LeaveType = sequelize.define('LeaveType', {
    id:{
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    name:{
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    requiresManager:{
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    requiresHR:{
        type: DataTypes.BOOLEAN,
        defaultValue:true
    }
    // leave_type:{
    //     type: DataTypes.ENUM('sick', 'casual', 'earned', 'maternity', 'paternity', 'study', 'bereavement'),
    //     allowNull: false
    // },
},{
    tableName: 'LeaveType'
})

module.exports = LeaveType;