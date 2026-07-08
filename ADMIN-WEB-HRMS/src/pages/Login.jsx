import LoginForm from "../components/LoginForm";
import logo from "../assets/logo.png";

function Login() {
  return (
    <div className="login-page">
      <div className="left-panel">
        <img src={logo} className="logo" />

        <h1>Werewolf HRMS</h1>

        <p>
          Streamline attendance, employees and payroll
          management with one powerful platform.
        </p>
      </div>

      <div className="right-panel">
        <LoginForm />
      </div>
    </div>
  );
}

export default Login;