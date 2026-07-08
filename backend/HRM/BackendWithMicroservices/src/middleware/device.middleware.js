const db = require('../models');

exports.verifyDevice =
async (req,res,next)=>{

 try{

  const employee =
    await db.Employee.findByPk(
      req.userId
    );

  if(!employee){

    return res.status(404).json({
      message:'Employee not found'
    });

  }

  const currentDeviceId =
    req.headers['x-device-id'];

  if(!currentDeviceId){

    return res.status(403).json({
      message:'Device missing'
    });

  }

  if(
    employee.device_registered &&
    employee.device_id !==
    currentDeviceId
  ){

    return res.status(403).json({

      code:
        'DEVICE_MISMATCH',

      message:
        'This account is registered on another device'

    });

  }

  next();

 }
 catch(error){

  return res.status(500).json({
    message:error.message
  });

 }

};