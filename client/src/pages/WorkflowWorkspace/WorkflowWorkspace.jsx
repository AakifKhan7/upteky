import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileSpreadsheet,
  FileText,
  Gauge,
  GitBranch,
  Lightbulb,
  LoaderCircle,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  UploadCloud,
  Video,
  WandSparkles,
  Zap,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import automationBlueprintApi from "../../api/automationBlueprint.api.js";
import workflowAnalysisApi from "../../api/workflowAnalysis.api.js";
import workflowArtifactApi from "../../api/workflowArtifact.api.js";
import workflowProjectApi from "../../api/workflowProject.api.js";
import workflowSimulationApi from "../../api/workflowSimulation.api.js";

const phases = [
  { key: "evidence", label: "Evidence", title: "Add workflow evidence", description: "Upload what people actually use and explain the current process in plain language." },
  { key: "map", label: "Process map", title: "Verify the current state", description: "Review the extracted steps, bottlenecks, systems, timing, and unanswered questions." },
  { key: "impact", label: "Impact", title: "Model the opportunity", description: "Use your operating assumptions to compare the current workflow with a proposed future state." },
  { key: "blueprint", label: "Blueprint", title: "Plan a controlled pilot", description: "Turn verified bottlenecks into prioritized recommendations and implementation phases." },
];

const fileIcon = (mimeType) => {
  if (mimeType?.startsWith("video/")) return Video;
  if (mimeType?.includes("sheet") || mimeType?.includes("csv") || mimeType?.includes("excel")) return FileSpreadsheet;
  return FileText;
};

const statusLabel = (status) => (status?.status || "draft").replaceAll("-", " ");
const reductionPercent = (current, proposed) => current > 0 ? Math.max(Math.round(((current - proposed) / current) * 100), 0) : 0;

