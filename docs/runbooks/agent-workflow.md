# Native Codex agent workflow

The primary agent automatically delegates substantial independent work under AGENTS.md.
Simple sequential tasks stay with the primary. This is native model-directed orchestration,
not a deterministic scheduler or a promise of reduced token cost.

## Launch and roles

Start a new Codex session in this trusted repository, or from any directory run:

```bash
bash <repository>/scripts/codex-orchestrator.sh
```

Then invoke the existing work skill with the active change number and optional Backlog ID. The launcher changes to the
repository and forwards normal Codex arguments. The primary uses the model and reasoning effort
from the user's Codex configuration, including `plan_mode_reasoning_effort` in Plan Mode.
Explicit client selections take precedence.
Use `/status` to inspect the primary session and `/subagents` to inspect its children.

| Role                  | Model / effort                      | Deliverable                                               |
| --------------------- | ----------------------------------- | --------------------------------------------------------- |
| Primary               | User selection                      | Scope, decomposition, integration, acceptance             |
| Unclassified subagent | GPT-6.2 Sol / user subagent default | Scoped work assigned by the primary                       |
| `explorer`            | GPT-6 Luna / high                   | A bounded code-path or dependency map with references     |
| `worker`              | GPT-6 Luna / high                   | Settled implementation in explicitly owned files          |
| `tester`              | GPT-6 Luna / high                   | Isolated reproduction or owned behavioral tests           |
| `architect`           | GPT-6.2 Sol / high                  | Cross-module design, dependencies and acceptance plan     |
| `reviewer`            | GPT-6.2 Sol / high                  | Independent findings on the completed scoped diff         |
| `escalation`          | GPT-6.2 Astra / high                | Difficult diagnosis or consequential risk decision advice |

The standalone `.codex/agents/*.toml` files supply `name`, `description` and
`developer_instructions`, plus each role's model and reasoning effort. Codex discovers these files;
no duplicate `[agents.<role>]` registry is needed. `explorer` and `worker` intentionally override
the built-in roles. The project sets the unclassified subagent model in `.codex/config.toml`.
The user's `agents.default_subagent_reasoning_effort` supplies the effort when configured.
The concurrency cap is **two children**, excluding the primary.

Use the project `reviewer` for independent change acceptance and `tester` for reproduction and
tests; a production fix found by a tester goes to a `worker` with file ownership. Global roles
(for example `code-reviewer`) are for repositories without these roles. Do not duplicate review or
test passes merely because several role names are available.

Custom role model/effort settings take precedence over the initial resolution from explicit
spawn settings, `[agents]` defaults and parent settings. Use a fresh or short context when
delegating. If an older running session cannot see these custom roles, start a new session;
do not claim role activation from the presence of TOML alone. If a model is unavailable, report
the failure and use the capable primary for the task; do not silently change model or retry forever.

Custom agents inherit the parent's live permissions. All read-only assignments must explicitly prohibit
mutations even when the parent runs with full access. No role increases production authority.

## Automatic execution loop

1. Parent resolves the authorized change/Backlog and dependencies through the existing work
   playbook. Append architect findings before acting. New scope uses the existing plan workflow.
2. Parent splits substantial work into concrete deliverables. Use an explorer only for a real
   unknown, or an architect for unsettled design. Run independent reads alongside useful local work.
3. Delegate settled implementation to workers with disjoint ownership. Normally use one writer
   plus a read-only child; a second writer is allowed only with demonstrably independent files and
   no shared generated outputs, fixtures, browser state or environment mutations. Serialize shared
   dependencies. Do not introduce worktrees/snapshots just to force parallelism.
4. Integrate completed writes before testing their behavior. A tester may write only assigned
   test/support files and run agreed isolated checks. The parent owns shared acceptance commands.
5. Obtain an independent reviewer for substantial implementation after the scoped diff settles.
   Parent resolves findings through a bounded worker follow-up or locally, then checks the affected
   behavior. Stop blind retries after two distinct failed attempts and consult `escalation` with
   reproduction, observations and rejected hypotheses. Ambiguous high-risk work goes there directly.
6. Parent runs one affected Critical for the coherent target set, performs repository hygiene,
   updates Backlog status and reports remaining gaps. Do not repeat worker evidence without changed
   inputs or a concrete concern. Local ship/release remain separately authorized workflows.

Skip any role that has no useful deliverable. Children never spawn children or run a separate
complete `/work` cycle. Only the parent updates the Backlog, changes branches, commits, merges,
pushes, operates Docker, cleans artifacts or releases. A technical `architect` is advisory and
cannot grant the human architect's approval. Permission failures follow AGENTS.md immediately.

Every assignment contains:

- Backlog ID, expected result and acceptance criteria.
- Exact owned files or a read-only boundary; dependencies and forbidden operations.
- Relevant contract paths and concise context; avoid entire conversation dumps.
- Permitted focused checks, and the reminder: you are not alone; preserve others' edits.
- Required return: files changed, concise evidence, commands/results, risks and blockers.

Reuse an existing child for a related correction. Finish or close completed child threads when
the client supports it; avoid holding idle threads against the cap. Parent work must not duplicate
a completed exploration. Deterministic commands belong in existing runners, not extra model turns.

## Verification and handoff

For config changes, parse TOML, use the installed Codex strict-config loader, inspect available
roles/model settings in a fresh session, and run a small read-only delegation smoke. A catalog
entry proves advertised availability; a successful child turn proves that model route responded.
Inspect runtime metadata when asserting the selected model; a model's self-report is not proof.
Do not read secrets or run app gates for agent configuration. For the shell launcher use the
repository `pnpm lint:shell` command and verify argument forwarding. Configuration-only sessions
produce no build outputs and skip `make clean`.

Resume the active change and its assigned Backlog in a new session; preserve existing edits.

When a real change feels slow, report the dominant step (the gate summary prints seconds per
group). Do not create a benchmark platform, force all roles to run, or claim cost savings without
usage data.

For Codex configuration details, see the OpenAI guides to
[subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) and
[configuration precedence](https://learn.chatgpt.com/docs/config-file/config-basic#configuration-precedence).
