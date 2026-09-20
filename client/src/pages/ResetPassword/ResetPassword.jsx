import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import authApi from "../../api/auth.api.js";
import { PasswordInput } from "../../components/ui/Forms.jsx";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await authApi.resetPassword(token, newPassword);
      toast.success("Password updated successfully");
      navigate("/login", { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <div className="form-stack">
        <h2>Reset link is incomplete</h2>
        <p className="alert error">This link has no reset token. Request a new one.</p>
        <Link to="/forgot-password" className="button-primary">Request a new link</Link>
      </div>
    );
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <div>
        <p className="eyebrow">Account recovery</p>
        <h2>Choose a new password</h2>
      </div>
      {error && <p className="alert error">{error}</p>}
      <PasswordInput
        label="New password"
        name="newPassword"
        required
        autoComplete="new-password"
        value={newPassword}
        onChange={(event) => setNewPassword(event.target.value)}
      />
      <button type="submit" className="button-primary" disabled={busy}>
        {busy ? "Saving..." : "Set new password"}
      </button>
      <Link to="/login" className="subtle-link">Back to log in</Link>
    </form>
  );
};

export default ResetPassword;
