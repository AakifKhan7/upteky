import { useState } from "react";
import { Link } from "react-router-dom";
import authApi from "../../api/auth.api.js";
import { Input } from "../../components/ui/Forms.jsx";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setBusy(true);
    try {
      const response = await authApi.forgotPassword(email);
      setMessage(response.message);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={submit}>
      <div>
        <p className="eyebrow">Account recovery</p>
        <h2>Reset your password</h2>
        <p className="hint">We will email a one-hour reset link.</p>
      </div>
      {error && <p className="alert error">{error}</p>}
      {message && <p className="alert success">{message}</p>}
      <Input
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <button type="submit" className="button-primary" disabled={busy}>
        {busy ? "Sending..." : "Send reset link"}
      </button>
      <Link to="/login" className="subtle-link">Back to log in</Link>
    </form>
  );
};

export default ForgotPassword;
