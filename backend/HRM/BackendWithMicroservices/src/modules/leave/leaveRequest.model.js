const { DataTypes} = require('sequelize')
const sequelize = require('../../config/db.config');
const { LeaveType } = require('../../models');
const { request } = require('express');

const LeaveRequest = sequelize.define('leaverequest', {
    id:{
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    employeeId:{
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
        references: {
            model: LeaveType,
            key: 'id'
        }
    },
    startDate:{
        type: DataTypes.DATEONLY,
        allowNull: false    
    },
    endDate:{
        type: DataTypes.DATEONLY,
        allowNull: false    
    },
    reason:{
        type: DataTypes.TEXT,
        allowNull: false
    },
    managerApproval: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        defaultValue: 'pending'
    },
    hrApproval: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        defaultValue: 'pending'
    },
    finalStatus:{
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        defaultValue: 'pending'
    }
},{
    tableName: 'leaverequest',
    timestamps: true,
    hooks: {
        beforeSave: (request, options) => {
            const { managerApproval, hrApproval} = request;

            if (managerApproval === 'rejected' || hrApproval == 'rejected' ) {
                request.finalStatus = 'rejected';
            } else if (managerApproval === 'approved' || hrApproval === 'approved') {
                request.finalStatus = 'approved';
            } else {
                request.finalStatus = 'pending';
            }
        }
    }
})

module.exports = LeaveRequest;