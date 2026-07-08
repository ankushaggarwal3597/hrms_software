const { DataTypes } = require('sequelize')
const sequelize = require('../../config/db.config')
const { describe } = require('pm2')


const JobRole = sequelize.define('JobRole', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true // prevents duplicates 
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    }
},{
    tableName: 'job_roles',
    timestamps: true
})

module.exports = JobRole