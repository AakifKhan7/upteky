import { useEffect, useState } from "react";
import { AlertCircle, ArrowRight, FolderKanban, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import workflowProjectApi from "../../api/workflowProject.api.js";

const emptyForm = { name: "", businessArea: "", description: "" };

const WorkflowProjects = () => {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");

  const loadProjects = async (search = query) => {
    setLoading(true);
    setPageError("");
    try {
      const data = await workflowProjectApi.list(search ? { q: search } : {});
      setProjects(data.projects);
    } catch (error) {
      setPageError(error.message);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects("");
  }, []);

  const createProject = async (event) => {
    event.preventDefault();
    setSaving(true);
    setPageError("");
    try {
      const data = await workflowProjectApi.create(form);
      setProjects((current) => [data.project, ...current]);
      setForm(emptyForm);
      toast.success("Workflow project created");
    } catch (error) {
      setPageError(error.message);
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteProject = async (project) => {
    if (!window.confirm(`Archive “${project.name}”?`)) return;
    try {
      await workflowProjectApi.delete(project._id);
      setProjects((current) => current.filter((item) => item._id !== project._id));
      toast.success("Project archived");
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <section className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Discovery workspaces</p>
          <h1>Workflow projects</h1>
          <p className="lead">Give FlowTwin evidence of how work happens. It maps the process, surfaces bottlenecks, and designs an automation-ready future state.</p>
        </div>
        <div className="stat-chip"><FolderKanban size={18} /><strong>{projects.length}</strong> active</div>
      </div>

      {pageError && (
        <div className="page-alert error" role="alert">
          <AlertCircle size={19} />
          <div><strong>We could not complete that request.</strong><p>{pageError}</p></div>
          <button type="button" className="button-secondary" onClick={() => loadProjects()}><RefreshCw size={15} /> Retry</button>
        </div>
      )}

      <div className="projects-layout">
        <form className="card project-form" onSubmit={createProject}>
          <div className="section-title">
            <span className="icon-badge"><Plus size={18} /></span>
            <div><h2>1. Name the workflow</h2><p>Create one workspace for one process.</p></div>
          </div>
          <label className="field">
            Project name
            <input required minLength={3} maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Order-to-quotation" />
          </label>
          <label className="field">
            Business area
            <input maxLength={120} value={form.businessArea} onChange={(event) => setForm({ ...form, businessArea: event.target.value })} placeholder="Sales operations" />
          </label>
          <label className="field">
            What happens today?
            <textarea maxLength={4000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="A customer sends a request on WhatsApp, then the sales team copies it into Excel..." />
          </label>
          <button className="button-primary" disabled={saving}>{saving ? "Creating…" : "Create workspace"}</button>
        </form>

        <div className="projects-panel">
          <form className="search-bar" onSubmit={(event) => { event.preventDefault(); loadProjects(); }}>
            <Search size={18} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search workflows" aria-label="Search workflows" />
            <button className="button-secondary" type="submit">Search</button>
          </form>

          {loading ? <div className="empty-state">Loading projects…</div> : projects.length === 0 ? (
            <div className="empty-state">
              <FolderKanban size={32} />
              <h2>No projects yet</h2>
              <p>Create your first workflow discovery on the left.</p>
            </div>
          ) : (
            <div className="project-list">
              {projects.map((project) => (
                <article className="project-card" key={project._id}>
                  <div className="project-card-main">
                    <span className="project-mark">{project.name.slice(0, 2).toUpperCase()}</span>
                    <div>
                      <p className="eyebrow">{project.businessArea || "General operations"}</p>
                      <h2>{project.name}</h2>
                      <p>{project.description || "Ready for workflow evidence."}</p>
                    </div>
                  </div>
                  <div className="project-actions">
                    <button type="button" className="icon-button danger" onClick={() => deleteProject(project)} aria-label={`Archive ${project.name}`}><Trash2 size={17} /></button>
                    <Link className="button-primary" to={`/workflows/${project._id}`}>Open workspace <ArrowRight size={17} /></Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default WorkflowProjects;
