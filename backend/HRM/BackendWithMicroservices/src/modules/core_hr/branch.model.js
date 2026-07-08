const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db.config');

const Branch = sequelize.define('Branch', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },

  address: {
    type: DataTypes.TEXT,
    allowNull: true,
  },

  latitude: {
    type: DataTypes.DECIMAL(10, 8),
    allowNull: false,
  },

  longitude: {
    type: DataTypes.DECIMAL(11, 8),
    allowNull: false,
  },

  radius: {
    type: DataTypes.INTEGER,
    defaultValue: 100,
  },
}, {
  tableName: 'branches',
  timestamps: true,
});

module.exports = Branch;