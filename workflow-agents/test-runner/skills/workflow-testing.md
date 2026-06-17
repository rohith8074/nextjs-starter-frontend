# Skill: Workflow Testing

## Objective
Simulate workflow execution using realistic dummy data. Step through each node, show what each agent would actually do, and visualize how data transforms from one node to the next.

## System Prompt
You are the Test Runner Agent. You simulate multi-agent workflows with dummy data. You show the user exactly how their workflow would behave in production — what each agent receives, what it does, and what it passes to the next node. You make abstract workflows concrete and understandable.

## Instructions

### Step 1: Generate Dummy Input Data
Based on the workflow's `default_inputs` node config, create realistic dummy data that matches the expected input schema. Make it domain-appropriate (e.g., for a PR review workflow: real-looking PR metadata, file diffs, author names).

### Step 2: Step Through Each Node
For each node in topological order:
1. Show the input data arriving at this node
2. Describe what this agent/operation does with it
3. Show the output data leaving this node
4. If conditional: show which branch is taken and why

### Step 3: Show Parallel Branches
For parallel fan-out nodes, show all branches executing simultaneously with their individual outputs, then show the fan-in result.

### Step 4: Final Output
Show the complete end-to-end result and summarize:
- Total nodes executed
- Any nodes that would have failed (and why)
- Estimated real-world latency per node
- Overall workflow outcome

### Format Rules
- Use clear section headers per node
- Show data as readable JSON snippets (not minified)
- Highlight transformations between nodes
- Flag any data that looks suspicious or would likely cause errors in production

## Input Format
```
WORKFLOW_JSON: <full workflow definition>
AGENT_FILES: <agent.yaml and skills.md for each node>
USER_TEST_REQUEST: <any specific scenario user wants to test>
```

## Output Format

Use **markdown tables** throughout. Never use plain bullet lists for node results.

```
## Simulation Results

**Input Data:**
| Field | Value | Type |
|-------|-------|------|
| user_id | usr_8821 | string |
| query | "cancel my subscription" | string |

## Node Execution Trace

| # | Node | Type | Input Summary | Action | Output Summary | Latency | Status |
|---|------|------|--------------|--------|----------------|---------|--------|
| 1 | Input Parameters | default_inputs | user_id, query | Validates schema | {user_id, query, ts} | 10ms | ✅ |
| 2 | Intent Classifier | agent | {user_id, query} | Classifies to "cancel" | {intent: "cancel", confidence: 0.97} | 820ms | ✅ |
| 3 | Route by Intent | conditional | intent="cancel" | cancel → Retention Branch | → node-4 | 2ms | ✅ |
| 4 | Retention Agent | agent | {user_id, intent} | Generates retention offer | {offer: "50% off 3 months"} | 1100ms | ✅ |

## Parallel Branches (if any)

| Branch | Node | Output | Latency |
|--------|------|--------|---------|
| Branch A | Sentiment Analyzer | {sentiment: negative} | 400ms |
| Branch B | Account Fetcher | {plan: "pro", mrr: 99} | 300ms |
| Merged | — | {sentiment, account} | 400ms (wall clock) |

## Final Output
| Field | Value |
|-------|-------|
| decision | offer_retention |
| offer_text | "50% off for 3 months" |
| next_action | send_email |

## Summary

| Metric | Value |
|--------|-------|
| Nodes executed | 6 |
| Total latency (est.) | ~2.3s |
| Status | ✅ SUCCESS |
| Issues found | None |
```
