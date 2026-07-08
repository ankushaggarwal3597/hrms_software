const sequelize = require('../../config/db.config');
const { DataTypes } = require('sequelize');

const OfficeSettings = sequelize.define(
  'OfficeSettings',
  {
    lat: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },

    lng: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },

    radius: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 100,
    },

    lateGraceTime: {
      type: DataTypes.STRING,
      defaultValue: '09:30',
    },
  },
  {
    tableName: 'office_settings',
    timestamps: true,
  }
);

module.exports = OfficeSettings;