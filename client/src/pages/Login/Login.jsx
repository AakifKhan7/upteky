import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import authApi from "../../api/auth.api.js";
import { Input, PasswordInput } from "../../components/ui/Forms.jsx";
import useAuth from "../../hooks/useAuth.js";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { token, user } = await authApi.login(email, password);
      signIn(token, user);
      navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={submit}>
      <div>
        <p className="eyebrow">Welcome back</p>
        <h2>Log in</h2>
      </div>
      {error && <p className="alert error">{error}</p>}
      <Input
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <PasswordInput
        label="Password"
        name="password"
        required
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button type="submit" className="button-primary" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
      <div className="form-links">
        <Link to="/forgot-password">Forgot password?</Link>
        <Link to="/register">Create an account</Link>
      </div>
    </form>
  );
};

export default Login;
