import { ArrowRight, CheckCircle2, FileVideo2, Network, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

const Home = () => (
  <main className="home">
    <nav className="home-nav">
      <span className="brand"><span className="brand-mark">F</span> FlowTwin</span>
      <div>
        <Link to="/login" className="button-secondary">Log in</Link>
        <Link to="/register" className="button-primary">Start discovery <ArrowRight size={17} /></Link>
      </div>
    </nav>

    <section className="hero">
      <div className="hero-proof"><span><Sparkles size={14} /> AI process discovery</span><span>Evidence-first</span><span>Human verified</span></div>
      <p className="eyebrow">Your workflow already contains the answer</p>
      <h1>Stop interviewing the process. <em>Watch it work.</em></h1>
      <p className="hero-copy">
        Upload a workflow recording, SOP, diagram, or spreadsheet. FlowTwin reconstructs how work moves, finds the hidden waiting and re-entry, then designs the right automation—without weeks of discovery meetings.
      </p>
      <div className="hero-actions">
        <Link to="/register" className="button-primary">Map your first workflow <ArrowRight size={17} /></Link>
        <a href="#how-it-works" className="button-secondary">See how it works</a>
      </div>
    </section>

    <section className="home-demo" aria-label="FlowTwin workflow preview">
      <div className="demo-sidebar">
        <span className="mini-brand"><span>F</span> FlowTwin</span>
        <small>ORDER TO QUOTE</small>
        <strong>Current-state twin</strong>
        <p>5 steps · 3 systems · 2 bottlenecks</p>
      </div>
      <div className="demo-canvas">
        {["WhatsApp request", "Copy to Excel", "Check ERP", "Wait for approval", "Send quote"].map((step, index) => (
          <div className={`demo-node ${index === 1 || index === 3 ? "hot" : ""}`} key={step}>
            <span>{index + 1}</span><strong>{step}</strong>{index < 4 && <i>→</i>}
          </div>
        ))}
      </div>
      <div className="demo-insight"><Sparkles size={18} /><div><strong>78% waiting-time reduction</strong><p>with structured intake and tracked approval</p></div></div>
    </section>

    <section className="how-it-works" id="how-it-works">
      <div><p className="eyebrow">From evidence to action</p><h2>One clear path from “how we work” to “what we should build.”</h2></div>
      <div className="how-grid">
        <article><span><FileVideo2 /></span><small>01</small><h3>Show the workflow</h3><p>Record the real process or upload the documents and data it runs on.</p></article>
        <article><span><Network /></span><small>02</small><h3>Verify the digital twin</h3><p>Review extracted steps, systems, handoffs, decisions, and unknowns.</p></article>
        <article><span><CheckCircle2 /></span><small>03</small><h3>Build the right automation</h3><p>Simulate the impact and receive a phased, human-safe implementation blueprint.</p></article>
      </div>
    </section>
  </main>
);

export default Home;
