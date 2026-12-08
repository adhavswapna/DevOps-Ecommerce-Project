import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8081";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [setupAvailable, setSetupAvailable] = useState(false);

  useEffect(() => {
    let active = true;

    axios
      .get(`${API_URL}/auth/first-admin/status`)
      .then((response) => {
        if (active) {
          setSetupAvailable(
            response.data.available === true
          );
        }
      })
      .catch((err) => {
        console.error("Admin setup status error:", err);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/auth/login`,
        {
          email: email.trim().toLowerCase(),
          password,
        }
      );

      const token = response.data.token;

      if (!token) {
        throw new Error("Login token was not received.");
      }

      const payload = JSON.parse(
        atob(token.split(".")[1])
      );

      if (payload.role !== "ADMIN") {
        throw new Error(
          "Access denied. Admin account required."
        );
      }

      localStorage.setItem("adminToken", token);

      localStorage.setItem(
        "adminUser",
        JSON.stringify({
          id: payload.userId,
          name: payload.name,
          email: payload.email,
          role: payload.role,
        })
      );

      navigate("/dashboard", {
        replace: true,
      });
    } catch (err: any) {
      console.error("Admin login error:", err);

      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminUser");

      setError(
        err.response?.data?.message ||
          err.message ||
          "Invalid email or password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={pageStyle}>
      <form onSubmit={handleLogin} style={cardStyle}>
        <h1 style={{ textAlign: "center", marginBottom: "25px" }}>
          Admin Login
        </h1>

        {error && (
          <div style={errorStyle}>
            {error}
          </div>
        )}

        <div style={fieldStyle}>
          <label>Email</label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@shopsphere.com"
            autoComplete="username"
            required
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>Password</label>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
            required
            style={inputStyle}
          />
        </div>

        <p style={{ textAlign: "right", marginTop: "0" }}>
          <Link to="/forgot-password">
            Forgot Password?
          </Link>
        </p>

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        {setupAvailable && (
          <p style={{ textAlign: "center", marginTop: "20px" }}>
            First time using ShopSphere?{" "}
            <Link to="/setup-admin">
              Register as Admin
            </Link>
          </p>
        )}

        {!setupAvailable && (
          <p style={{ textAlign: "center", marginTop: "20px" }}>
            Need an Admin account? Contact an existing administrator.
          </p>
        )}
      </form>
    </div>
  );
}

const pageStyle: React.CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "#f5f5f5",
};

const cardStyle: React.CSSProperties = {
  width: "360px",
  maxWidth: "calc(100% - 40px)",
  padding: "30px",
  background: "#fff",
  borderRadius: "10px",
  boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
  boxSizing: "border-box",
};

const fieldStyle: React.CSSProperties = {
  marginBottom: "18px",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px",
  marginTop: "6px",
  boxSizing: "border-box",
  border: "1px solid #ccc",
  borderRadius: "5px",
};

const buttonStyle: React.CSSProperties = {
  width: "100%",
  padding: "11px",
  border: "none",
  borderRadius: "6px",
  background: "#2563eb",
  color: "#fff",
  cursor: "pointer",
};

const errorStyle: React.CSSProperties = {
  padding: "10px",
  marginBottom: "15px",
  color: "#b91c1c",
  background: "#fee2e2",
  borderRadius: "6px",
};
