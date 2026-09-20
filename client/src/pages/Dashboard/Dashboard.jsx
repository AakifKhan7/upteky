import { ArrowRight, ChartNoAxesCombined, FileUp, Network, ScanSearch, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth.js";

const Dashboard = () => {
  const { user } = useAuth();

  return (
    <section className="page-stack dashboard">
      <div className="dashboard-hero">
        <div><p className="eyebrow">FlowTwin workspace</p><h1>Find what to automate—before you build it.</h1><p className="lead">Welcome, {user?.firstName}. Start with one real workflow and move through four guided stages.</p></div>
        <Link className="button-primary" to="/workflows">Start or open a workflow <ArrowRight size={17} /></Link>
      </div>
      <div className="dashboard-section-heading">
        <div><p className="eyebrow">How the product works</p><h2>One guided decision path</h2></div>
        <p>You always know what is complete and what to do next.</p>
      </div>
      <div className="dashboard-journey">
        <article className="card"><span className="journey-number">01</span><FileUp /><div><h2>Add evidence</h2><p>Upload a recording, SOP, diagram, image, or spreadsheet plus a short process description.</p></div></article>
        <article className="card"><span className="journey-number">02</span><ScanSearch /><div><h2>Review the process</h2><p>Check the extracted steps, systems, waiting time, bottlenecks, and open questions.</p></div></article>
        <article className="card"><span className="journey-number">03</span><ChartNoAxesCombined /><div><h2>Measure impact</h2><p>Enter daily volume and staffing assumptions to compare the current and proposed state.</p></div></article>
        <article className="card"><span className="journey-number">04</span><Network /><div><h2>Plan the pilot</h2><p>Generate prioritized recommendations, integration paths, guardrails, and a phased roadmap.</p></div></article>
      </div>
      <div className="trust-strip"><ShieldCheck size={22} /><div><strong>Human decisions stay human.</strong><p>FlowTwin proposes automation for repetitive movement of information and keeps approvals, ambiguity, and exceptions visible.</p></div></div>
    </section>
  );
};

export default Dashboard;
