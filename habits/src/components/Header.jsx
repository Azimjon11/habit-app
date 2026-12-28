import { Link } from "react-router";
import { useNavigate } from "react-router";
import './header.css'
// import MainPage from "./MainPage";
export default function Header({ userName }) {
  const navigate = useNavigate();

  function logout() {
    localStorage.removeItem("token");
    navigate("/register", { replace: true });
  }

  return (
    <>
      <header>
        <div className="box">
          <div className="logo">
            <h1>HabitLogo</h1>
            {userName ? <p>Hi, {userName}</p> : null}
          </div>
          <div className="links">
            <ul>
              <li><Link to="/info">Info</Link></li>
              <li><button type="button" onClick={logout}>Logout</button></li>
            </ul>
          </div>
        </div>
      </header>
    </>
  );
}
