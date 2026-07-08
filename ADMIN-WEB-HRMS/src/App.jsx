import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AddEmployee from "./pages/AddEmployee";
import TeamManagement from "./pages/TeamManagement";
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/employees/new"
          element={<AddEmployee />}
        />
        <Route
          path="/managers"
          element={<TeamManagement />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;