const fs = require('fs');

const db = require('../../models');

const Employee = db.Employee;
const Document = db.Document;
const calculateProfileCompletion = require('../../utils/profileCompletion');
const asyncHandler =
  require('../../utils/asyncHandler');

const {
  successResponse,
  errorResponse,
} = require('../../utils/apiResponse');
const DOCUMENT_LIMITS = {
  pan_card: 2 * 1024 * 1024,
  aadhaar_card: 2 * 1024 * 1024,
  passport_photo: 1 * 1024 * 1024,
  resume: 5 * 1024 * 1024,
  tenth_marksheet: 5 * 1024 * 1024,
  twelfth_marksheet: 5 * 1024 * 1024,
  graduation_degree: 5 * 1024 * 1024,
  offer_letter: 5 * 1024 * 1024,
  bank_proof: 2 * 1024 * 1024,
};

// ======================================================
// GET MY PROFILE
// ======================================================

exports.getMyProfile = asyncHandler(
  async (req, res) => {

    const employee =
      await Employee.findByPk(req.userId, {

        include: [

          {
            model: db.Department,
            attributes: ['name'],
          },

          {
            model: db.JobRole,
            attributes: ['title'],
          },

          {
            model: db.Shift,
          },

          {
            model: Employee,
            as: 'manager',
            attributes: [
              'id',
              'first_name',
              'last_name',
            ],
          },

          {
            model: Document,
            attributes: [
              'id',
              'title',
              'file_url',
              'doc_type'
            ]
          }

        ],

      });

    if (!employee) {

      return errorResponse(
        res,
        'Profile not found',
        404
      );

    }

    const completion =
      calculateProfileCompletion(
        employee
      );

    const documentCount =
      employee.Documents
        ? employee.Documents.length
        : 0;

    return successResponse(
      res,
      {
        ...employee.toJSON(),

        profileCompletion:
          completion,

        documentCount:
          documentCount

      },
      'Profile fetched successfully'
    );

  }
);


// ======================================================
// GET ALL EMPLOYEES
// ======================================================

exports.getAllEmployees = asyncHandler(
  async (req, res) => {

    const userId = req.userId;

    const userRole = req.userRole;

    const currentUser =
      await Employee.findByPk(userId);

    filter = {
      isActive: true
    };

    if (
      userRole === 'hr' ||
      userRole === 'admin'
    ) {

      filter = {
        isActive: true
      };

    }

    else if (userRole === 'manager') {

      filter = {
        manager_id: userId,
        isActive: true
      };

    }

    else {

      if (!currentUser.departmentId) {

        return errorResponse(
          res,
          'No department assigned',
          400
        );

      }

      filter = {
        departmentId: currentUser.departmentId,
        isActive: true
      };

    }

    const employees =
      await Employee.findAll({

        where: filter,

        include: [

          {
            model: db.Department,
            attributes: ['name'],
          },

          {
            model: db.JobRole,
            attributes: ['title'],
          },
          {
            model: Employee,
            as: 'manager',
            attributes: ['id', 'first_name', 'last_name'],
            required: false,
          },

        ],

        attributes: [
          'id',
          'first_name',
          'last_name',
          'email',
          'role',
          'profile_image',
          'phone',
          'createdAt',
          'manager_id',
        ],

      });

    return successResponse(
      res,
      employees,
      'Employees fetched successfully'
    );
  }
);
exports.getExEmployees =
  asyncHandler(async (req, res) => {

    const employees =
      await Employee.findAll({

        where: {
          isActive: false
        }

      });

    return successResponse(
      res,
      employees,
      'Ex employees fetched'
    );

  });


// ======================================================
// GET SINGLE EMPLOYEE PROFILE
// ======================================================

// ======================================================
// GET SINGLE EMPLOYEE PROFILE
// ======================================================

