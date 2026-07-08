module.exports =
function calculateProfileCompletion(
  employee
) {

  let score = 0;

  const fields = [

    employee.first_name,
    employee.last_name,
    employee.email,
    employee.phone,
    employee.address,
    employee.profile_image,
    employee.departmentId,
    employee.jobRoleId,
    employee.manager_id,
    employee.shiftId

  ];

  fields.forEach(field => {

    if (
      field !== null &&
      field !== undefined &&
      field !== ''
    ) {
      score += 10;
    }

  });

  return score;
};