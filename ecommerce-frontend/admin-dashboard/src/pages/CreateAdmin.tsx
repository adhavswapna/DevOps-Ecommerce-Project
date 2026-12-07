import { useState } from "react";
import type { FormEvent, ChangeEvent } from "react";

import apiClient from "../api/client";

export default function CreateAdmin() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChange = (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      await apiClient.post(
        "/auth/register/admin",
        {
          name: form.name,
          email: form.email.trim().toLowerCase(),
          password: form.password,
          phone: form.phone,
          address: form.address,
        }
      );

      setMessage(
        "Additional Admin account created successfully."
      );

      setForm({
        name: "",
        email: "",
        password: "",
        phone: "",
        address: "",
      });
    } catch (err: any) {
      console.error("Create Admin error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to create Admin account."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "600px" }}>
      <h2>Create Admin</h2>

      <p>
        Create another administrator account. Only an authenticated
        Admin can use this page.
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

      <form onSubmit={submit}>
        <div style={fieldStyle}>
          <label>Full Name</label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Admin name"
            required
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>Email</label>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="admin@example.com"
            required
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>Password</label>
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            placeholder="Minimum 8 characters"
            minLength={8}
            required
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>Phone (Optional)</label>
          <input
            name="phone"
            value={form.phone}
            onChange={handleChange}
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>Address (Optional)</label>
          <input
            name="address"
            value={form.address}
            onChange={handleChange}
            style={inputStyle}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? "Creating..." : "Create Admin"}
        </button>
      </form>
    </div>
  );
}

const fieldStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  marginBottom: "16px",
};

const inputStyle: React.CSSProperties = {
  padding: "10px",
  border: "1px solid #ccc",
  borderRadius: "6px",
};

const buttonStyle: React.CSSProperties = {
  padding: "11px 20px",
  background: "#2563eb",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer",
};

const successStyle: React.CSSProperties = {
  padding: "12px",
  marginBottom: "15px",
  background: "#dcfce7",
  color: "#166534",
  borderRadius: "6px",
};

const errorStyle: React.CSSProperties = {
  padding: "12px",
  marginBottom: "15px",
  background: "#fee2e2",
  color: "#b91c1c",
  borderRadius: "6px",
};
