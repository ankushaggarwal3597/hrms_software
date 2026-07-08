const { DataTypes } = require('sequelize')
const sequelize = require('../../config/db.config')

const Department = sequelize.define('Department', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    head_of_department_id: {
        type: DataTypes.STRING,
        allowNull: true,

    }
},{
    tableName: 'departments'
})

module.exports = Department;