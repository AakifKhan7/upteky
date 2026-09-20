import { useState } from "react";
import toast from "react-hot-toast";
import authApi from "../../api/auth.api.js";
import { PasswordInput } from "../../components/ui/Forms.jsx";
import useAuth from "../../hooks/useAuth.js";

const Account = () => {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await authApi.changePassword(form.currentPassword, form.newPassword);
      setForm({ currentPassword: "", newPassword: "" });
      toast.success("Password changed successfully");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <h1>Account</h1>
      <p className="lead">{user?.firstName} {user?.lastName} · {user?.role}</p>

      <form className="card form-stack narrow" onSubmit={submit}>
        <h2>Change password</h2>
        {error && <p className="alert error">{error}</p>}
        <PasswordInput
          label="Current password"
          name="currentPassword"
          required
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={(event) => setForm((current) => ({ ...current, currentPassword: event.target.value }))}
        />
        <PasswordInput
          label="New password"
          name="newPassword"
          required
          autoComplete="new-password"
          value={form.newPassword}
          onChange={(event) => setForm((current) => ({ ...current, newPassword: event.target.value }))}
        />
        <button type="submit" className="button-primary" disabled={busy}>
          {busy ? "Saving..." : "Change password"}
        </button>
      </form>
    </section>
  );
};

export default Account;