exports.getEmployeeProfile = asyncHandler(
  async (req, res) => {

    const { id } = req.params;

    const requestingUserRole =
      req.userRole;

    const requestingUserId =
      req.userId;

    // ==========================================
    // FIND TARGET EMPLOYEE
    // ==========================================

    const targetEmployee =
      await Employee.findByPk(id);

    if (!targetEmployee) {

      return errorResponse(
        res,
        'Employee not found',
        404
      );

    }

    // ==========================================
    // ACCESS CONTROL
    // ==========================================

    const isHRorAdmin =
      requestingUserRole === 'hr' ||
      requestingUserRole === 'admin';

    const isSelf =
      requestingUserId === id;

    const isManagerOfEmployee =
      targetEmployee.manager_id === requestingUserId;

    if (
      !isHRorAdmin &&
      !isSelf &&
      !isManagerOfEmployee
    ) {

      return errorResponse(
        res,
        'Access denied',
        403
      );

    }

    // ==========================================
    // FETCH FULL PROFILE
    // ==========================================

    const employee =
      await Employee.findByPk(id, {

        include: [

          {
            model: db.Department,
            attributes: ['name'],
          },

          {
            model: Document,
            attributes: [
              'id',
              'title',
              'fileUrl',
              'documentType',
            ],
          },

          {
            model: db.JobRole,
            attributes: ['title'],
          },

          {
            model: db.Shift,
          },

          {
            model: Employee,
            as: 'manager',
            attributes: [
              'id',
              'first_name',
              'last_name',
            ],
          },

        ],

      });

    return successResponse(
      res,
      employee,
      'Employee profile fetched successfully'
    );

  }
);
exports.getMyDocuments =
  asyncHandler(
    async (req, res) => {

      const docs =
        await Document.findAll({

          where: {
            employeeId:
              req.userId
          }

        });

      return successResponse(
        res,
        docs,
        'Documents fetched'
      );

    });

// ======================================================
// UPDATE EMPLOYEE PROFILE
// ======================================================

exports.deactivateEmployee = asyncHandler(
  async (req, res) => {

    const { id } = req.params;

    const employee =
      await Employee.findByPk(id);

    if (!employee) {

      return errorResponse(
        res,
        'Employee not found',
        404
      );

    }

    employee.isActive = false;

    employee.employmentStatus =
      'terminated';

    employee.exitDate =
      new Date();

    await employee.save();

    return successResponse(
      res,
      employee,
      'Employee deactivated successfully'
    );

  }
);
exports.updateEmployeeProfile = asyncHandler(
  async (req, res) => {

    const { id } = req.params;

    const {
      departmentId,
      role,
      shiftId,
      manager_id,
      phone,
      address,
      profile_image, // ✅ destructured correctly
    } = req.body;

    const employee =
      await Employee.findByPk(id);

    if (!employee) {

      return errorResponse(
        res,
        'Employee not found',
        404
      );

    }

    if (departmentId)
      employee.departmentId =
        departmentId;

    if (role)
      employee.role = role;

    if (shiftId)
      employee.shiftId = shiftId;

    if (manager_id)
      employee.manager_id =
        manager_id;

    if (phone)
      employee.phone = phone;

    if (address)
      employee.address = address;

    if (profile_image)
      employee.profile_image = profile_image; // ✅ fixed: was profileImage = profileImage

    await employee.save();

    return successResponse(
      res,
      employee,
      'Employee updated successfully'
    );

  }

);


// ======================================================
// UPLOAD DOCUMENT
// ======================================================

exports.uploadDocument = asyncHandler(
  async (req, res) => {

    if (!req.file) {

      return errorResponse(
        res,
        'No file uploaded',
        400
      );

    }

    const {
      title,
      documentType,
    } = req.body;

    const targetEmployeeId =
      req.body.employeeId ||
      req.userId;

    const existingDoc =
      await Document.findOne({

        where: {
          employeeId:
            targetEmployeeId,

          title,

          documentType,
        },

      });

    if (existingDoc) {

      fs.unlinkSync(req.file.path);

      return errorResponse(
        res,
        'Document already exists',
        400
      );

    }

    const newDoc =
      await Document.create({

        employeeId:
          targetEmployeeId,

        title,

        documentType,

        fileUrl:
          req.file.path.replace(/\\/g, '/'),

      });

    return successResponse(
      res,
      {
        document: newDoc,

        downloadUrl:
          `http://localhost:5000/${newDoc.fileUrl}`,
      },

      'Document uploaded successfully',

      201
    );

  }
);
exports.uploadEmployeeDocument =
  asyncHandler(async (req, res) => {

    if (!req.file) {

      return errorResponse(
        res,
        'File required',
        400
      );

    }

    const { documentCode } =
      req.body;
    const limit =
      DOCUMENT_LIMITS[
      documentCode
      ];

    if (
      limit &&
      req.file.size > limit
    ) {

      fs.unlinkSync(
        req.file.path
      );

      return errorResponse(
        res,
        `File size exceeds ${limit / (1024 * 1024)
        } MB`,
        400
      );

    }

    if (!documentCode) {

      return errorResponse(
        res,
        'documentCode required',
        400
      );

    }

    const existing =
      await Document.findOne({

        where: {
          employeeId: req.userId,
          document_code:
            documentCode
        }

      });

    const fileUrl =
      req.file.path
        .replace(/\\/g, '/');

    if (existing) {

      existing.file_url =
        fileUrl;

      existing.verification_status =
        'pending';

      await existing.save();

      return successResponse(
        res,
        existing,
        'Document replaced'
      );

    }

    const document =
      await Document.create({

        employeeId: req.userId,

        title: documentCode,

        file_url: fileUrl,

        document_code:
          documentCode

      });

    return successResponse(
      res,
      document,
      'Document uploaded',
      201
    );

  });

