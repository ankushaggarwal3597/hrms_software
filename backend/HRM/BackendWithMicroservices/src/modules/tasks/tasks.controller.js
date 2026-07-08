const db = require('../../models');

const Task = db.Task;
const Employee = db.Employee;

const { Op } = require('sequelize');

// ======================================
// CREATE TASK
// ======================================

exports.createTask = async (req, res) => {

  try {

    const assignedBy = req.userId;

    const {
      title,
      description,
      deadline,
      priority,
      assignedToId
    } = req.body;

    // ================================
    // VALIDATE EMPLOYEE
    // ================================

    const employee =
      await Employee.findByPk(
        assignedToId
      );

    if (!employee) {

      return res.status(404).json({

        success: false,
        message: 'Employee not found'

      });

    }

    // ================================
    // MANAGER SECURITY
    // ================================

    if (req.userRole === 'manager') {

      if (
        employee.manager_id !== req.userId
      ) {

        return res.status(403).json({

          success: false,
          message:
            'Managers can only assign tasks to their team'

        });

      }

    }

    // ================================
    // CREATE TASK
    // ================================

    const task = await Task.create({

      title,
      description,
      deadline,
      priority,

      assignedTo: assignedToId,
      assignedBy,

      status: 'todo'

    });

    return res.status(201).json({

      success: true,
      message:
        'Task assigned successfully',

      task

    });
  } catch (error) {

    console.error(error);

    return res.status(500).json({

      success: false,
      message: error.message

    });

  }
};

// ======================================
// GET MY TASKS
// ======================================

exports.getMyTasks = async (req, res) => {

  try {
    const userId = req.userId;

    const tasks =
      await Task.findAll({

        where: {
          assignedTo: userId
        },

        include: [

          {
            model: Employee,
            as: 'Creator',

            attributes: [
              'id',
              'first_name',
              'last_name',
              'role',
              'profile_image'
            ]
          },

          {
            model: Employee,
            as: 'Assignee',

            attributes: [
              'id',
              'first_name',
              'last_name',
              'role',
              'profile_image'
            ]
          }

        ],

        order: [
          ['createdAt', 'DESC']
        ]

      });

    return res.status(200).json({

      success: true,
      tasks

    });

  } catch (error) {

    console.error(error);

    return res.status(500).json({

      success: false,
      message: error.message

    });

  }

};

// ======================================
// GET TASKS ASSIGNED BY ME
// ======================================

exports.getAssignedTasks =
  async (req, res) => {

    try {

      const userId = req.userId;

      const tasks =
        await Task.findAll({

          where: {
            assignedBy: userId
          },

          include: [

            {
              model: Employee,
              as: 'Creator',

              attributes: [
                'id',
                'first_name',
                'last_name',
                'role',
                'profile_image'
              ]
            },

            {
              model: Employee,
              as: 'Assignee',

              attributes: [
                'id',
                'first_name',
                'last_name',
                'role',
                'profile_image'
              ]
            }

          ],

          order: [
            ['createdAt', 'DESC']
          ]

        });

      return res.status(200).json({

        success: true,
        tasks

      });

    } catch (error) {

      console.error(error);

      return res.status(500).json({

        success: false,
        message: error.message

      });

    }
  };

// ======================================
// HR / ADMIN ALL TASKS
// ======================================

exports.getAllTasks =
  async (req, res) => {
    try {

      const {
        status,
        priority,
        employee
      } = req.query;

      const whereClause = {};

      if (status) {
        whereClause.status = status;
      }

      if (priority) {
        whereClause.priority = priority;
      }

      if (employee) {
        whereClause.assignedTo =
          employee;
      }

      const tasks =
        await Task.findAll({

          where: whereClause,

          include: [

            {
              model: Employee,
              as: 'Creator',

              attributes: [
                'id',
                'first_name',
                'last_name',
                'role'
              ]
            },

            {
              model: Employee,
              as: 'Assignee',

              attributes: [
                'id',
                'first_name',
                'last_name',
                'role'
              ]
            }

          ],

          order: [
            ['createdAt', 'DESC']
          ]

        });

      return res.status(200).json({

        success: true,
        tasks

      });

    } catch (error) {

      console.error(error);

      return res.status(500).json({

        success: false,
        message: error.message

      });

    }
  };

// ======================================
// UPDATE TASK STATUS
// ======================================

exports.updateTaskStatus =
  async (req, res) => {
    try {

      const userId = req.userId;

      const { id } = req.params;

      const { status } = req.body;

      const task =
        await Task.findByPk(id);

      if (!task) {

        return res.status(404).json({

          success: false,
          message: 'Task not found'

        });

      }

      // only assignee can update

      if (
        task.assignedTo !== userId
      ) {

        return res.status(403).json({

          success: false,
          message: 'Access denied'

        });

      }

      task.status = status;

      await task.save();

      return res.status(200).json({

        success: true,
        message:
          'Task updated successfully',

        task

      });

    } catch (error) {

      console.error(error);

      return res.status(500).json({

        success: false,
        message: error.message

      });

    }

  };
