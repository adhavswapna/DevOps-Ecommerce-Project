import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8081";

interface SetupStatus {
  available: boolean;
  configured: boolean;
  completed: boolean;
}

export default function FirstAdminSetup() {
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [checking, setChecking] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [setupKey, setSetupKey] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    axios
      .get(`${API_URL}/auth/first-admin/status`)
      .then((response) => {
        if (active) {
          setStatus(response.data);
        }
      })
      .catch((err) => {
        console.error("Admin setup status error:", err);

        if (active) {
          setError("Unable to check Admin setup.");
        }
      })
      .finally(() => {
        if (active) {
          setChecking(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (setupKey.trim().length < 32) {
      setError("The initial setup key is invalid.");
      return;
    }

    setLoading(true);

    try {
      await axios.post(
        `${API_URL}/auth/register/first-admin`,
        {
          name,
          email: email.trim().toLowerCase(),
          password,
          setupKey,
        }
      );

      setSuccess(true);
    } catch (err: any) {
      console.error("First Admin registration error:", err);

      setError(
        err.response?.data?.message ||
          "First Admin registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div style={pageStyle}>
        Checking Admin setup...
      </div>
    );
  }

  if (!status) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle}>
          <h2>Admin Registration</h2>
          <p>{error || "Unable to check Admin setup."}</p>
          <Link to="/login">Back to Login</Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle}>
          <h2>Registration Successful!</h2>

          <p>Your first Admin account has been created.</p>

          <p>Please use your new credentials to log in.</p>

          <Link to="/login" style={buttonStyle}>
            Go to Admin Login
          </Link>
        </div>
      </div>
    );
  }

  if (!status.available) {
    let message = "First Admin registration is unavailable.";

    if (status.completed) {
      message =
        "An Admin account already exists. Initial registration is closed.";
    } else if (!status.configured) {
      message =
        "Initial Admin setup has not been configured on the server.";
    }

    return (
      <div style={pageStyle}>
        <div style={cardStyle}>
          <h2>Admin Registration</h2>
          <p>{message}</p>
          <Link to="/login">Go to Admin Login</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <form onSubmit={handleSubmit} style={cardStyle}>
        <h1 style={{ textAlign: "center" }}>
          First Admin Registration
        </h1>

        <p style={{ color: "#666", textAlign: "center" }}>
          Create the first ShopSphere administrator account.
        </p>

        {error && (
          <div style={errorStyle}>
            {error}
          </div>
        )}

        <div style={fieldStyle}>
          <label>Full Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Admin name"
            required
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@shopsphere.com"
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

        <div style={fieldStyle}>
          <label>Initial Setup Key</label>
          <input
            type="password"
            value={setupKey}
            onChange={(e) => setSetupKey(e.target.value)}
            required
            style={inputStyle}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? "Registering..." : "Register First Admin"}
        </button>

        <p style={{ textAlign: "center", marginTop: "20px" }}>
          Already registered? <Link to="/login">Login</Link>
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
  padding: "20px",
  boxSizing: "border-box",
};

const cardStyle: React.CSSProperties = {
  width: "400px",
  maxWidth: "100%",
  padding: "30px",
  background: "#fff",
  borderRadius: "10px",
  boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
  boxSizing: "border-box",
};

const fieldStyle: React.CSSProperties = {
  marginBottom: "15px",
};

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  padding: "10px",
  marginTop: "6px",
  border: "1px solid #ccc",
  borderRadius: "6px",
  boxSizing: "border-box",
};

const buttonStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  padding: "11px",
  background: "#2563eb",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  textAlign: "center",
  textDecoration: "none",
  cursor: "pointer",
  boxSizing: "border-box",
};

const errorStyle: React.CSSProperties = {
  padding: "10px",
  marginBottom: "15px",
  color: "#b91c1c",
  background: "#fee2e2",
  borderRadius: "6px",
};
