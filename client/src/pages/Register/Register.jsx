import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import authApi from "../../api/auth.api.js";
import { Input, PasswordInput } from "../../components/ui/Forms.jsx";
import useAuth from "../../hooks/useAuth.js";

const Register = () => {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { token, user } = await authApi.register(form);
      signIn(token, user);
      navigate("/dashboard", { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={submit}>
      <div>
        <p className="eyebrow">New account</p>
        <h2>Create your account</h2>
      </div>
      {error && <p className="alert error">{error}</p>}
      <div className="form-row">
        <Input label="First name" name="firstName" required value={form.firstName} onChange={update("firstName")} />
        <Input label="Last name" name="lastName" required value={form.lastName} onChange={update("lastName")} />
      </div>
      <Input label="Email" name="email" type="email" required value={form.email} onChange={update("email")} />
      <PasswordInput
        label="Password"
        name="password"
        required
        autoComplete="new-password"
        value={form.password}
        onChange={update("password")}
      />
      <p className="hint">Use at least eight characters with uppercase, lowercase, number, and symbol.</p>
      <button type="submit" className="button-primary" disabled={busy}>
        {busy ? "Creating account..." : "Create account"}
      </button>
      <p className="hint">Already registered? <Link to="/login">Log in</Link></p>
    </form>
  );
};

export default Register;
