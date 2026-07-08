const{ DataTypes } = require('sequelize');
const sequelize = require('../../config/db.config');

const Holiday = sequelize.define('Holiday', {
    id:{
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    date:{
        type: DataTypes.DATEONLY,
        allowNull: false,
        unique: true
    },
    name:{
        type: DataTypes.STRING,
        allowNull: false
    },
    isOptional: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
},{
    tableName: 'holidays',
    timestamps: true
})
module.exports = Holiday;