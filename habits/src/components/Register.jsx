import { useState } from "react";
import { Link, useNavigate} from "react-router";
import "./register.css";
export function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPasswrod] = useState("");
  const [error, setError] = useState("");
  let navigate = useNavigate()
  async function register(e) {
    e.preventDefault()
    setError("");
    if (!name) {
      setError("please enter a name");
      return;
    }
    if (!email) {
      setError("please enter a email");
      return;
    }
    if (!password) {
      setError("please enter a password");
      return;
    }
    try {
      const response = await fetch("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body:JSON.stringify({name:name, email:email, password:password})
      });
      if (!response.ok) {
        throw new Error("Registration failed. Please try again.");
      }
      const data = await response.json();
      if (!data.token) {
        throw new Error("Registration failed: the server did not return a token.");
      }
      
      localStorage.setItem("token", data.token);
      navigate("/", { replace: true });
    } catch (err) {
      console.log(err);
      setError(err instanceof Error ? err.message : "Registration failed.");
    }
    
  }
  return (
    <>
      <div className="container">
        <h1>Registration form</h1>
        <form onSubmit={register} className="registerForm">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter a name"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter a email"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPasswrod(e.target.value)}
            placeholder="Enter a password"
            required
          />
          {error ? <span>{error}</span> : <></>}
          <input type="submit" />
        </form>
        <p>
          Have a account? <Link to="/login">Login</Link>
        </p>
      </div>
    </>
  );
}
