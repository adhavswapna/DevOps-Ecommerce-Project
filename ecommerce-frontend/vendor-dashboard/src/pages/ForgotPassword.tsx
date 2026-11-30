import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { forgotPassword } from "../api/auth";

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      setMessage("Please enter your email address.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const data = await forgotPassword(email);

      setMessage(
        data?.message ||
          "If the email exists, a password reset link has been sent. Check your inbox."
      );
    } catch (error: any) {
      setMessage(
        error?.response?.data?.message ||
          "Unable to process your request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={containerStyle}>
      <h2>Forgot Password?</h2>

      <p>Enter your registered vendor email address.</p>

      <form onSubmit={submit}>
        <label>Email</label>

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter vendor email"
          autoComplete="email"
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
      </form>

      {message && <p>{message}</p>}

      <button
        type="button"
        onClick={() => navigate("/login")}
        style={backButtonStyle}
      >
        Back to Login
      </button>
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  maxWidth: "400px",
  margin: "50px auto",
  padding: "30px",
  border: "1px solid #ddd",
  borderRadius: "8px",
  background: "#fff",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px",
  marginTop: "8px",
  marginBottom: "15px",
  boxSizing: "border-box",
};

const buttonStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px",
  cursor: "pointer",
};

const backButtonStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px",
  marginTop: "15px",
  cursor: "pointer",
};
