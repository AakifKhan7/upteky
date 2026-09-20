import math


def count_handoffs(nodes):
    return sum(
        1
        for index in range(len(nodes) - 1)
        if nodes[index].get("actor") and nodes[index + 1].get("actor")
        and nodes[index]["actor"] != nodes[index + 1]["actor"]
    )


def build_metrics(processing, waiting, handoffs, manual_steps, available_minutes):
    active_time = max(processing, 1)
    return {
        "processingMinutes": round(processing, 2),
        "waitingMinutes": round(waiting, 2),
        "handoffs": max(int(handoffs), 0),
        "manualSteps": max(int(manual_steps), 0),
        "dailyCapacity": max(math.floor(available_minutes / active_time), 0),
    }


def simulate_workflow(payload):
    nodes = payload["nodes"]
    assumptions = payload["assumptions"]
    bottleneck_keys = {
        item.get("nodeKey")
        for item in payload.get("bottlenecks", [])
        if float(item.get("score", 0) or 0) >= 60
    }
    processing = sum(float(node.get("durationMinutes", 0) or 0) for node in nodes)
    waiting = sum(float(node.get("waitMinutes", 0) or 0) for node in nodes)
    manual_steps = sum(1 for node in nodes if node.get("manual", True))
    handoffs = count_handoffs(nodes)
    available_minutes = assumptions["availableEmployees"] * assumptions["workingMinutesPerDay"]

    proposed_processing = 0
    proposed_waiting = 0
    automated_steps = 0
    for node in nodes:
        duration = float(node.get("durationMinutes", 0) or 0)
        wait = float(node.get("waitMinutes", 0) or 0)
        is_approval = "approv" in node.get("title", "").lower()
        targeted = node.get("nodeKey") in bottleneck_keys
        automatable = node.get("manual", True) and targeted and not is_approval
        if automatable:
            proposed_processing += duration * 0.35
            automated_steps += 1
        else:
            proposed_processing += duration
        proposed_waiting += wait * 0.25 if targeted else wait

    baseline = build_metrics(processing, waiting, handoffs, manual_steps, available_minutes)
    proposed = build_metrics(
        proposed_processing,
        proposed_waiting,
        max(handoffs - math.ceil(automated_steps / 2), 0),
        max(manual_steps - automated_steps, 0),
        available_minutes,
    )
    notes = [
        "Results are estimates based on confirmed step durations and supplied staffing assumptions.",
        f"The model evaluated {assumptions['dailyItems']} incoming items per day.",
        f"{automated_steps} high-scoring manual steps were treated as partially automatable.",
    ]
    return {"baseline": baseline, "proposed": proposed, "notes": notes}
