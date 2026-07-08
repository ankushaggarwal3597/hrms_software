const db = require('../../models');
exports.resetDevice =
async (req,res)=>{

 const employee =
   await db.Employee.findByPk(
     req.params.employeeId
   );

 employee.device_id = null;

 employee.device_brand = null;

 employee.device_model = null;

 employee.device_os = null;

 employee.device_registered = false;

 await employee.save();

 res.json({
   success:true
 });

};
exports.getAllDevices = async (req, res) => {
  try {

    const employees =
      await db.Employee.findAll({
        attributes: [
          'id',
          'first_name',
          'last_name',
          'role',
          'device_registered',
          'device_brand',
          'device_model',
          'device_os',
          'device_registered_at'
        ]
      });

    res.json({
      success: true,
      data: employees
    });

  } catch (error) {

    res.status(500).json({
      message: error.message
    });

  }
};
exports.registerDevice =
async (req,res)=>{

 try{

  const employeeId =
    req.userId;

  const {
    deviceId,
    brand,
    model,
    os
  } = req.body;

  const employee =
    await db.Employee.findByPk(
      employeeId
    );

  if(!employee){

    return res.status(404).json({
      message:'Employee not found'
    });

  }

  // First time registration

  if(!employee.device_id){

    employee.device_id =
      deviceId;

    employee.device_brand =
      brand;

    employee.device_model =
      model;

    employee.device_os =
      os;

    employee.device_registered =
      true;

    employee.device_registered_at =
      new Date();

    await employee.save();

    return res.json({

      success:true,

      firstRegistration:true,

      message:
        'Device registered'

    });

  }

  return res.json({

    success:true,

    firstRegistration:false,

    message:
      'Device already registered'

  });

 }
 catch(error){

  return res.status(500).json({
    message:error.message
  });

 }

};