const WorkflowWorkspace = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [artifacts, setArtifacts] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [simulation, setSimulation] = useState(null);
  const [blueprint, setBlueprint] = useState(null);
  const [activePhase, setActivePhase] = useState("evidence");
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [pageError, setPageError] = useState("");
  const [assumptions, setAssumptions] = useState({ dailyItems: 50, availableEmployees: 3, workingMinutesPerDay: 480 });
  const [isEditingSteps, setIsEditingSteps] = useState(false);
  const [editableNodes, setEditableNodes] = useState([]);

  useEffect(() => {
    if (analysis?.nodes) {
      setEditableNodes(
        analysis.nodes.map((node) => ({
          nodeKey: node.nodeKey,
          title: node.title,
          actor: node.actor || "",
          application: node.application || "",
          durationMinutes: node.durationMinutes ?? 0,
          waitMinutes: node.waitMinutes ?? 0,
          manual: node.manual !== false,
          nodeType: node.nodeType?.name || (typeof node.nodeType === "string" ? node.nodeType : "human-task"),
        }))
      );
    }
  }, [analysis]);

  const handleNodeChange = (index, field, value) => {
    setEditableNodes((prev) =>
      prev.map((node, i) => (i === index ? { ...node, [field]: value } : node))
    );
  };

  const handleAddNode = () => {
    const newIdx = editableNodes.length + 1;
    setEditableNodes((prev) => [
      ...prev,
      {
        nodeKey: `step-${Date.now()}`,
        title: `New Step ${newIdx}`,
        actor: "Operations",
        application: "System",
        durationMinutes: 5,
        waitMinutes: 0,
        manual: true,
        nodeType: "human-task",
      },
    ]);
  };

  const handleDeleteNode = (index) => {
    if (editableNodes.length <= 2) {
      return toast.error("A workflow requires at least 2 steps");
    }
    setEditableNodes((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveNode = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= editableNodes.length) return;
    setEditableNodes((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = temp;
      return next;
    });
  };

  const saveWorkflowSteps = async () => {
    setWorking("savingSteps");
    setPageError("");
    try {
      const data = await workflowAnalysisApi.update(analysis._id, {
        nodes: editableNodes.map((n, i) => ({
          nodeKey: n.nodeKey || `step-${i + 1}`,
          title: (n.title || `Step ${i + 1}`).trim(),
          actor: (n.actor || "Operations").trim(),
          application: (n.application || "Manual process").trim(),
          durationMinutes: Math.max(Number(n.durationMinutes) || 0, 0),
          waitMinutes: Math.max(Number(n.waitMinutes) || 0, 0),
          manual: n.manual !== false,
          nodeType: (typeof n.nodeType === "object" && n.nodeType?._id)
            ? n.nodeType._id
            : (n.nodeType || "human-task"),
        })),
      });
      setAnalysis((current) => ({ ...current, ...data.analysis }));
      setIsEditingSteps(false);
      toast.success("Workflow steps updated & bottlenecks re-analyzed!");
    } catch (error) {
      reportError(error);
    } finally {
      setWorking("");
    }
  };

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setPageError("");
    try {
      const projectData = await workflowProjectApi.get(projectId);
      setProject(projectData.project);

      const [artifactResult, analysisResult] = await Promise.allSettled([
        workflowArtifactApi.list({ projectId, limit: 100 }),
        workflowAnalysisApi.list({ projectId, limit: 1 }),
      ]);

      const loadErrors = [];
      const loadedArtifacts = artifactResult.status === "fulfilled" ? artifactResult.value.artifacts : [];
      const latestAnalysis = analysisResult.status === "fulfilled" ? analysisResult.value.analyses[0] || null : null;
      if (artifactResult.status === "rejected") loadErrors.push(artifactResult.reason.message);
      if (analysisResult.status === "rejected") loadErrors.push(analysisResult.reason.message);
      setArtifacts(loadedArtifacts);
      setAnalysis(latestAnalysis);

      let latestSimulation = null;
      let latestBlueprint = null;
      if (latestAnalysis) {
        const [simulationResult, blueprintResult] = await Promise.allSettled([
          workflowSimulationApi.list({ projectId, analysisId: latestAnalysis._id, limit: 1 }),
          automationBlueprintApi.list({ projectId, analysisId: latestAnalysis._id, limit: 1 }),
        ]);
        if (simulationResult.status === "fulfilled") latestSimulation = simulationResult.value.simulations[0] || null;
        else loadErrors.push(simulationResult.reason.message);
        if (blueprintResult.status === "fulfilled") latestBlueprint = blueprintResult.value.blueprints[0] || null;
        else loadErrors.push(blueprintResult.reason.message);
      }

      setSimulation(latestSimulation);
      setBlueprint(latestBlueprint);
      if (latestSimulation?.assumptions) setAssumptions(latestSimulation.assumptions);
      if (latestBlueprint) setActivePhase("blueprint");
      else if (latestSimulation) setActivePhase("impact");
      else if (latestAnalysis) setActivePhase("map");
      else setActivePhase("evidence");
      if (loadErrors.length) setPageError([...new Set(loadErrors)].join(" "));
    } catch (error) {
      setProject(null);
      setPageError(error.message);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const reportError = (error) => {
    setPageError(error.message);
    toast.error(error.message);
  };

  const uploadArtifact = async (event) => {
    event.preventDefault();
    if (!file) return toast.error("Choose a workflow file first");
    const form = event.currentTarget;
    setWorking("upload");
    setPageError("");
    try {
      const data = await workflowArtifactApi.upload({ projectId, file, notes });
      setArtifacts((current) => [data.artifact, ...current]);
      setFile(null);
      setNotes("");
      form.reset();
      toast.success("Evidence added to the workspace");
    } catch (error) {
      reportError(error);
    } finally {
      setWorking("");
    }
  };

  const discoverWorkflow = async () => {
    if (!artifacts.length) return toast.error("Upload at least one workflow artifact");
    setWorking("analysis");
    setPageError("");
    try {
      const data = await workflowAnalysisApi.create({
        projectId,
        artifactIds: artifacts.map((item) => item._id),
      });
      setAnalysis(data.analysis);
      setSimulation(null);
      setBlueprint(null);
      setActivePhase("map");
      toast.success("Current-state workflow discovered");
    } catch (error) {
      reportError(error);
    } finally {
      setWorking("");
    }
  };

  const answerQuestion = (index, answer) => {
    setAnalysis((current) => ({
      ...current,
      clarificationQuestions: current.clarificationQuestions.map((item, itemIndex) => (
        itemIndex === index ? { ...item, answer } : item
      )),
    }));
  };

  const confirmMap = async () => {
    setWorking("confirm");
    setPageError("");
    try {
      const data = await workflowAnalysisApi.update(analysis._id, {
        clarificationQuestions: analysis.clarificationQuestions.map(({ question, answer }) => ({ question, answer: answer || "" })),
      });
      setAnalysis((current) => ({ ...current, ...data.analysis }));
      toast.success("Review verified and bottlenecks updated!");
    } catch (error) {
      reportError(error);
    } finally {
      setWorking("");
    }
  };

  const runSimulation = async (event) => {
    event.preventDefault();
    if (!analysis) return;
    setWorking("simulation");
    setPageError("");
    try {
      const payload = {
        analysisId: analysis._id,
        dailyItems: Number(assumptions.dailyItems),
        availableEmployees: Number(assumptions.availableEmployees),
        workingMinutesPerDay: Number(assumptions.workingMinutesPerDay),
      };
      const data = simulation
        ? await workflowSimulationApi.update(simulation._id, payload)
        : await workflowSimulationApi.create(payload);
      setSimulation(data.simulation);
      setActivePhase("impact");
      toast.success("Impact simulation complete");
    } catch (error) {
      reportError(error);
    } finally {
      setWorking("");
    }
  };

  const goToImpact = async () => {
    setActivePhase("impact");
    if (!simulation && analysis) {
      setWorking("simulation");
      setPageError("");
      try {
        const payload = {
          analysisId: analysis._id,
          dailyItems: Number(assumptions.dailyItems),
          availableEmployees: Number(assumptions.availableEmployees),
          workingMinutesPerDay: Number(assumptions.workingMinutesPerDay),
        };
        const data = await workflowSimulationApi.create(payload);
        setSimulation(data.simulation);
        toast.success("Impact simulation complete");
      } catch (error) {
        reportError(error);
      } finally {
        setWorking("");
      }
    }
  };

  const generateBlueprint = async () => {
    if (!analysis) return;
    setWorking("blueprint");
    setPageError("");
    try {
      const data = await automationBlueprintApi.create({
        analysisId: analysis._id,
        ...(simulation ? { simulationId: simulation._id } : {}),
      });
      setBlueprint(data.blueprint);
      setActivePhase("blueprint");
      toast.success("Automation blueprint generated");
    } catch (error) {
      reportError(error);
    } finally {
      setWorking("");
    }
  };

  const graph = useMemo(() => {
    if (!analysis) return { nodes: [], edges: [] };
    const bottleneckKeys = new Set(analysis.bottlenecks.map((item) => item.nodeKey));
    const columns = Math.min(Math.max(analysis.nodes.length, 1), 5);
    return {
      nodes: analysis.nodes.map((node, index) => {
        const row = Math.floor(index / columns);
        const positionInRow = index % columns;
        const column = row % 2 === 0 ? positionInRow : columns - 1 - positionInRow;
        return {
          id: node.nodeKey,
          position: { x: column * 280, y: row * 165 },
          data: {
            label: (
              <div className="flow-node-content">
                <span>{node.nodeType?.label || "Task"}</span>
                <strong>{node.title}</strong>
                <small>{node.actor || "Unassigned"}</small>
                <small>{node.durationMinutes} min work{node.waitMinutes ? ` · ${node.waitMinutes} min waiting` : ""}</small>
              </div>
            ),
          },
          style: {
            border: bottleneckKeys.has(node.nodeKey) ? "2px solid #f97316" : "1px solid #cbd5e1",
            borderRadius: 14,
            boxShadow: bottleneckKeys.has(node.nodeKey) ? "0 8px 24px rgba(249, 115, 22, .16)" : "0 8px 24px rgba(15, 23, 42, .08)",
            padding: 0,
            width: 230,
          },
        };
      }),
      edges: analysis.edges.map((edge, index) => ({
        id: `${edge.sourceNodeKey}-${edge.targetNodeKey}-${index}`,
        source: edge.sourceNodeKey,
        target: edge.targetNodeKey,
        label: edge.condition,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: { stroke: "#64748b", strokeWidth: 1.5 },
      })),
    };
  }, [analysis]);

  const impactData = useMemo(() => {
    if (!simulation) return [];
    return [
      { metric: "Processing", Current: simulation.baseline.processingMinutes, Proposed: simulation.proposed.processingMinutes },
      { metric: "Waiting", Current: simulation.baseline.waitingMinutes, Proposed: simulation.proposed.waitingMinutes },
      { metric: "Manual steps", Current: simulation.baseline.manualSteps, Proposed: simulation.proposed.manualSteps },
      { metric: "Handoffs", Current: simulation.baseline.handoffs, Proposed: simulation.proposed.handoffs },
    ];
  }, [simulation]);

  const activePhaseDetails = phases.find((phase) => phase.key === activePhase) || phases[0];

  if (loading) return <div className="workspace-loading"><LoaderCircle className="spin" /> Loading workflow workspace…</div>;
  if (!project) return (
    <div className="empty-state workspace-error-state">
      <AlertCircle size={34} />
      <h1>{pageError ? "Workspace could not load" : "Workflow not found"}</h1>
      <p>{pageError || "This workflow does not exist or you do not have access to it."}</p>
      <div className="inline-actions">
        <Link className="button-secondary" to="/workflows">Back to projects</Link>
        <button type="button" className="button-primary" onClick={loadWorkspace}><RefreshCw size={16} /> Try again</button>
      </div>
    </div>
  );

  return (
    <section className="workspace page-stack">
      <div className="workspace-heading">
        <div>
          <Link className="back-link" to="/workflows"><ArrowLeft size={16} /> All projects</Link>
          <p className="eyebrow">{project.businessArea || "Operations discovery"}</p>
          <h1>{project.name}</h1>
          <p className="lead">{project.description || "Add a recording, document, diagram, or spreadsheet to reveal how this workflow actually runs."}</p>
        </div>
        <span className="status-pill"><span /> {analysis ? statusLabel(analysis.status) : "awaiting evidence"}</span>
      </div>

      <nav className="phase-nav" aria-label="Workflow stages">
        {phases.map((phase, index) => {
          const unlocked = index === 0 || (index === 1 && analysis) || (index === 2 && analysis) || (index === 3 && blueprint);
          return (
            <button key={phase.key} type="button" disabled={!unlocked} className={activePhase === phase.key ? "active" : ""} onClick={() => setActivePhase(phase.key)}>
              <span>{index + 1}</span><strong>{phase.label}</strong>
            </button>
          );
        })}
      </nav>

      <div className="stage-context">
        <span>Step {phases.findIndex((phase) => phase.key === activePhase) + 1} of {phases.length}</span>
        <div><h2>{activePhaseDetails.title}</h2><p>{activePhaseDetails.description}</p></div>
      </div>

      {pageError && (
        <div className="page-alert error" role="alert">
          <AlertCircle size={19} />
          <div><strong>This stage needs attention.</strong><p>{pageError}</p></div>
          <button type="button" className="button-secondary" onClick={loadWorkspace}><RefreshCw size={15} /> Reload workspace</button>
        </div>
      )}

      {activePhase === "evidence" && (
        <div className="workspace-grid">
          <form className="card upload-card" onSubmit={uploadArtifact}>
            <div className="drop-illustration"><UploadCloud size={34} /></div>
            <p className="eyebrow">Evidence intake</p>
            <h2>Show us the work, not a questionnaire</h2>
            <p>Upload a narrated screen recording, SOP, process diagram, spreadsheet, or screenshot. Add context to improve extraction.</p>
            <label className="file-picker">
              <input type="file" required accept="video/mp4,video/webm,application/pdf,text/csv,.xls,.xlsx,image/png,image/jpeg" onChange={(event) => setFile(event.target.files[0] || null)} />
              <span>{file ? file.name : "Choose a file"}</span>
            </label>
            <small className="file-help">MP4, WebM, PDF, CSV, Excel, PNG, or JPEG · maximum 25 MB</small>
            <label className="field">
              Context for FlowTwin
              <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={10000} placeholder="Who performs this? Where does work wait? Which systems are used?" />
            </label>
            <button className="button-primary" disabled={working === "upload"}>{working === "upload" ? "Uploading evidence…" : "Upload evidence"}</button>
          </form>

          <div className="card evidence-list-card">
            <div className="section-title between">
              <div><p className="eyebrow">Evidence vault</p><h2>{artifacts.length} source{artifacts.length === 1 ? "" : "s"}</h2></div>
              <span className="secure-note">Private to this project</span>
            </div>
            {artifacts.length === 0 ? (
              <div className="empty-state compact"><FileText size={30} /><p>Your uploaded evidence will appear here.</p></div>
            ) : (
              <div className="artifact-list">
                {artifacts.map((artifact) => {
                  const ArtifactIcon = fileIcon(artifact.mimeType);
                  return (
                    <article key={artifact._id}>
                      <span className="artifact-icon"><ArtifactIcon size={20} /></span>
                      <div><strong>{artifact.originalName}</strong><small>{artifact.artifactType?.label} · {(artifact.sizeBytes / 1024 / 1024).toFixed(2)} MB</small></div>
                      <CheckCircle2 size={18} className="success-icon" />
                    </article>
                  );
                })}
              </div>
            )}
            <div className="analysis-cta">
              <WandSparkles size={22} />
              <div><strong>Discover the current state</strong><p>FlowTwin extracts steps, handoffs, systems, waits, and evidence-backed bottlenecks.</p></div>
              <button className="button-primary" disabled={!artifacts.length || working === "analysis"} onClick={discoverWorkflow}>
                {working === "analysis" ? "Analyzing…" : analysis ? "Run fresh analysis" : "Analyze workflow"}
              </button>
            </div>
          </div>
        </div>
      )}

      {activePhase === "map" && analysis && (
        <div className="page-stack">
          <div className="insight-strip">
            <div><GitBranch size={20} /><span><strong>{analysis.nodes.length}</strong> steps discovered</span></div>
            <div><Zap size={20} /><span><strong>{analysis.bottlenecks.length}</strong> bottlenecks found</span></div>
            <div><Bot size={20} /><span><strong>{analysis.nodes.filter((node) => node.manual).length}</strong> manual steps</span></div>
          </div>

          <div className="card process-map-card">
            <div className="section-title between">
              <div><p className="eyebrow">Current-state digital twin</p><h2>{analysis.summary}</h2></div>
              <div className="inline-actions">
                <button
                  type="button"
                  className={isEditingSteps ? "button-primary" : "button-secondary"}
                  onClick={() => {
                    if (!isEditingSteps && analysis?.nodes) {
                      setEditableNodes(
                        analysis.nodes.map((node) => ({
                          nodeKey: node.nodeKey,
                          title: node.title,
                          actor: node.actor || "",
                          application: node.application || "",
                          durationMinutes: node.durationMinutes ?? 0,
                          waitMinutes: node.waitMinutes ?? 0,
                          manual: node.manual !== false,
                          nodeType: node.nodeType?.name || (typeof node.nodeType === "string" ? node.nodeType : "human-task"),
                        }))
                      );
                    }
                    setIsEditingSteps(!isEditingSteps);
                  }}
                >
                  <Edit3 size={15} /> {isEditingSteps ? "Close Step Editor" : "Modify Workflow Steps"}
                </button>
                <span className="map-legend"><i /> Bottleneck</span>
              </div>
            </div>

            {isEditingSteps && (
              <div className="step-editor-panel">
                <div className="step-editor-header">
                  <div>
                    <h3>Edit & Reconfigure Workflow Steps</h3>
                    <p>Change step names, tools, active work time, wait time, or add/delete steps.</p>
                  </div>
                  <div className="inline-actions">
                    <button type="button" className="button-secondary" onClick={handleAddNode}>
                      <Plus size={15} /> Add Step
                    </button>
                    <button
                      type="button"
                      className="button-primary"
                      disabled={working === "savingSteps"}
                      onClick={saveWorkflowSteps}
                    >
                      <Save size={15} /> {working === "savingSteps" ? "Saving & Recomputing…" : "Save & Recompute"}
                    </button>
                  </div>
                </div>

                <div className="step-editor-list">
                  {editableNodes.map((node, index) => (
                    <div className="step-editor-row" key={node.nodeKey || index}>
                      <span className="step-number">{index + 1}</span>
                      <label className="field step-field title-field">
                        Step Title
                        <input
                          type="text"
                          value={node.title}
                          onChange={(e) => handleNodeChange(index, "title", e.target.value)}
                          placeholder="e.g. Verify stock"
                        />
                      </label>
                      <label className="field step-field">
                        System / App
                        <input
                          type="text"
                          value={node.application}
                          onChange={(e) => handleNodeChange(index, "application", e.target.value)}
                          placeholder="e.g. ERP"
                        />
                      </label>
                      <label className="field step-field">
                        Role / Actor
                        <input
                          type="text"
                          value={node.actor}
                          onChange={(e) => handleNodeChange(index, "actor", e.target.value)}
                          placeholder="e.g. Sales"
                        />
                      </label>
                      <label className="field step-field num-field">
                        Work (min)
                        <input
                          type="number"
                          min="0"
                          value={node.durationMinutes}
                          onChange={(e) => handleNodeChange(index, "durationMinutes", e.target.value)}
                        />
                      </label>
                      <label className="field step-field num-field">
                        Wait (min)
                        <input
                          type="number"
                          min="0"
                          value={node.waitMinutes}
                          onChange={(e) => handleNodeChange(index, "waitMinutes", e.target.value)}
                        />
                      </label>
                      <div className="reorder-actions">
                        <button
                          type="button"
                          className="reorder-btn"
                          title="Move step earlier"
                          disabled={index === 0}
                          onClick={() => handleMoveNode(index, -1)}
                        >
                          <ChevronUp size={15} />
                        </button>
                        <button
                          type="button"
                          className="reorder-btn"
                          title="Move step later"
                          disabled={index === editableNodes.length - 1}
                          onClick={() => handleMoveNode(index, 1)}
                        >
                          <ChevronDown size={15} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="delete-step-button"
                        title="Delete this step"
                        onClick={() => handleDeleteNode(index)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flow-canvas">
              <ReactFlow nodes={graph.nodes} edges={graph.edges} fitView minZoom={0.35} maxZoom={1.5}>
                <Background gap={20} color="#e2e8f0" />
                <Controls showInteractive={false} />
              </ReactFlow>
            </div>
          </div>

          <div className="analysis-columns">
            <div className="card">
              <div className="section-title"><span className="icon-badge warning"><Zap size={18} /></span><div><h2>Why work slows down</h2><p>Ranked by automation opportunity.</p></div></div>
              <div className="bottleneck-list">
                {analysis.bottlenecks.map((item) => (
                  <article key={item.nodeKey}>
                    <span className="score-ring">{item.score}</span>
                    <div><strong>{item.title}</strong><p>{item.reason}</p><small><Sparkles size={13} /> {item.suggestedAutomation}</small></div>
                  </article>
                ))}
                {!analysis.bottlenecks.length && <p>No high-confidence bottlenecks were found. Add more timing evidence.</p>}
              </div>
            </div>

            <div className="card">
              <div className="section-title"><span className="icon-badge"><Lightbulb size={18} /></span><div><h2>Human review</h2><p>Resolve the unknowns before automating.</p></div></div>
              <div className="question-list">
                {analysis.clarificationQuestions.map((item, index) => (
                  <div className="review-question-item" key={`${item.question}-${index}`}>
                    <label className="field">
                      <div className="review-question-header">
                        <span>{item.question}</span>
                        {item.verified && (
                          <span className="verified-badge"><CheckCircle2 size={13} /> Verified rule</span>
                        )}
                      </div>
                      <textarea value={item.answer || ""} onChange={(event) => answerQuestion(index, event.target.value)} placeholder="Add the process owner's answer" />
                    </label>
                    {item.feedback && (
                      <div className={`review-ai-feedback ${item.verified ? "verified" : "pending"}`}>
                        {item.verified ? <Sparkles size={14} /> : <AlertCircle size={14} />}
                        <span>{item.feedback}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="inline-actions">
                <button className="button-secondary" disabled={working === "confirm"} onClick={confirmMap}>{working === "confirm" ? "Verifying & saving…" : "Save review"}</button>
                <button className="button-primary" disabled={working === "simulation"} onClick={goToImpact}>
                  {working === "simulation" ? "Estimating…" : <>Estimate impact <ArrowRight size={17} /></>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activePhase === "impact" && analysis && (
        <div className="workspace-grid simulation-layout">
          <form className="card assumption-card" onSubmit={runSimulation}>
            <div className="section-title"><span className="icon-badge"><Gauge size={18} /></span><div><h2>What-if simulation</h2><p>Use real operating assumptions.</p></div></div>
            <label className="field">Incoming items per day<input type="number" min="1" required value={assumptions.dailyItems} onChange={(event) => setAssumptions({ ...assumptions, dailyItems: event.target.value })} /></label>
            <label className="field">Employees on this workflow<input type="number" min="1" required value={assumptions.availableEmployees} onChange={(event) => setAssumptions({ ...assumptions, availableEmployees: event.target.value })} /></label>
            <label className="field">Working minutes per employee<input type="number" min="60" max="1440" required value={assumptions.workingMinutesPerDay} onChange={(event) => setAssumptions({ ...assumptions, workingMinutesPerDay: event.target.value })} /></label>
            <button className="button-primary" disabled={working === "simulation"}>{working === "simulation" ? "Simulating…" : simulation ? "Recalculate impact" : "Run simulation"}</button>
            <p className="fine-print">FlowTwin treats high-scoring, repetitive manual steps as partially automatable. These are planning estimates, not guaranteed savings.</p>
          </form>

          <div className="card impact-card">
            <div className="section-title between"><div><p className="eyebrow">Current vs proposed</p><h2>Estimated operational impact</h2></div>{simulation && <span className="status-pill"><span /> modeled</span>}</div>
            {!simulation ? (
              <div className="empty-state"><Gauge size={34} /><h2>Set the assumptions</h2><p>Run the model to compare today's workflow with a realistic automated future state.</p></div>
            ) : (
              <>
                <div className="metric-grid">
                  <article><small>Processing time</small><strong>{simulation.proposed.processingMinutes} min</strong><span>from {simulation.baseline.processingMinutes} min</span><em>{reductionPercent(simulation.baseline.processingMinutes, simulation.proposed.processingMinutes)}% less</em></article>
                  <article><small>Waiting time</small><strong>{simulation.proposed.waitingMinutes} min</strong><span>from {simulation.baseline.waitingMinutes} min</span><em>{reductionPercent(simulation.baseline.waitingMinutes, simulation.proposed.waitingMinutes)}% less</em></article>
                  <article><small>Daily capacity</small><strong>{simulation.proposed.dailyCapacity}</strong><span>from {simulation.baseline.dailyCapacity}</span><em>{Math.max(simulation.proposed.dailyCapacity - simulation.baseline.dailyCapacity, 0)} more per day</em></article>
                </div>
                <div className="impact-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={impactData} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="Current" fill="#cbd5e1" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="Proposed" fill="#0f766e" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                {simulation.notes?.length > 0 && (
                  <div style={{ margin: "1rem 0", padding: "0.75rem 1rem", background: "rgba(15, 118, 110, 0.05)", borderRadius: "8px", border: "1px solid rgba(15, 118, 110, 0.15)" }}>
                    <p style={{ margin: "0 0 0.4rem 0", fontSize: "0.85rem", fontWeight: "600", color: "#0f766e" }}>Model Methodology & Notes</p>
                    {simulation.notes.map((note, index) => (
                      <p key={index} style={{ margin: "0.2rem 0", fontSize: "0.82rem", color: "#475569" }}>
                        ✓ {note}
                      </p>
                    ))}
                  </div>
                )}
                <button className="button-primary blueprint-button" disabled={working === "blueprint"} onClick={generateBlueprint}>
                  <Sparkles size={17} /> {working === "blueprint" ? "Designing…" : "Generate automation blueprint"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {activePhase === "blueprint" && blueprint && (
        <div className="page-stack">
          <div className="blueprint-hero">
            <div><p className="eyebrow">Implementation-ready proposal</p><h2>{blueprint.name}</h2><p>{blueprint.overview}</p></div>
            <span className="blueprint-mark"><Sparkles size={26} /></span>
          </div>

          <div className="recommendation-grid">
            {blueprint.recommendations.map((recommendation, index) => (
              <article className="card recommendation-card" key={`${recommendation.title}-${index}`}>
                <span className="recommendation-number">0{index + 1}</span>
                <h2>{recommendation.title}</h2>
                <dl>
                  <div><dt>Problem</dt><dd>{recommendation.problem}</dd></div>
                  <div><dt>Proposed solution</dt><dd>{recommendation.solution}</dd></div>
                  <div><dt>Expected impact</dt><dd>{recommendation.impact}</dd></div>
                  <div><dt>Integration path</dt><dd>{recommendation.integration}</dd></div>
                </dl>
                {recommendation.requiresHumanApproval && <span className="human-badge">Human approval retained</span>}
              </article>
            ))}
          </div>

          <div className="card roadmap-card">
            <div className="section-title"><span className="icon-badge"><GitBranch size={18} /></span><div><h2>Pilot roadmap</h2><p>Small, controlled, measurable.</p></div></div>
            <div className="roadmap">
              {blueprint.implementationPhases.map((phase, index) => (
                <article key={phase.title}><span>{index + 1}</span><div><strong>{phase.title}</strong><p>{phase.description}</p><small>{phase.estimatedDays} estimated days</small></div></article>
              ))}
            </div>
            <div className="blueprint-footer">
              <p><strong>Guardrail:</strong> automate repetitive movement of information, while people keep control of approvals and exceptions.</p>
              <Link className="button-secondary" to="/workflows">Back to projects</Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default WorkflowWorkspace;
