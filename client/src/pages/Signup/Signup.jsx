import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth";

import InputField from "../../components/common/forms/input-field";
import Button from "../../components/common/forms/button";

const Signup = () => {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("Signing up…");

    try {
      const res = await fetch("/api/users/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Signup failed");
      }

      // Signup also logs the user in server-side; pick that up before navigating.
      await refresh();
      navigate("/");
    } catch (err) {
      setStatus(err.message);
    }
  };

  return (
    <div className="page-form">
      <h2>Sign Up</h2>

      <form onSubmit={handleSubmit}>
        <InputField
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <InputField
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Button type="submit">Sign Up</Button>
      </form>

      {status && <p className="status-message">{status}</p>}

      <p className="form-row">
        Already have an account? <a href="/login">Log in</a>
      </p>
    </div>
  );
};

export default Signup;
