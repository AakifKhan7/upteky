import { Link, Outlet } from "react-router-dom";

const AuthLayout = () => (
  <main className="auth-layout">
    <section className="auth-intro">
      <Link to="/" className="brand"><span className="brand-mark light">F</span> FlowTwin</Link>
      <div>
        <p className="eyebrow">Process intelligence without the consulting marathon</p>
        <h1>Show FlowTwin the work. See exactly what to improve.</h1>
        <p>Turn recordings, SOPs, diagrams, and spreadsheets into a verified process map, a quantified bottleneck report, and a practical automation blueprint.</p>
      </div>
    </section>
    <section className="auth-panel">
      <div className="card auth-card">
        <Outlet />
      </div>
      <Link to="/" className="subtle-link">Back to home</Link>
    </section>
  </main>
);

export default AuthLayout;
