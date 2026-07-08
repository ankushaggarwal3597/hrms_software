import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import MiniCard from "../components/MiniCard";
import ActionCard from "../components/ActionCard";
import { useNavigate } from "react-router-dom";
const API_URL = "http://localhost:5000";

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalEmployees: 0,
    totalHRs: 0,
    totalManagers: 0,
    presentToday: 0,
    absentToday: 0,
    pendingLeaves: 0,
  });

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await fetch(
        `${API_URL}/api/admin/dashboard`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await res.json();

      if (res.ok) {
        setStats(data);
      }
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="dashboard-header">
        <div>
          <h1>Welcome Back </h1>
          <p>Werewolf HRMS Admin Dashboard</p>
        </div>

        <button className="logout-btn">
          Logout
        </button>
      </div>

      <h2 className="section-title">
        Admin Overview
      </h2>

      <div className="stats-grid">
        <StatCard
          title="Employees"
          value={stats.totalEmployees}
          color="#4B2ABB"
        />

        <StatCard
          title="HR Staff"
          value={stats.totalHRs}
          color="#8B5CF6"
        />

        <StatCard
          title="Managers"
          value={stats.totalManagers}
          color="#F59E0B"
        />

        <StatCard
          title="Pending Leaves"
          value={stats.pendingLeaves}
          color="#EF4444"
        />
      </div>

      <h2 className="section-title">
        Attendance Status
      </h2>

      <div className="mini-grid">
        <MiniCard
          title="Present"
          value={stats.presentToday}
          color="#10B981"
        />

        <MiniCard
          title="Absent"
          value={stats.absentToday}
          color="#EF4444"
        />
      </div>

      <h2 className="section-title">
        Admin Actions
      </h2>

      <div className="action-grid">
        <ActionCard
          title="Employee Management"
          onClick={() =>
            navigate("/employees/new")
          }
        />
        <ActionCard
          title="Manager Management"
          onClick={() => navigate("/managers")}
        />
        <ActionCard title="Attendance Monitoring" />
        <ActionCard title="Leave Approvals" />
        <ActionCard title="Deactivate Employees" />
        <ActionCard title="Device Management" />
      </div>
    </DashboardLayout>
  );
}