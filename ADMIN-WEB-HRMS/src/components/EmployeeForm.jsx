import { useState } from "react";

export default function EmployeeForm() {
  const [role, setRole] =
    useState("employee");

  return (
    <div className="employee-card">
      <h2>Personal Information</h2>

      <div className="form-row">
        <div>
          <label>First Name</label>

          <input
            placeholder="John"
          />
        </div>

        <div>
          <label>Last Name</label>

          <input
            placeholder="Doe"
          />
        </div>
      </div>

      <label>Email</label>

      <input
        placeholder="john@gmail.com"
      />

      <label>
        Temporary Password
      </label>

      <input
        type="password"
        placeholder="*******"
      />

      <h2 className="job-title">
        Job Details
      </h2>

      <label>Role</label>

      <div className="role-buttons">
        <button
          className={
            role === "employee"
              ? "active-role"
              : ""
          }
          onClick={() =>
            setRole("employee")
          }
        >
          Employee
        </button>

        <button
          className={
            role === "manager"
              ? "active-role"
              : ""
          }
          onClick={() =>
            setRole("manager")
          }
        >
          Manager
        </button>

        <button
          className={
            role === "hr"
              ? "active-role"
              : ""
          }
          onClick={() => setRole("hr")}
        >
          HR
        </button>
      </div>

      <label>Department</label>

      <input placeholder="IT" />

      <label>Branch ID</label>

      <input
        placeholder="1 = Noida, 2 = Delhi"
      />

      <button className="create-btn">
        Create Employee Profile
      </button>
    </div>
  );
}