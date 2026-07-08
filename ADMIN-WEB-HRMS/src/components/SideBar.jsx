import {
  FaHome,
  FaUsers,
  FaCalendar,
  FaCog,
} from "react-icons/fa";

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <h2>Werewolf HRMS</h2>

      <ul>
        <li>
          <FaHome />
          Dashboard
        </li>

        <li>
          <FaUsers />
          Employees
        </li>

        <li>
          <FaCalendar />
          Attendance
        </li>

        <li>
          <FaCog />
          Settings
        </li>
      </ul>
    </aside>
  );
}