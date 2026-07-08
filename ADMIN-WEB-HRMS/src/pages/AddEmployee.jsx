import EmployeeForm from "../components/EmployeeForm";

export default function AddEmployee() {
  return (
    <div className="employee-page">
      <div className="employee-header">
        <h4>HUMAN RESOURCES</h4>
        <h1>New Employee</h1>
      </div>

      <EmployeeForm />
    </div>
  );
}