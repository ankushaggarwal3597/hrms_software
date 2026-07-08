const { DataTypes } = require('sequelize');

const sequelize =
  require('../../config/db.config');

const Task = sequelize.define('Tasks', {

  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },

  description: {
    type: DataTypes.TEXT,
  },

  deadline: {
    type: DataTypes.DATEONLY,
  },

  priority: {
    type: DataTypes.ENUM(
      'low',
      'medium',
      'high'
    ),
    defaultValue: 'medium',
  },

  status: {
    type: DataTypes.ENUM(
      'todo',
      'in-progress',
      'done'
    ),
    defaultValue: 'todo',
  },

  assignedTo: {
    type: DataTypes.STRING,
    allowNull: false,
  },

  assignedBy: {
    type: DataTypes.STRING,
    allowNull: false,
  },

});

module.exports = Task;