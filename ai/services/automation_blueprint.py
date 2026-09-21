def build_recommendation(bottleneck):
    title = bottleneck.get("title", "Workflow step")
    lowered = title.lower()
    requires_approval = "approve" in lowered or "approval" in lowered
    return {
        "title": f"Improve {title}",
        "problem": bottleneck.get("reason", "The step slows or fragments the workflow."),
        "solution": bottleneck.get(
            "suggestedAutomation",
            "Standardize the input and automate the repeatable portion of the step.",
        ),
        "impact": "Reduce manual effort, waiting time, and inconsistent handoffs.",
        "integration": "Express integration service or the client's approved business system API",
        "requiresHumanApproval": requires_approval,
    }


def build_blueprint(payload):
    project = payload["project"]
    analysis = payload["analysis"]
    bottlenecks = analysis.get("bottlenecks", [])
    high_score_keys = {
        item.get("nodeKey")
        for item in bottlenecks
        if float(item.get("score", 0) or 0) >= 60
    }
    recommendations = [build_recommendation(item) for item in bottlenecks[:8]]
    if not recommendations:
        recommendations = [
            {
                "title": "Standardize workflow inputs",
                "problem": "The process does not yet contain enough measured bottlenecks.",
                "solution": "Collect structured inputs and timing data before automating decisions.",
                "impact": "Improve process visibility and readiness for automation.",
                "integration": "FlowTwin intake and reporting",
                "requiresHumanApproval": True,
            }
        ]

    proposed_nodes = []
    for node in analysis["nodes"]:
        is_approval = "approv" in node.get("title", "").lower()
        automate = node.get("nodeKey") in high_score_keys and not is_approval
        proposed_nodes.append(
            {
                "nodeKey": node["nodeKey"],
                "title": node["title"],
                "actor": "Automation service" if automate else node.get("actor", "Process owner"),
                "application": "Integrated workflow" if automate else node.get("application", ""),
                "durationMinutes": round(float(node.get("durationMinutes", 0) or 0) * (0.35 if automate else 1), 2),
                "manual": not automate,
                "nodeType": "approval" if is_approval else "system-task" if automate else "human-task",
            }
        )

    overview = (
        "A controlled future-state workflow that automates high-confidence repetitive steps "
        "while retaining human review for approvals and exceptions."
    )

    verified_questions = [
        q for q in analysis.get("clarificationQuestions", [])
        if q.get("verified") or (q.get("answer") and len(str(q.get("answer")).strip()) >= 5)
    ]

    if verified_questions:
        rule_summaries = [f"{q['answer'].strip().rstrip('.')}" for q in verified_questions]
        overview += f" Incorporates verified rules from human review: {'; '.join(rule_summaries)}."

        for q in verified_questions:
            ans = q["answer"].strip()
            lowered = f"{q.get('question', '')} {ans}".lower()
            if any(k in lowered for k in ["approv", "manager", "discount", "threshold", "limit"]):
                # Enhance approval recommendation
                for rec in recommendations:
                    if "approv" in rec["title"].lower() or rec.get("requiresHumanApproval"):
                        rec["solution"] = f"Implement automated rule-based routing: {ans}. Auto-approve within limits, route exceptions to manager."
                        rec["problem"] = f"Centralized approval checkpoint governed by confirmed rule: {ans}."
            elif any(k in lowered for k in ["exception", "stock", "inventory", "unavailable"]):
                recommendations.append({
                    "title": "Automate exception handling & stock alerts",
                    "problem": f"Operational exceptions noted during review: {ans}.",
                    "solution": "Add automated pre-validation to detect stock or lead-time issues immediately before queueing orders.",
                    "impact": "Eliminate stalled workflows and reduce client wait time.",
                    "integration": "Express integration service with ERP API",
                    "requiresHumanApproval": False,
                })

    return {
        "name": f"{project['name']} automation blueprint",
        "overview": overview,
        "recommendations": recommendations,
        "proposedNodes": proposed_nodes,
        "proposedEdges": analysis.get("edges", []),
        "implementationPhases": [
            {
                "title": "Validate and measure",
                "description": "Confirm the process map, owners, exceptions, and baseline timings.",
                "estimatedDays": 3,
            },
            {
                "title": "Build the pilot",
                "description": "Implement the highest-value integration with approvals and audit logging.",
                "estimatedDays": 7,
            },
            {
                "title": "Pilot and improve",
                "description": "Run synthetic and limited real cases, compare results, and resolve exceptions.",
                "estimatedDays": 5,
            },
        ],
    }

