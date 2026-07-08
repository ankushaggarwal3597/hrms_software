import { useEffect, useState } from "react";
import EmployeeCard from "../components/EmployeeCard";

const API_URL = "http://localhost:5000";

export default function TeamManagement() {
  const [employees, setEmployees] =
    useState([]);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const token =
        localStorage.getItem("token");

      const res = await fetch(
        `${API_URL}/api/employees`,
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

      const data =
        await res.json();

      setEmployees(data);
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <div className="team-page">
      <div className="team-header">
        <h1>
          Team Management
        </h1>

        <p>
          Assign employees to managers
        </p>
      </div>

      <div className="employee-list">
        {employees.map((emp) => (
          <EmployeeCard
            key={emp.id}
            employee={emp}
          />
        ))}
      </div>
    </div>
  );
}