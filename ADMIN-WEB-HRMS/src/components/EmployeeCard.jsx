import {
  FaUserTie,
  FaEdit,
} from "react-icons/fa";

export default function EmployeeCard({
  employee,
}) {
  return (
    <div className="employee-row">
      <div>
        <h2>
          {employee.first_name}
          {" "}
          {employee.last_name}
        </h2>

        <p className="role">
          {employee.role.toUpperCase()}
        </p>

        <div
          className={
            employee.manager
              ? "manager-tag green"
              : "manager-tag red"
          }
        >
          <FaUserTie />

          {employee.manager
            ? `Manager: ${employee.manager.first_name}`
            : "Manager: Unassigned"}
        </div>
      </div>

      <button
        className="edit-btn"
      >
        <FaEdit />
      </button>
    </div>
  );
}