const { DataTypes} = require('sequelize')
const sequelize = require('../../config/db.config')

const LeaveBalance = sequelize.define('LeaveBalance',{
    id:{
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    employeeId: {
        type: DataTypes.STRING,
        allowNull: false,
        references:{
            model: 'employees',
            key: 'id'
        }
    },
    leaveTypeId:{
        type: DataTypes.INTEGER,
        allowNull: false,
        references:{
            model: 'LeaveType',
            key: 'id'
        }
    },
    total_leaves:{
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    used_leaves:{
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    remaining_leaves:{
        type: DataTypes.INTEGER,
        allowNull: false
    }
},{
    tableName: 'leave_balance',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: [ 'employeeId', 'leaveTypeId' ]
        }
    ]
})

module.exports = LeaveBalance;