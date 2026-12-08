import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

// FIX: Gateway uses /auth, not /api/auth
const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8081";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await axios.post(
        `${API_URL}/auth/forgot-password`,
        {
          email: email.trim().toLowerCase(),
        }
      );

      setMessage(
        response.data.message ||
          "If the account exists, password reset instructions will be sent to its registered email."
      );
    } catch (err: any) {
      console.error("Admin forgot password error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to process your password reset request."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={pageStyle}>
      <form onSubmit={handleSubmit} style={cardStyle}>
        <h1 style={{ textAlign: "center" }}>
          Forgot Password?
        </h1>

        <p style={{ color: "#666", textAlign: "center" }}>
          Enter your registered Admin email address.
        </p>

        {message && (
          <div style={successStyle}>
            {message}
          </div>
        )}

        {error && (
          <div style={errorStyle}>
            {error}
          </div>
        )}

        <label>Admin Email</label>

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@shopsphere.com"
          required
          style={inputStyle}
        />

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? "Sending..." : "Send Reset Link"}
        </button>

        <p style={{ textAlign: "center", marginTop: "20px" }}>
          <Link to="/login">Back to Admin Login</Link>
        </p>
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
  width: "380px",
  maxWidth: "calc(100% - 40px)",
  padding: "30px",
  background: "#fff",
  borderRadius: "10px",
  boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
  boxSizing: "border-box",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "11px",
  marginTop: "8px",
  marginBottom: "20px",
  boxSizing: "border-box",
  border: "1px solid #ccc",
  borderRadius: "6px",
};

const buttonStyle: React.CSSProperties = {
  width: "100%",
  padding: "11px",
  background: "#2563eb",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer",
};

const successStyle: React.CSSProperties = {
  padding: "10px",
  marginBottom: "15px",
  background: "#dcfce7",
  color: "#166534",
  borderRadius: "6px",
};

const errorStyle: React.CSSProperties = {
  padding: "10px",
  marginBottom: "15px",
  background: "#fee2e2",
  color: "#b91c1c",
  borderRadius: "6px",
};
