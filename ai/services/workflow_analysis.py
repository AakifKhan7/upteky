import csv
import io
import json
import os
import re


NODE_TYPES = {
    "human-task",
    "system-task",
    "manual-data-entry",
    "decision",
    "wait",
    "approval",
}

WORKFLOW_SCHEMA = {
    "type": "object",
    "properties": {
        "summary": {"type": "string"},
        "nodes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "nodeKey": {"type": "string"},
                    "title": {"type": "string"},
                    "description": {"type": "string"},
                    "actor": {"type": "string"},
                    "application": {"type": "string"},
                    "durationMinutes": {"type": "number"},
                    "waitMinutes": {"type": "number"},
                    "manual": {"type": "boolean"},
                    "nodeType": {"type": "string", "enum": sorted(NODE_TYPES)},
                    "evidence": {"type": "string"},
                },
                "required": [
                    "nodeKey",
                    "title",
                    "actor",
                    "application",
                    "durationMinutes",
                    "waitMinutes",
                    "manual",
                    "nodeType",
                ],
            },
        },
        "edges": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "sourceNodeKey": {"type": "string"},
                    "targetNodeKey": {"type": "string"},
                    "condition": {"type": "string"},
                },
                "required": ["sourceNodeKey", "targetNodeKey"],
            },
        },
        "clarificationQuestions": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["summary", "nodes", "edges", "clarificationQuestions"],
}


def slugify(value):
    normalized = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return normalized[:80] or "step"


def infer_application(text):
    applications = {
        "whatsapp": "WhatsApp",
        "excel": "Excel",
        "spreadsheet": "Spreadsheet",
        "erp": "ERP",
        "crm": "CRM",
        "email": "Email",
        "mail": "Email",
        "form": "Web form",
    }
    lowered = text.lower()
    for keyword, application in applications.items():
        if keyword in lowered:
            return application
    return "Manual process"


def infer_node_type(text):
    lowered = text.lower()
    if any(word in lowered for word in ["approve", "approval", "authorize"]):
        return "approval"
    if any(word in lowered for word in ["wait", "pending", "confirmation"]):
        return "wait"
    if any(word in lowered for word in ["copy", "enter", "excel", "spreadsheet"]):
        return "manual-data-entry"
    if any(word in lowered for word in ["if ", "check", "verify", "decide"]):
        return "decision"
    if any(word in lowered for word in ["automatically", "system", "api"]):
        return "system-task"
    return "human-task"


def split_steps(text):
    cleaned = re.sub(r"\s+", " ", text).strip()
    parts = re.split(r"\b(?:then|next|after that|afterwards)\b|[.;\n]", cleaned, flags=re.IGNORECASE)
    return [part.strip(" ,-:") for part in parts if len(part.strip(" ,-:")) >= 4]


def normalized_column(value):
    return re.sub(r"[^a-z0-9]", "", str(value).lower())


def row_value(row, aliases, default=""):
    normalized = {normalized_column(key): value for key, value in row.items() if key}
    for alias in aliases:
        value = normalized.get(normalized_column(alias))
        if value is not None and str(value).strip():
            return str(value).strip()
    return default


def numeric_value(value):
    try:
        return max(float(value or 0), 0)
    except (TypeError, ValueError):
        return 0


