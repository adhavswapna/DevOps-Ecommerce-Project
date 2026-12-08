import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8081";

export default function ResetPassword() {
  const params = new URLSearchParams(window.location.search);

  const token =
    params.get("token") ||
    params.get("resetToken") ||
    "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!token) {
      setError("Password reset token is missing.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/auth/reset-password`,
        {
          token,
          resetToken: token,
          password,
          newPassword: password,
        }
      );

      setMessage(
        response.data.message ||
          "Password reset successfully. Please log in."
      );
    } catch (err: any) {
      console.error("Admin reset password error:", err);

      setError(
        err.response?.data?.message ||
          "Password reset failed. The link may have expired."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={pageStyle}>
      <form onSubmit={handleSubmit} style={cardStyle}>
        <h1 style={{ textAlign: "center" }}>
          Reset Admin Password
        </h1>

        {message && (
          <div style={successStyle}>
            {message}
            <p>
              <Link to="/login">Go to Admin Login</Link>
            </p>
          </div>
        )}

        {error && (
          <div style={errorStyle}>
            {error}
          </div>
        )}

        {!message && (
          <>
            {!token && (
              <div style={errorStyle}>
                Reset token is missing. Please request a new reset link.
              </div>
            )}

            <div style={fieldStyle}>
              <label>New Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                style={inputStyle}
              />
            </div>

            <div style={fieldStyle}>
              <label>Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                style={inputStyle}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              style={buttonStyle}
            >
              {loading ? "Updating..." : "Reset Password"}
            </button>
          </>
        )}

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

const fieldStyle: React.CSSProperties = {
  marginBottom: "18px",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "11px",
  marginTop: "7px",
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
  padding: "12px",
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
