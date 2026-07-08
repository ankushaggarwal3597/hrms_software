const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db.config');

const Employee = sequelize.define('Employee', {
    id: {
        type: DataTypes.STRING,
        primaryKey: true
    },

    first_name: {
        type: DataTypes.STRING,
        allowNull: false
    },

    last_name: {
        type: DataTypes.STRING,
        allowNull: false
    },

    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },

    phone: {
        type: DataTypes.STRING,
        allowNull: true
    },

    address: {
        type: DataTypes.TEXT,
        allowNull: true
    },

    profile_image: {
        type: DataTypes.TEXT,
        allowNull: true
    },

    role: {
        type: DataTypes.ENUM('admin', 'manager', 'employee', 'hr'),
        defaultValue: 'employee'
    },

    datetime_created: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },

    isLocationTrackingEnabled: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },

    // Department
    departmentId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },

    // Reporting Manager
    manager_id: {
        type: DataTypes.STRING,
        allowNull: true
    },

    // Shift
    shiftId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },

    // Job Role
    jobRoleId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },

    // Branch
    branchId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },

    // Employee Status
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },

    employmentStatus: {
        type: DataTypes.ENUM(
            'active',
            'resigned',
            'terminated',
            'retired'
        ),
        defaultValue: 'active'
    },

    exitDate: {
        type: DataTypes.DATE,
        allowNull: true
    },

    exitReason: {
        type: DataTypes.TEXT,
        allowNull: true
    },

    // Device Information
    device_id: {
        type: DataTypes.STRING,
        allowNull: true
    },

    device_brand: {
        type: DataTypes.STRING(100),
        allowNull: true
    },

    device_model: {
        type: DataTypes.STRING(100),
        allowNull: true
    },

    device_os: {
        type: DataTypes.STRING(100),
        allowNull: true
    },

    device_registered: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },

    device_registered_at: {
        type: DataTypes.DATE,
        allowNull: true
    }

}, {
    tableName: 'employees',
    timestamps: true
});

module.exports = Employee;