def workflow_from_csv(project, files):
    for uploaded_file in files:
        filename = str(getattr(uploaded_file, "name", ""))
        content_type = str(getattr(uploaded_file, "content_type", ""))
        if not filename.lower().endswith(".csv") and content_type != "text/csv":
            continue

        try:
            contents = uploaded_file.read()
            uploaded_file.seek(0)
            decoded = contents.decode("utf-8-sig", errors="replace")
            rows = list(csv.DictReader(io.StringIO(decoded)))
        except (AttributeError, csv.Error, UnicodeError):
            continue

        nodes = []
        used_keys = set()
        for index, row in enumerate(rows[:100]):
            title = row_value(row, ["step", "title", "activity", "task", "name"])
            if not title:
                continue
            node_key = slugify(title)
            if node_key in used_keys:
                node_key = f"{node_key}-{index + 1}"
            used_keys.add(node_key)
            node_type = infer_node_type(title)
            nodes.append(
                {
                    "nodeKey": node_key,
                    "title": title,
                    "description": "",
                    "actor": row_value(row, ["actor", "role", "owner", "performer"], "Operations team"),
                    "application": row_value(
                        row,
                        ["application", "system", "tool", "app"],
                        infer_application(title),
                    ),
                    "durationMinutes": numeric_value(
                        row_value(
                            row,
                            ["active_minutes", "processing_minutes", "duration_minutes", "duration", "minutes"],
                        )
                    ),
                    "waitMinutes": numeric_value(row_value(row, ["wait_minutes", "waiting_minutes", "wait"])),
                    "manual": node_type != "system-task",
                    "nodeType": node_type,
                    "evidence": filename,
                }
            )

        if len(nodes) >= 2:
            return {
                "summary": f"Current-state workflow for {project['name']} extracted from {filename}.",
                "nodes": nodes,
                "edges": [
                    {
                        "sourceNodeKey": nodes[index]["nodeKey"],
                        "targetNodeKey": nodes[index + 1]["nodeKey"],
                        "condition": "",
                    }
                    for index in range(len(nodes) - 1)
                ],
                "clarificationQuestions": [
                    "Which step requires a manager or customer approval?",
                    "What exceptions occur most often in this workflow?",
                ],
            }

    return None


def fallback_workflow(payload):
    project = payload["project"]
    artifact_notes = [
        artifact.get("notes", "").strip()
        for artifact in payload.get("artifacts", [])
        if artifact.get("notes", "").strip()
    ]
    artifact_text = " ".join(artifact_notes) or project.get("description", "")
    steps = split_steps(artifact_text)
    if len(steps) < 3:
        steps = [
            "Receive customer request on WhatsApp",
            "Copy request details into Excel",
            "Check availability in ERP",
            "Wait for production confirmation",
            "Prepare and send the quotation by email",
        ]

    nodes = []
    used_keys = set()
    for index, step in enumerate(steps[:20]):
        node_key = slugify(step)
        if node_key in used_keys:
            node_key = f"{node_key}-{index + 1}"
        used_keys.add(node_key)
        node_type = infer_node_type(step)
        lowered_step = step.lower()
        has_wait = any(word in lowered_step for word in ["wait", "pending", "confirmation"])
        nodes.append(
            {
                "nodeKey": node_key,
                "title": step[:1].upper() + step[1:],
                "description": "",
                "actor": "Operations team",
                "application": infer_application(step),
                "durationMinutes": 5,
                "waitMinutes": 30 if has_wait else 0,
                "manual": node_type != "system-task",
                "nodeType": node_type,
                "evidence": "Artifact notes or project description",
            }
        )

    edges = [
        {
            "sourceNodeKey": nodes[index]["nodeKey"],
            "targetNodeKey": nodes[index + 1]["nodeKey"],
            "condition": "",
        }
        for index in range(len(nodes) - 1)
    ]
    return {
        "summary": f"Current-state workflow for {project['name']} extracted from supplied context.",
        "nodes": nodes,
        "edges": edges,
        "clarificationQuestions": [
            "Which step requires a manager or customer approval?",
            "What exceptions occur most often in this workflow?",
        ],
    }


def gemini_workflow(payload, files):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None

    from google import genai
    from google.genai import types

    prompt = (
        "Extract the current business workflow from the supplied context and evidence. "
        "Do not invent integrations or a future-state workflow. Use short stable node keys, preserve sequence, "
        "identify actors, applications, active duration and waiting time, and ask targeted clarification questions. "
        f"Context: {json.dumps(payload, ensure_ascii=True)}"
    )
    contents = [prompt]
    total_bytes = 0
    for uploaded_file in files:
        data = uploaded_file.read()
        uploaded_file.seek(0)
        if total_bytes + len(data) > 50 * 1024 * 1024:
            continue
        total_bytes += len(data)
        contents.append(types.Part.from_bytes(data=data, mime_type=uploaded_file.content_type))

    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
        contents=contents,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_json_schema=WORKFLOW_SCHEMA,
        ),
    )
    return json.loads(response.text)


