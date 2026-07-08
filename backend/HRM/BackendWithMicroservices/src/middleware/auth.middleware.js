const admin = require('../config/firebase.config');

const db = require('../models');

// ================= VERIFY TOKEN =================

const verifyToken = async (req, res, next) => {

  try {

    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        message: 'Authorization header missing',
      });
    }

    const token = authHeader.split('Bearer ')[1];

    if (!token) {
      return res.status(401).json({
        message: 'Token missing',
      });
    }

    // verify firebase token
    const decodedToken =
      await admin.auth().verifyIdToken(token);

    // get employee from DB
    const employee =
      await db.Employee.findByPk(decodedToken.uid);
    if (
      employee &&
      !employee.isActive
    ) {

      return res.status(403).json({

        message:
          'Your account has been deactivated. Contact HR.'

      });

    }

    if (!employee) {
      return res.status(404).json({
        message: 'Employee profile not found',
      });
    }

    // attach request data
    req.user = employee;

    req.userId = employee.id;

    req.userRole = employee.role;

    next();

  } catch (error) {

    console.error('Auth Middleware Error:', error);

    return res.status(403).json({
      message: 'Invalid or expired token',
    });

  }

};

// ================= ROLE CHECKERS =================

const allowRoles = (...roles) => {

  return (req, res, next) => {

    if (!roles.includes(req.userRole)) {

      return res.status(403).json({
        message: 'Access denied',
      });

    }

    next();

  };

};

// shortcuts
const isHR = allowRoles('hr', 'admin');

const isManager = allowRoles('manager');

module.exports = {
  verifyToken,
  allowRoles,
  isHR,
  isManager,
};