// ======================================================
// GET EMPLOYEE BY ID
// ======================================================
exports.getDocumentChecklist =
  asyncHandler(async (req, res) => {

    const docs =
      await Document.findAll({

        where: {
          employeeId:
            req.userId
        }

      });

    const uploaded = {};

    docs.forEach(doc => {

      uploaded[
        doc.document_code
      ] = {

        uploaded: true,

        status:
          doc.verification_status,

        file:
          doc.file_url

      };

    });

    return successResponse(
      res,
      uploaded,
      'Checklist fetched'
    );

  });
exports.verifyDocument =
  asyncHandler(async (req, res) => {

    const doc =
      await Document.findByPk(
        req.params.id
      );

    if (!doc) {

      return errorResponse(
        res,
        'Document not found',
        404
      );

    }

    doc.verification_status =
      'verified';

    await doc.save();

    return successResponse(
      res,
      doc,
      'Verified'
    );

  });
exports.getEmployeeById = asyncHandler(
  async (req, res) => {

    const employee =
      await Employee.findByPk(
        req.params.id
      );

    if (!employee) {

      return errorResponse(
        res,
        'Employee not found',
        404
      );

    }

    return successResponse(
      res,
      employee,
      'Employee fetched successfully'
    );

  }
);


// ======================================================
// ASSIGN MANAGER
// ======================================================

exports.assignManager = asyncHandler(
  async (req, res) => {

    const { id } = req.params;

    const { managerId } = req.body;

    if (!managerId) {

      return errorResponse(
        res,
        'managerId is required',
        400
      );

    }

    const employee =
      await Employee.findByPk(id);

    if (!employee) {

      return errorResponse(
        res,
        'Employee not found',
        404
      );

    }

    const manager =
      await Employee.findByPk(
        managerId
      );

    if (!manager) {

      return errorResponse(
        res,
        'Manager not found',
        404
      );

    }

    if (
      manager.role !== 'manager' &&
      manager.role !== 'hr'
    ) {

      return errorResponse(
        res,
        'Invalid manager role',
        400
      );

    }

    employee.manager_id =
      managerId;

    await employee.save();

    return successResponse(
      res,
      employee,
      'Manager assigned successfully'
    );

  }
);


// ======================================================
// UPLOAD PROFILE PHOTO
// ======================================================

exports.uploadProfilePhoto = asyncHandler(
  async (req, res) => {

    console.log('upload-photo hit');
    console.log('req.file:', req.file);

    if (!req.file) {
      return errorResponse(res, 'No file uploaded', 400);
    }

    const employee = await Employee.findByPk(req.userId);

    if (!employee) {
      return errorResponse(res, 'Employee not found', 404);
    }

    // Delete old photo from disk if exists
    if (employee.profile_image) {
      const oldRelative = employee.profile_image.replace(/^https?:\/\/[^/]+\//, '');
      const oldPath = require('path').join(__dirname, '../../../', oldRelative);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    // Build public URL
    const imageUrl = `http://${req.get('host')}/uploads/profiles/${req.file.filename}`;

    employee.profile_image = imageUrl;
    await employee.save();

    return successResponse(
      res,
      { imageUrl },
      'Profile photo updated successfully'
    );
  }
);