def normalize_workflow(result):
    nodes = []
    seen_keys = set()
    for index, node in enumerate(result.get("nodes", [])):
        title = str(node.get("title", "")).strip()
        if not title:
            continue
        node_key = slugify(str(node.get("nodeKey") or title))
        if node_key in seen_keys:
            node_key = f"{node_key}-{index + 1}"
        seen_keys.add(node_key)
        node_type = str(node.get("nodeType", "human-task")).strip().lower()
        nodes.append(
            {
                "nodeKey": node_key,
                "title": title,
                "description": str(node.get("description", "")).strip(),
                "actor": str(node.get("actor", "")).strip(),
                "application": str(node.get("application", "")).strip(),
                "durationMinutes": max(float(node.get("durationMinutes", 0) or 0), 0),
                "waitMinutes": max(float(node.get("waitMinutes", 0) or 0), 0),
                "manual": bool(node.get("manual", True)),
                "nodeType": node_type if node_type in NODE_TYPES else "human-task",
                "evidence": str(node.get("evidence", "")).strip(),
            }
        )

    node_keys = {node["nodeKey"] for node in nodes}
    edges = []
    for edge in result.get("edges", []):
        source = slugify(str(edge.get("sourceNodeKey", "")))
        target = slugify(str(edge.get("targetNodeKey", "")))
        if source in node_keys and target in node_keys and source != target:
            edges.append(
                {
                    "sourceNodeKey": source,
                    "targetNodeKey": target,
                    "condition": str(edge.get("condition", "")).strip(),
                }
            )

    if nodes and not edges:
        edges = [
            {
                "sourceNodeKey": nodes[index]["nodeKey"],
                "targetNodeKey": nodes[index + 1]["nodeKey"],
                "condition": "",
            }
            for index in range(len(nodes) - 1)
        ]

    return {
        "summary": str(result.get("summary", "Workflow extracted from supplied evidence.")).strip(),
        "nodes": nodes,
        "edges": edges,
        "clarificationQuestions": [
            str(question).strip()
            for question in result.get("clarificationQuestions", [])
            if str(question).strip()
        ],
    }


def detect_bottlenecks(nodes, edges):
    bottlenecks = []
    for node in nodes:
        lowered = f"{node['title']} {node['application']}".lower()
        score = 0
        reason = ""
        suggestion = ""
        if node["nodeType"] == "manual-data-entry" or any(word in lowered for word in ["copy", "excel"]):
            score = 88
            reason = "Information is manually transferred between systems, increasing time and error risk."
            suggestion = "Capture structured data once and synchronize it with the destination system."
        elif node["waitMinutes"] >= 20 or node["nodeType"] == "wait":
            score = min(95, 60 + int(node["waitMinutes"] / 5))
            reason = "The workflow pauses while another person or system provides information."
            suggestion = "Introduce a tracked request, notification, and escalation path."
        elif node["nodeType"] == "approval":
            score = 68
            reason = "A centralized approval can block every item in the queue."
            suggestion = "Use rule-based routing while retaining human approval for exceptions."
        elif node["manual"] and node["durationMinutes"] >= 10:
            score = 62
            reason = "A repetitive human task consumes significant active processing time."
            suggestion = "Standardize inputs and automate the repeatable portion of the task."

        if score:
            bottlenecks.append(
                {
                    "nodeKey": node["nodeKey"],
                    "title": node["title"],
                    "reason": reason,
                    "score": score,
                    "suggestedAutomation": suggestion,
                }
            )

    node_map = {node["nodeKey"]: node for node in nodes}
    for edge in edges:
        source = node_map.get(edge["sourceNodeKey"])
        target = node_map.get(edge["targetNodeKey"])
        if source and target and source["application"] != target["application"] and target["manual"]:
            if not any(item["nodeKey"] == target["nodeKey"] for item in bottlenecks):
                bottlenecks.append(
                    {
                        "nodeKey": target["nodeKey"],
                        "title": target["title"],
                        "reason": "The handoff moves work between applications and may require manual re-entry.",
                        "score": 58,
                        "suggestedAutomation": "Connect the systems or pass structured context between steps.",
                    }
                )

    return sorted(bottlenecks, key=lambda item: item["score"], reverse=True)


def analyze_workflow(payload, files=None):
    files = files or []
    result = None
    if os.getenv("GEMINI_API_KEY"):
        result = gemini_workflow(payload, files)
    if not result:
        result = workflow_from_csv(payload["project"], files) or fallback_workflow(payload)

    normalized = normalize_workflow(result)
    normalized["bottlenecks"] = detect_bottlenecks(normalized["nodes"], normalized["edges"])
    return normalized
