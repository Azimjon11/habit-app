import { Link, useNavigate } from "react-router";
import "./login.css";
import { useState } from "react";
export function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  let navigate = useNavigate();
  async function login(e) {
    e.preventDefault();
    setError("");
    if (!email) {
      setError("Enter a email");
      return;
    }
    if (!password) {
      setError("Enter a password");
      return;
    }
    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: { "Content-type": "application/json" },
        body: JSON.stringify({ email: email, password: password }),
      });
      const contentType = response.headers.get("content-type");
      const data = contentType?.includes("application/json")
        ? await response.json()
        : null;
      if (!response.ok) {
        throw new Error(
          data?.message || `Login failed (${response.status}).`,
        );
      }
      if (!data?.token) {
        throw new Error("Login failed: the server did not return a token.");
      }
      localStorage.setItem("token", data.token);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    }
  }
  return (
    <>
      <h1>Login page</h1>
      <div className="quti">
        <form onSubmit={login}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="Email"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="Password"
          />
          <p>{error}</p>

          <button type="submit">Login</button>
          <p>
            New user? <Link to="/register"> Sign up</Link>
          </p>
        </form>
      </div>
    </>
  );
}
