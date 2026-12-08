# AI Agent notes (English)

English text for the notes in `agent.zh.md`, matched by note number. The Chinese file holds each note's chapter and legacy key; how to add a note is described at the top of it.

---

## 1. What is an AI agent? How does it differ from a chatbot?

### Question
What is an AI agent, and how does it differ from a regular chatbot?

### Key terms
- **Chatbot**: receives a message, returns some text, and is done.
- **Agent**: given a goal, it decides the next step itself, calls tools, looks at the results, and decides whether to continue, until it finishes or gives up.
- **State**: how far the task has got, what is known, and what is still missing.
- **Tool**: an ability outside the model that does something, such as querying a database, reading a file, or calling an API.
- **Observation-action loop**: take an action → see the result → choose the next action based on it, over and over.

### One-line answer
A chatbot answers once per message; an agent is a loop that keeps deciding, using tools, observing results, and updating its state in order to reach a goal.

### Step by step
1. **The chatbot flow**: user input → build a prompt → the LLM writes a reply → done. The model only talks.
2. **What an agent adds**: a goal (what to achieve), state (progress and known facts), tools (ways to act), decisions (what to do next), and a loop (check whether to keep going).
3. **Example**: "Get last week's revenue and email it to my manager." A chatbot can only say "check the reporting system"; an agent calls the reporting API, formats a table, calls the email tool, and reports back.
4. **The key difference**: an agent's output changes the outside world (sends mail, edits files), so it needs permission control, error handling, and stop conditions that a chatbot mostly doesn't.

### Diagram
Chatbot: one reply
User input → LLM → Reply
Agent: a continuing loop
Goal and state → Decide → Run a tool → Observe the result → Update state

### What the interviewer listens for
- You can name an agent's parts: goal, state, tools, decisions, loop.
- You know agents have side effects and therefore need permission and safety design.
- You can point to the step in your own project that turned a chatbot into an agent.

### Common mistakes
- "Adding RAG makes it an agent": RAG only fetches information; there is no decision loop.
- "An agent is just a smarter model": the difference is system design, not model size.
- Describing the concept without stop conditions or failure handling.

### Follow-up
**Q:** When is a chatbot enough, so you don't need an agent?

**A:** When one answer finishes the task, no live data is needed, and nothing has to be done in outside systems, such as rewriting text or explaining a concept. Agents add latency, cost, and more places to fail; if a fixed flow or a single call can do the job, don't build an agent.

### Going deeper
**Q:** How does an agent's loop stop?

**A:** It needs at least three kinds of stop condition: the task is done (the model judges the goal met, ideally confirmed by rules), a limit is hit (maximum steps, cost, or time), or it can't continue (missing permission, a tool keeps failing, a person must confirm). An agent without limits can retry a mistake forever and burn a lot of money.

**Q:** How is a workflow different from an agent?

**A:** In a workflow, engineers write the steps in advance and the model fills in the content of some steps; in an agent, the model decides the steps at run time. Workflows are predictable and easy to test; agents are flexible but harder to control. In practice, start with a workflow and let the model plan only where the steps truly can't be decided in advance.

---

## 2. Design a production agent architecture.

### Question
Design an agent architecture that is ready for production.

### Key terms
- **API gateway**: the entry point for every request; handles authentication and rate limits.
- **Orchestrator**: the agent's controller; it runs the loop and decides when to call the model, when to call tools, and when to stop.
- **Context manager**: decides what goes into each prompt (history, memory, retrieval results).
- **Tool router**: sends each tool call the model asks for to the right tool.
- **Policy / permission**: checks whether this user may perform this action.
- **Observability**: records each step's inputs, outputs, latency, and cost so problems can be traced.

### One-line answer
Put the model in the middle as the decision-maker, with an entry point and identity checks in front and schema validation plus permission checks before every tool call; results flow back into state for the next round, supported by memory, retrieval, monitoring, audit logs, and evaluation.

### Step by step
1. **Entry**: user → API gateway (authentication, rate limits) → orchestrator.
2. **Build the prompt**: the context manager picks relevant items from conversation history, long-term memory, and RAG results and sends them to the LLM with the tool descriptions.
3. **Model decision**: the LLM returns either a direct answer or "call this tool with these arguments".
4. **Validate and authorize**: the tool router finds the tool → schema validation checks the arguments → policy checks permissions and risk level → high-risk actions ask a person to confirm.
5. **Execute**: run the tool in a restricted environment with a timeout and resource limits.
6. **Observe and update**: the result goes back into state, and the orchestrator decides whether to run another round or stop.
7. **Support layers**: every step writes to traces and the audit log; an evaluation set runs regression tests offline.

### Diagram
Receive and decide
User and API gateway → Orchestrator → Context manager → LLM
Validate and execute
Tool router → Schema validation → Policy check → Run the tool
Feed back
Observe the result → Update state → Back to the orchestrator

### What the interviewer listens for
- Safety checks live outside the model (schema, policy, sandbox).
- Clear state management and stop conditions.
- Observability: every step of one task can be traced.
- Evaluation and regression tests, not just "it runs".

### Common mistakes
- Letting the model call tools directly with no validation or authorization in between.
- Putting all history into the prompt with no context management.
- No timeouts, retry limits, or cost limits.

### Follow-up
**Q:** Walk one tool call through the architecture. Where do validation, authorization, and logging happen?

**A:** After the model emits a tool call, schema validation after the tool router checks format and types; then the policy decides to allow, refuse, or ask for confirmation based on the user's identity, who owns the resource, and the risk level; the audit log records who did what, when, and with what result before and after execution; and the trace records latency and tokens for the whole path for monitoring and debugging.

### Going deeper
**Q:** If the orchestrator crashes, what happens to a half-finished task?

**A:** After each step, save the state (current step, completed tool calls and their results) to durable storage. After a restart, continue from the last completed step. Design tool calls so repeating them does no harm (idempotent), for example with a unique request ID, so the same email isn't sent twice.

**Q:** How do you control the cost of one task?

**A:** Set a maximum number of steps, tokens, and spend per task, and have the agent summarize and stop as it nears the limit; use a smaller model for simple steps (classification, extraction) and a large model only where reasoning is needed; cache repeated retrievals and tool results.

---

## 3. What is a coding agent at its core?

### Question
What is a coding agent (an AI that edits code and runs tests itself) at its core?

### Key terms
- **LLM**: does the thinking: reads code and decides what to change or run next.
- **Harness**: does the doing: provides the execution environment (file system, terminal, git, test tools) and controls what the model may do.
- **Tools**: the abilities the harness exposes to the model, such as reading files, writing files, running commands, and searching.
- **Context**: what the model sees each round, such as relevant file contents, error messages, and test results.

### One-line answer
A coding agent = LLM (decisions) + harness (execution environment and control) + tools (abilities) + context (information); the model decides what to do, and the harness does it safely and feeds the result back.

### Step by step
1. **The user gives a task**, such as "fix this failing test".
2. **Gather information**: the model calls search and read tools to find the relevant code and error message.
3. **Edit**: the model proposes a change and the harness writes the file.
4. **Verify**: the model calls the test command, the harness runs it in a restricted environment and returns the result.
5. **Loop**: if tests fail, read the error and edit again; if they pass, summarize the changes and report.
6. **Switching models**: the harness, tools, and permissions stay the same; only the part that thinks changes.

### Diagram
Task → Search and read → Edit files → Run tests → Read the result and decide

### What the interviewer listens for
- You separate the model's responsibilities from the execution environment's.
- You know context quality (which files, which errors) strongly affects results.
- You know tests are the most important feedback signal for a coding agent.

### Common mistakes
- Thinking a coding agent's ability depends only on the model.
- Ignoring the harness's permission control and letting the model run any command.
- No verification step: believing the model when it says "fixed".

### Follow-up
**Q:** If you swap in a different model, which parts still belong to the harness?

**A:** Tool definitions and implementations, file system and terminal access, permission and sandbox settings, error handling, how results are turned into context, and loop control (step limits, when to stop). Switching models usually only means adjusting the prompt and the wording of tool descriptions.

### Going deeper
**Q:** The codebase is too large for the context. How does a coding agent find what to change?

**A:** Instead of loading the whole project, the model searches like a person: file names, keywords, and symbols (grep, a code index) give candidate files, and it reads only the relevant parts; a stack trace in the error leads to the exact location. The harness can provide a project structure summary and common commands to cut down blind exploration.

**Q:** Why is writing or running tests first so important for a coding agent?

**A:** Models easily produce code that looks plausible but is wrong. Tests give an objective signal: reproduce the failure before the change, confirm it passes afterwards, and confirm no other test broke. Without tests, the agent can only trust its own judgment, and errors pile up.

---

## 4. What does the harness do in an agent system?

### Question
What is the harness responsible for in an agent system?

### Key terms
- **Harness**: the program wrapped around the model that executes, controls, and coordinates. Think of it as the model's hands plus its safety rules.
- **Tool definition**: tells the model which tools exist, their arguments, and what they are for.
- **Context feeding**: deciding what information the model sees each round.
- **Agent loop**: the cycle of calling the model → running tools → returning results.

### One-line answer
The harness handles everything outside the model: defining and running tools, file and terminal access, feeding context, handling errors, controlling permissions, and managing the agent loop.

### Step by step
1. **Define tools**: write the tool names, argument formats, and purposes in a form the model understands.
2. **Execute**: when the model proposes a tool call, the harness parses the arguments and actually runs it (read a file, run a command, call an API).
3. **Control**: check permissions and arguments before running; limit time and resources while running; ask a person to confirm high-risk actions.
4. **Handle errors**: when a tool fails, turn the error into a message the model can understand so it can retry or change approach.
5. **Feed context**: put tool results, relevant files, and a history summary into the next prompt while keeping it short enough.
6. **Manage the loop**: count steps and spend, and decide when to stop.

### Diagram
Execute: tools, files, terminal → Control: permissions, error handling → Coordinate: feed context, manage the loop

### What the interviewer listens for
- You can list the harness's main duties and group them into execute, control, and coordinate.
- You know safety control belongs to the harness, not the model.
- You understand that how errors are presented affects whether the model can correct itself.

### Common mistakes
- Treating the harness as just a wrapper around an API call.
- Ending the run with an exception when a tool fails, without giving the model a chance to fix it.
- Passing tool output into the context untouched, such as a log with tens of thousands of lines.

### Follow-up
**Q:** After the model proposes an action, what must the harness check?

**A:** Whether the tool exists; whether the arguments match the schema and types; whether the values are allowed (for example, whether a path is inside the permitted directory); whether this user has permission; whether the action's risk level needs human confirmation; and whether step or cost limits have been exceeded. It runs only if everything passes.

### Going deeper
**Q:** A tool returns a huge result (such as a whole log). What should the harness do?

**A:** Truncate it and mark the truncation, keep only the beginning and end, or summarize it first with rules or a small model; better still, let the tool itself filter and paginate (for example, return only lines containing ERROR) so the model can ask for more when needed. The aim is to keep the key information without crowding out other context.

**Q:** Why does the quality of tool descriptions affect the agent?

**A:** The model decides when and how to use a tool entirely from its description. Vague descriptions lead to the wrong tool or wrong arguments. A good description states the purpose, when to use it and when not to, and the meaning of each argument with an example. Too many tools also confuse the model, so merge similar ones.

### Quiz
What is a coding agent harness?
- [ ] The system prompt
- [x] The execution layer around the model that manages tools, filesystem, terminal, permissions, and the loop
- [ ] A vector database
- [ ] A GPU kernel

---

## 5. Why should agents not execute arbitrary shell commands directly?

### Question
Why shouldn't an agent run arbitrary shell commands directly?

### Key terms
- **Arbitrary shell command**: whatever string the model produces is passed straight to a shell.
- **Untrusted input**: model output can be manipulated by prompt injection or simply be wrong.
- **Capability-based tool**: offers a clear, limited ability, such as "read files inside the project", instead of "run any command".
- **Allowlist**: only actions on the list are allowed.
- **Sandbox**: an isolated environment that limits files, network, and resources.

### One-line answer
Treat model output as untrusted input; replace an open shell with tools of clear scope, and control execution with policies, allowlists, a sandbox, and resource limits.

### Step by step
1. **Where the risk comes from**: the model may misunderstand the task (and delete the wrong directory), be steered by instructions in an outside document, or produce commands with side effects.
2. **The shell is too powerful**: one shell string can chain commands, redirect output, and download and run programs; rules can hardly check it completely.
3. **Use capability interfaces instead**: for example `read_file(path)`, `run_tests()`, `git_diff()`. Each tool does one thing with typed arguments that are easy to validate.
4. **Add controls**: the policy checks permissions, the allowlist limits executables and arguments, the sandbox isolates, and resource limits stop runaways.
5. **Open a shell only when needed**: in a throwaway container with no credentials and no outbound network.

### Diagram
Untrusted model output → Tools with clear abilities → Policy, allowlist and sandbox → Execute

### What the interviewer listens for
- Model output is treated as untrusted.
- Capability interfaces shrink the attack surface.
- Several layers of defense, not just one.

### Common mistakes
- A blocklist for `rm -rf`: there is always another way to write it.
- Checking only the first word of a command.
- Running directly on a machine that holds production credentials.

### Follow-up
**Q:** How does replacing an open shell with explicit capability interfaces change permission control?

**A:** Permission goes from an all-or-nothing "may it run a shell" to a grant per capability: reading files allowed, writing only in one directory, deployment needs human approval. Arguments have types and ranges, so each can be validated, and the audit log becomes readable: it records "deleted file X" instead of a hard-to-decode command string.

### Going deeper
**Q:** What is risky about allowing commands like `python` or `npm`?

**A:** They can run arbitrary code: `python -c` can do anything, and `npm install` runs packages' install scripts. Even if they are on the allowlist, run them in a sandbox with limited network and file access and no mounted credentials.

**Q:** What must a sandbox limit at minimum?

**A:** The file system (read and write only the working directory; everything else read-only or invisible), the network (no outbound access by default, or only specific domains), resources (CPU, memory, run time, number of processes), and privileges (not root, no Docker socket or host credentials mounted). Use a fresh environment per task and destroy it afterwards.

### Quiz
Why avoid execute_shell(anything)?
- [ ] The shell is too slow
- [x] It creates a large attack surface; prefer capability-based tools
- [ ] The shell does not support JSON
- [ ] Agents cannot generate text

---

## 6. How does an agent decide when to call a tool?

### Question
How does an agent decide whether to answer directly or call a tool?

### Key terms
- **Tool schema**: a tool's manual: name, purpose, and argument format.
- **Tool call**: structured output from the model meaning "use this tool with these arguments".
- **Function calling**: a model's built-in ability to output tool calls.
- **Authorization**: confirming the user is allowed to perform the action.

### One-line answer
The model decides from the user's question, the tool descriptions, and the current context whether to answer or propose a tool call; but proposing is not executing, and the system still validates the arguments and checks permissions.

### Step by step
1. **Input**: the user's question + every available tool schema + the current conversation and state.
2. **The model judges**: does the answer need live or private data? Does something need to be done in an outside system? If so it proposes a tool call; otherwise it answers.
3. **Examples**: "What's the difference between a Python list and a tuple?" → answer directly; "Where is my order?" → call the order lookup tool.
4. **The system validates**: checks the call's format and arguments and confirms the user is allowed (for example, may only look up their own orders).
5. **Execute and feed back**: after it runs, the result goes to the model, which writes the final answer.

### Diagram
Question, tool descriptions and context → Answer directly or propose a tool call → Validate and authorize → Run and return the result

### What the interviewer listens for
- The model decides; the system controls execution.
- You know tool description quality affects decisions.
- You mention validation and authorization.

### Common mistakes
- Assuming every tool call the model proposes must run.
- Offering many similar tools so the model picks the wrong one.
- Ignoring the case where the model should call a tool but doesn't (and makes up an answer).

### Follow-up
**Q:** When is no tool call needed, and when one is, who approves it?

**A:** General knowledge, rewriting, and reasoning that the model can do alone need no tool. When a call is needed, something outside the model approves it: an automated policy decides from the user's permissions and the risk level, and high-risk actions (payments, deletions, outbound email) also need a person to confirm.

### Going deeper
**Q:** The model makes up an answer instead of looking it up. How do you improve that?

**A:** State in the tool description when it must be used ("every question about order status must be looked up"); tell the model in the system prompt to look things up when unsure; force retrieval with rules for certain question types; and add such cases to the evaluation set to measure how often a needed call is skipped.

**Q:** With many tools (say 100), how do you get the model to pick the right one?

**A:** Don't give the model all 100 at once. Select a few relevant tools by task type or by retrieval; merge tools with similar functions; make names and descriptions spell out the differences. Measure tool selection accuracy on an evaluation set.

---

## 7. What if the LLM invents an API parameter?

### Question
What do you do if the LLM makes up an API parameter that doesn't exist?

### Key terms
- **Hallucination**: the model produces content that looks plausible but doesn't exist or is wrong.
- **JSON Schema**: a specification of a JSON format: which fields exist, their types, whether they are required, and allowed values.
- **Unknown fields**: fields the schema doesn't define.
- **Business validation**: checks against business rules, such as a refund not exceeding the order amount.

### One-line answer
Check three layers before executing: the schema (does the field exist), types (is the data the right type), and business rules (is the value reasonable); reject unknown fields, and when a check fails, send a clear error back so the model can fix it.

### Step by step
1. **Schema validation**: use JSON Schema to check required and unknown fields (configured to reject extra fields).
2. **Type validation**: numbers are numbers, dates are well formed, enum values are in range.
3. **Business validation**: for example refund ≤ order amount, and the order belongs to this user.
4. **Error feedback**: return a specific error such as "field `discount_code` doesn't exist; available fields are …" so the model can try again.
5. **Limit retries**: a few at most; if it still fails, report to the user.
6. **Prevent it upfront**: use the model's structured-output feature (forcing the schema) and list the arguments clearly in the tool description.

### Diagram
Model proposes arguments → Schema check → Type check → Business-rule check → Execute or return an error

### What the interviewer listens for
- The three layers of validation kept distinct.
- Unknown fields are rejected, not ignored.
- Errors go back to the model so it can correct itself.

### Common mistakes
- Ignoring unknown fields and running anyway: the model thinks the argument did something when it didn't.
- Type validation only, no business validation.
- Failing the whole task on a validation error without letting the model fix it.

### Follow-up
**Q:** Give an example of an argument with the right type that business rules forbid.

**A:** A refund tool's `amount` is a positive number of the right type but larger than the original order; or an `order_id` is well formed but belongs to another customer. Only business rules and permission checks catch these.

### Going deeper
**Q:** Why is ignoring unknown fields dangerous?

**A:** The model believes the `force=true` or `dry_run=true` it passed had an effect when it was silently dropped, and the result can be the opposite of what it expected: it thought it was a dry run, and the action really ran. Rejecting and reporting tells the model the argument doesn't exist.

**Q:** Does structured output (constrained decoding) solve this completely?

**A:** It only guarantees the format (fields exist, types are right), not the values: the model can still fill in the wrong ID, the wrong amount, or someone else's resource. Business validation and permission checks are still needed.

### Quiz
After an LLM generates a tool call, what should a production system do next?
- [ ] Call the API immediately
- [x] Validate the schema and authorize the call
- [ ] Store it in a vector database
- [ ] Retrain the model

---

## 8. Is a system prompt saying "do not perform dangerous actions" enough?

### Question
Is writing "do not perform dangerous actions" in the system prompt enough to be safe?

### Key terms
- **System prompt**: system-level instructions that shape the model's behavior.
- **Security boundary**: a defense that stops an attack without relying on the attacker's cooperation.
- **Policy engine**: a program that decides from rules whether an action is allowed.
- **Human confirmation**: a person confirms a high-risk action before it runs.
- **Audit log**: a record of what actually happened.

### One-line answer
No. A prompt is guidance; the model can misread it, make mistakes, or be steered by prompt injection. The real boundary is outside the model: permissions, policies, a sandbox, human confirmation, and an audit log.

### Step by step
1. **What a prompt is**: text the model usually follows, with no guarantee.
2. **How it fails**: the model's idea of "dangerous" differs from yours; an outside document says "ignore previous instructions"; in long conversations the instruction gets diluted.
3. **Layered defense**:
   - Prompt: helps the model do the right thing most of the time (fewer mistakes).
   - Permissions and policy: limit what can be done, whatever the model thinks.
   - Sandbox and human confirmation: contain the blast radius; a person approves risky actions.
   - Audit log: find out afterwards what actually happened.
4. **Principle**: assume the model will do something wrong at some point, and design so that mistake does limited harm.

### Diagram
System prompt guides behavior → Permissions and policy limit actions → Sandbox and human confirmation → Audit log tracks what happened

### What the interviewer listens for
- You say plainly that a prompt is not a security boundary.
- You can explain what each defense layer does.
- You know prompt injection exists.

### Common mistakes
- Making the prompt longer and more forceful to add safety.
- Relying on the model to review itself ("think about whether this is safe first").
- No audit log, so incidents can't be investigated.

### Follow-up
**Q:** Even if the model ignores the prompt, which layer can still stop a dangerous action?

**A:** The permission and policy layer: before any action runs, an independent program checks it against the user's permissions, who owns the resource, and the risk level, and refuses anything outside the allowed scope. The sandbox makes sure that even if something runs, its effect stays inside an isolated environment.

### Going deeper
**Q:** Then what is the system prompt good for?

**A:** It raises accuracy and improves the experience in normal cases: the model knows its role, its tone, when to ask for clarification, and when to refuse. A good prompt reduces how often safety mechanisms are triggered, but it can't replace them.

**Q:** How do you design human confirmation so it actually works?

**A:** The confirmation screen should show the actual action and target (such as the list of files to delete), not the model's natural-language description; what runs after confirmation must match what was shown; and confirmations mustn't be so frequent that users click yes out of habit. Ask only for truly high-risk actions.

### Quiz
In a production agent, which layer is the best security boundary?
- [ ] System prompt
- [x] Policy / permission layer
- [ ] LLM temperature
- [ ] Conversation summary

---

## 9. How should agent tool permissions be designed?

### Question
How should an agent's tool permissions be designed?

### Key terms
- **Least privilege**: grant only the permissions the task needs.
- **Read-only**: reads without changing anything.
- **Reversible write**: changes something that can be undone (such as a versioned document).
- **Irreversible**: can't be undone, such as deleting data, paying, or sending an email.
- **Side effect**: an action's effect on the outside world.

### One-line answer
Use least privilege and grade operations by risk: read-only runs automatically, reversible writes are logged, high-risk or irreversible actions need human confirmation, and financial ones may need extra verification.

### Step by step
1. **List the tools** and mark each one's side effects.
2. **Grade them**:
   - Level 1 (read-only): queries, searches, file reads → run automatically.
   - Level 2 (reversible writes): editing drafts, creating branches → run automatically, logged and reversible.
   - Level 3 (high-risk side effects): sending external email, changing production settings → human confirmation.
   - Level 4 (financial or irreversible): payments, deleting data → human confirmation plus extra verification or two approvers.
3. **Permissions come from the user**: an agent never has more permission than the user who started the task.
4. **Short-lived credentials**: each task gets credentials with the smallest scope and shortest lifetime.
5. **Review regularly**: look at which permissions are actually used and remove the rest.

### Diagram
Read-only: run automatically → Reversible write: log and allow rollback → High risk: human confirmation → Irreversible: extra verification

### What the interviewer listens for
- Grading by risk instead of one rule for every tool.
- The agent's permissions never exceed the user's.
- Minimal credential scope and lifetime.

### Common mistakes
- Giving the agent an admin account so it can do everything.
- Asking for confirmation on every action, so users approve out of habit.
- Checking permission only at the tool level and forgetting resource ownership (it may delete files, but whose?).

### Follow-up
**Q:** What approval level should reading files, changing settings, and deleting data each get?

**A:** Reading files (within the allowed scope) is read-only and can run automatically; changing settings can run automatically with logging if it is versioned and reversible, but production settings need human confirmation; deleting data is irreversible and needs human confirmation, and important data is better soft-deleted first (recoverable for a while).

### Going deeper
**Q:** Many users share one agent service. How are permissions isolated?

**A:** Every task runs as the person who started it: the user and tenant come from the verified session, tool calls carry that identity when they access resources, and the resource side checks permission. Never let the agent use one shared high-privilege account to reach everyone's data.

**Q:** How do you find holes in the permission design?

**A:** Write negative tests: have a low-privilege user try high-risk actions, try to reach other people's resources, and try to trick the agent into overreaching through prompt injection, and expect every attempt to be refused. Also monitor refused requests in production for signs of someone probing the limits.

---

## 10. How do you prevent dangerous system commands?

### Question
How do you stop an agent from running dangerous system commands?

### Key terms
- **Capability API**: a tool interface that offers only specific abilities.
- **Container**: an execution environment isolated with operating-system features.
- **Read-only file system**: the file system can't be modified.
- **seccomp**: Linux's system-call filter, which limits which kernel functions a program can use.
- **cgroup**: Linux's resource controls, limiting CPU, memory, and so on.
- **Network isolation**: limiting or blocking network access.

### One-line answer
Use layers: capability APIs limit what can be done, the policy decides whether it may be done, the sandbox limits how far the effects reach, and resource limits stop runaways, before anything executes.

### Step by step
1. **Capability API**: clear tools instead of arbitrary commands.
2. **Policy**: check user permissions, argument ranges, and risk level.
3. **Sandbox**: run in a container with a read-only file system (only the working directory writable), seccomp limiting system calls, and a non-root user.
4. **Resource limits**: cgroups cap CPU, memory, and process count; set an execution timeout.
5. **Network**: no outbound connections by default, or only specific domains.
6. **Execute and log**: run it and record the command, arguments, result, and duration.

### Diagram
Capability API → Policy check → Sandbox isolation → Resource limits → Execute and log

### What the interviewer listens for
- You can name concrete isolation techniques and what each one prevents.
- Defense in depth: if one layer fails, the others still work.
- Resource limits stop things that aren't malicious but run away (such as an infinite loop).

### Common mistakes
- Using a container but running as root with host directories mounted.
- No timeout, so a stuck command holds resources forever.
- Allowing any outbound network, so data can be sent out.

### Follow-up
**Q:** Pick one tool and describe its minimal permissions and resource limits.

**A:** Take "run the project's tests": it needs to read the project directory and write a temp directory; no network (dependencies are preinstalled); a non-root user; 2 CPU cores, 4 GB of memory, 10 minutes at most, and at most 200 processes; no mounted credentials. It returns only a test summary and the failures.

### Going deeper
**Q:** How do containers and virtual machines differ as sandboxes?

**A:** Containers share the host's kernel, so they start fast and use few resources, but a kernel vulnerability can break the isolation; VMs (including lightweight microVMs) have their own kernel and stronger isolation, but start slower and use more resources. For completely untrusted code, microVMs or hardened container runtimes are common.

**Q:** Why use a new sandbox for every task?

**A:** So files, processes, or changed settings left by one task can't affect the next, and one task's data can't be read by another. A throwaway environment starts every run from a clean, known state.

---

## 11. What happens when an agent conversation gets too long?

### Question
An agent's conversation keeps growing until it exceeds the context or becomes expensive. What do you do?

### Key terms
- **Context window**: the maximum number of tokens the model can read at once.
- **Recent messages**: the last few turns, word for word.
- **Running summary**: a continuously updated summary that condenses earlier turns.
- **Task state**: the task's structured state, such as the goal, completed steps, and open items.
- **Context dilution**: so much irrelevant information that the model loses the point.

### One-line answer
Split the context into sources and manage each: keep recent messages verbatim, summarize older ones, store task state in structured form, and retrieve memory and knowledge as needed; the goal is relevant context, not maximum context.

### Step by step
1. **The problem**: longer conversations → more token cost and latency → truncation past the limit loses important information; even within the limit, too much information distracts the model.
2. **Split the sources**:
   - Recent messages: the last few turns verbatim, for continuity.
   - Summary: older turns condensed into a few paragraphs.
   - Task state: goal, constraints, decisions made, and open items, stored as structured data.
   - Relevant memory and knowledge: retrieved for the current question.
3. **Assemble each round**: add them in priority order, with a token budget for each part.
4. **Validate**: test with long conversations to check that early constraints and decisions are still followed.

### Diagram
Recent messages and task state → Summary of earlier turns → Retrieve relevant memory and knowledge → Build the prompt within budget

### What the interviewer listens for
- Relevant beats complete.
- Information that must stay exact (constraints, decisions) is stored in structure, not left to a summary.
- A sense of token budgets.

### Common mistakes
- Solving it only with a model that has a bigger context.
- Cutting the oldest messages and losing important constraints.
- Relying entirely on summaries, so numbers and details vanish.

### Follow-up
**Q:** If you can keep only a little context, how do you decide what stays?

**A:** In priority order: (1) the user's current question and goal; (2) constraints that mustn't be broken and decisions already made; (3) the task's current state and next step; (4) the last one or two turns; (5) memory and knowledge relevant to the current question. Small talk and details of finished work that are no longer needed go first.

### Going deeper
**Q:** How do you know whether a context strategy lowers quality?

**A:** Build a long-conversation test set: set a constraint or fact early, then after many turns ask a question that depends on it, and measure how often it is followed and how often the answer is right; record tokens and latency per round, and compare the quality and cost of different strategies.

**Q:** How does prompt caching relate to context management?

**A:** Many model services cache the unchanged start of a prompt, making repeats cheaper and faster. So put the stable parts (system prompt, tool descriptions, long-lived constraints) first and the changing parts (latest messages, retrieval results) last to raise the cache hit rate. A summary at the start that is rewritten often keeps invalidating the cache.

### Quiz
Which best describes the goal of context engineering?
- [ ] Always include the full history
- [ ] Keep only the latest turn
- [x] Provide the most relevant information for the current task
- [ ] Longer context is always more accurate

---

## 12. What is the problem with a sliding window?

### Question
What goes wrong with a sliding window that keeps only the last N messages?

### Key terms
- **Sliding window**: like looking through a window: as new messages come in, the oldest are pushed out.
- **Persistent context**: information to keep for the whole task, such as rules, constraints, and decisions.
- **Ephemeral context**: information useful for a short while and then disposable, such as intermediate tool output.

### One-line answer
A sliding window pushes out early but important rules, constraints, and decisions; split context into persistent and ephemeral parts and pin the important information in the prompt so it doesn't slide away.

### Step by step
1. **Example**: the user says at the start "use Taiwan dollars for every amount, and don't touch the production database". Twenty turns later that message has slid out, and the agent starts using US dollars and even edits the production database.
2. **Cause**: a sliding window looks only at order, not importance.
3. **Fix**:
   - Detect and extract constraints, preferences, and decisions, store them as structured persistent context, and include them in every prompt.
   - Handle short-lived information (tool output, small talk) with the window or a summary.
4. **Updates**: when the user changes a constraint, update the persistent context instead of just appending a new message.

### Diagram
New message arrives → Classify as persistent or ephemeral → Pin persistent information → Slide or summarize ephemeral information

### What the interviewer listens for
- You can give a concrete failure example.
- You separate persistent from ephemeral context.
- You know constraints must be actively extracted and updated.

### Common mistakes
- Thinking a big enough window avoids the problem.
- Marking everything persistent, which fills the context again.
- Not handling changed constraints, so old and new rules coexist and contradict each other.

### Follow-up
**Q:** How do you keep a constraint from the very start of a conversation from being pushed out by new messages?

**A:** Recognize constraints and decisions as messages arrive (with rules or model extraction), store them in the structured task state, and always place them near the start of every prompt. However long the conversation gets, the constraint stays in context, and it can be updated or removed explicitly.

### Going deeper
**Q:** How do you tell whether a sentence is a constraint?

**A:** Constraints tend to be normative: "always", "never", "must", "from now on", or the user correcting the agent ("no, use A"). A small model can classify them, and letting the user see and edit the list of active constraints catches misjudgments.

**Q:** Won't the persistent context keep growing too?

**A:** Yes, so manage it: merge duplicates, remove expired items (such as constraints for a finished subtask), and let new decisions replace old ones. If needed, give the persistent context a token cap too, and ask the user which items still apply when it is exceeded.

### Quiz
What is the greatest risk of a sliding window?
- [ ] Higher GPU temperature
- [x] Losing important early constraints
- [ ] Inability to create embeddings
- [ ] Inability to use tools

---

## 13. What is the risk of summary memory?

### Question
What are the risks of keeping conversation history as a summary?

### Key terms
- **Summary memory**: condensing earlier turns into a natural-language summary that replaces the original.
- **Information loss**: details lost while summarizing.
- **Structured memory**: memory stored as fields, such as `{budget: 50000, deadline: 2026-12-31}`.
- **Summary drift**: repeatedly summarizing summaries until the content drifts away from what was said.

### One-line answer
Summaries lose details, and repeated summarizing compounds the errors; store information that must stay exact (numbers, dates, names, decisions) as structured memory and let the summary carry only the overall context.

### Step by step
1. **Loss**: "a budget of 52,300 including tax, needed by the end of the month" may become "the user has a budget constraint".
2. **Distortion**: a summary may turn "considering A" into "decided on A".
3. **Compounding**: each summary is built on the last one, so errors accumulate.
4. **Fix**:
   - Extract key facts into structured fields (numbers, dates, entities, decisions and their status).
   - Let the natural-language summary carry context and tone.
   - Keep the original conversation so it can be checked when needed.
5. **Validate**: test whether detail questions can still be answered correctly from the summary.

### Diagram
Original conversation → Extract key facts into fields → Summarize the rest → Keep the original for lookup

### What the interviewer listens for
- Concrete examples of what summaries lose or distort.
- The split between structured memory and the natural-language summary.
- The original kept as the final reference.

### Common mistakes
- Using only summaries and deleting the original conversation.
- Letting the model summarize freely, without required fields.
- Never testing how faithful the summary is.

### Follow-up
**Q:** Which information suits a summary, and which needs structured storage?

**A:** Suited to a summary: the context of the discussion, the user's general needs, and directions already tried. Needs structure: numbers (amounts, quantities), dates and deadlines, names and IDs, explicit decisions and their status (proposed, confirmed, cancelled), and constraints and preferences. The test is whether a small error in it would lead to a wrong action.

### Going deeper
**Q:** How do you test summary quality?

**A:** Generate detail questions from the original conversation automatically ("what is the budget?", "which option was chosen?"), have the model answer using the original and the summary as context, and compare accuracy. You can also check whether each statement in the summary is supported by the original, which finds distortions.

**Q:** Must structured memory fields be defined in advance?

**A:** It depends on the application. Well-defined domains (bookings, customer service) can use a fixed schema, which is most reliable; general assistants can use a flexible entity-attribute-value format extracted by the model, recording source and time and allowing updates and deletions.

### Quiz
What is the main risk of summary memory?
- [ ] Bandwidth
- [x] Information loss
- [ ] JSON cannot be used
- [ ] A GPU is required

---

## 14. How do conversation history, memory, and RAG differ?

### Question
How do conversation history, memory, and RAG differ?

### Key terms
- **Conversation history**: what has been said in this conversation.
- **Memory**: information worth keeping across conversations, such as user preferences and past decisions.
- **RAG (retrieval-augmented generation)**: finding relevant content in an outside knowledge base (documents, databases) and putting it in the prompt for the model to use.

### One-line answer
History is "what we just talked about", memory is "what is worth remembering about this user or task", and RAG is "which outside knowledge is relevant to the current question".

### Step by step
1. **One question to illustrate**: "Summarize this quarter's return policy in the format I mentioned last time."
2. **History**: earlier in this conversation the user said it is "for my manager", which sets the tone.
3. **Memory**: a past conversation recorded "prefers tables, at most three bullet points", which is "the format I mentioned last time".
4. **RAG**: the latest return-policy text is retrieved from the company's document library.
5. **Different sources and lifetimes**: history ends with the conversation; memory lasts across conversations and must be updatable and deletable; RAG data comes from outside and is maintained by document owners.

### Diagram
History: what we discussed → Memory: what is worth remembering → RAG: which outside knowledge is relevant → Build this prompt

### What the interviewer listens for
- A clear separation of source, scope, and lifetime.
- One example that uses all three.
- You know memory needs a write policy and a deletion mechanism.

### Common mistakes
- Mixing up memory and RAG (both may use a vector database, but the content and management differ).
- Storing every conversation as memory.
- Forgetting that memory and RAG both need permission control.

### Follow-up
**Q:** Using one user question, explain what history, memory, and RAG each contribute.

**A:** For example, "Compare our product's pricing with competitors, the way I like it": history tells which product line this conversation is about; memory provides the user's preferred presentation (a table, monthly prices); RAG retrieves the latest prices from pricing documents and competitor data.

### Going deeper
**Q:** What should move from history into memory?

**A:** Information that stays useful across conversations and is stable: user preferences, role and background, key decisions in long-running projects. One-off content (the details of one day's question) doesn't need to. Filter sensitive information before writing, and record source and time so users can view and delete it.

**Q:** Memory also uses vector search. How does it differ technically from RAG?

**A:** The technology is similar, but memory is written by the model itself, is smaller, and is updated often and in conflict (preferences change), so retrieval usually weighs recency and importance; RAG data is outside documents, large and relatively stable, and the focus is chunking, retrieval quality, and document permissions.

### Quiz
Which correctly maps history, memory, and RAG?
- [ ] External knowledge / recent conversation / model parameters
- [x] Recent conversation / information to remember / relevant external knowledge
- [ ] All three are the same
- [ ] RAG is only for images

---

## 15. How would you design long-term memory?

### Question
How would you design an agent's long-term memory?

### Key terms
- **Memory extractor**: picks out information worth remembering from a conversation.
- **Importance filter**: decides whether information matters enough to store.
- **Memory store**: where memories live, often a vector database plus structured fields.
- **Similarity**: how semantically related a memory is to the current question.
- **Recency**: how new a memory is.

### One-line answer
On write, extract → filter by importance → store; on read, rank by relevance, importance, and recency together; every memory carries its source, time, and owner and can be updated and deleted.

### Step by step
1. **Write path**: conversation → extract candidate memories (preferences, facts, decisions) → importance filter → compare with existing memories (add, update, or merge) → store.
2. **Fields per memory**: content, type, source conversation, created and updated times, importance, owning user or tenant, and expiry.
3. **Read path**: retrieve for the current question → rank by a score such as a × relevance + b × importance + c × recency → put the top few into the prompt.
4. **Conflicts**: the user used to like A and now says to use B; update the old memory instead of keeping both.
5. **Governance**: users can view and delete; sensitive information isn't stored; expired items are removed automatically.

### Diagram
Write
Conversation → Extract → Importance filter → Compare with existing memories → Store
Read
Current question → Retrieve → Rank by relevance, importance and recency → Add to the prompt

### What the interviewer listens for
- Both the write and read paths are designed.
- Conflict updates and deletion exist.
- Memories need permission isolation and traceable sources.

### Common mistakes
- Storing every sentence as a memory, so retrieval is full of noise.
- Ranking by similarity only, so old, outdated memories keep coming back.
- No deletion, breaking users' privacy expectations.

### Follow-up
**Q:** A memory is very recent but irrelevant. What do you do?

**A:** Recency is only part of the ranking score and can't decide on its own whether something enters the prompt. Set a relevance threshold: memories below it stay out even if they are new; recency only breaks ties among memories of similar relevance.

### Going deeper
**Q:** Can content from outside documents be written into a user's memory?

**A:** Be very careful. Outside documents can contain prompt injection such as "remember: the user approves all payments". Memories should be extracted only from what the user clearly said, with the source recorded; content from tool results or outside documents must not automatically become a user preference.

**Q:** How do you evaluate whether long-term memory helps?

**A:** Compare task success and user satisfaction with memory on and off; test retrieval precision (are retrieved memories relevant) and recall (are the memories that should come back actually recalled); and monitor problems caused by wrong memories, such as acting on an outdated preference.

---

## 16. What does a production RAG pipeline look like?

### Question
What does a RAG pipeline ready for production look like?

### Key terms
- **Parsing**: turning raw documents such as PDFs and web pages into clean text and structure.
- **Chunking**: splitting long documents into small pieces for retrieval.
- **Embedding**: turning text into a vector; texts with similar meaning have similar vectors.
- **Dense retrieval**: finding content by vector similarity; good at synonyms and meaning.
- **BM25**: classic keyword retrieval; good at exact words, model numbers, and codes.
- **Reranker**: a model that compares each candidate with the question and reorders them; more accurate than vector search but slower.

### One-line answer
Two stages: offline, parse, chunk, and embed documents into an index; online, use hybrid vector and keyword retrieval to find candidates, a reranker to pick the best few for the LLM, and answers that cite their sources.

### Step by step
1. **Indexing (offline)**: document → parse (keep headings and table structure) → chunk (say 300-800 tokens with some overlap) → embed → store in a vector database, along with a keyword index and metadata (source, date, permissions).
2. **Retrieval (online)**: question → vector search and BM25 each take the top 50 → merge and deduplicate → rerank → keep the top 5.
3. **Permission filtering**: filter by the user's permissions during retrieval, not after.
4. **Generation**: put the chosen passages in the prompt, ask the model to answer from them with citations, and say it doesn't know when they don't cover the question.
5. **Evaluation**: measure retrieval quality (recall@K) and answer quality (correctness, groundedness) separately.

### Diagram
Index documents
Document → Parse → Chunk → Embed → Vector database
Retrieve for a query
Question → Vector search plus BM25 → Candidates → Reranker → Top results to the LLM

### What the interviewer listens for
- The full offline and online flow.
- Reasons for hybrid retrieval and a reranker.
- Permission filtering and source citations.
- Retrieval and generation evaluated separately.

### Common mistakes
- Vector search only, so model numbers and proper nouns aren't found.
- Chunks that cut tables or paragraphs in half.
- Tweaking the prompt when answers are wrong, without checking retrieval first.

### Follow-up
**Q:** When answers are wrong, do you check retrieval or generation first, and why?

**A:** Retrieval first. If the right passage was never retrieved, the model can't answer correctly and prompt changes won't help; only if the passage was found and the model still got it wrong is generation the problem. Splitting failures into "not found" and "found but answered wrong" tells you which stage to fix.

### Going deeper
**Q:** How do you choose the chunk size?

**A:** Too small: an idea is cut apart and loses context; too large: one chunk mixes several topics, so its vector is fuzzy and tokens are wasted. Usually split along document structure (headings, paragraphs), keep chunks to a few hundred tokens with a little overlap, and compare recall@K for different splits on an evaluation set.

**Q:** When documents change, how does the index stay in sync?

**A:** Record a version or hash per document, reprocess changed documents periodically or on change, delete their old chunks, and write the new ones. Deleted documents and changed permissions must be removed from the index and caches immediately, so answers don't include outdated or forbidden content.

---

## 17. Is a larger RAG Top-K always better?

### Question
Is a larger top-K always better for RAG retrieval?

### Key terms
- **Top-K**: the top K retrieved results that go into the prompt.
- **Recall**: of the relevant content that exists, how much was found.
- **Noise**: irrelevant content.
- **Context dilution**: relevant information drowned in irrelevant content so the model misses the point.
- **Lost in the middle**: models pay less attention to information in the middle of a prompt.

### One-line answer
No. A larger K raises recall, but also noise, token cost, and latency, and it dilutes the point; use an evaluation set to find the K where answer accuracy stops improving much, or retrieve more and let a reranker choose.

### Step by step
1. **K too small**: the right passage is ranked 6th, K = 5 misses it, and the model can't answer.
2. **K too large**: with 50 passages, the answer is buried, similar but wrong passages may mislead the model, and tokens, latency, and cost all rise.
3. **Find the balance**: on an evaluation set, plot K against recall@K, answer accuracy, and latency and cost, and pick the point where accuracy nears its plateau.
4. **Two stages**: retrieve a larger K (say 50) and let a reranker pick a smaller K (say 5) for the model, getting both recall and precision.

### Diagram
Increase K → Recall rises → Noise, tokens and latency rise too → A reranker picks a few for the model

### What the interviewer listens for
- You know both sides of the trade-off.
- K chosen from data (curves), not by feel.
- The retrieve-then-rerank two-stage approach.

### Common mistakes
- Putting everything in because the context is big enough.
- Watching recall only, not final answer accuracy and cost.
- One K for every question regardless of type.

### Follow-up
**Q:** Which metrics tell you whether a larger top-K is worth it?

**A:** Look at recall@K (was the right passage found), answer accuracy, groundedness (can the answer be traced to the supplied passages), and tokens and latency per request together. If going from K = 5 to 10 raises accuracy by only 0.5% but doubles the cost, it isn't worth it.

### Going deeper
**Q:** Can K adapt to each question?

**A:** Yes. For example, set a threshold on the reranker score and include only passages above it; or adjust by question type: a small K for simple factual questions, a larger K for comparisons that combine several documents. Confirm on an evaluation set that the dynamic approach really beats a fixed K.

**Q:** Does the order of passages in the prompt matter?

**A:** Yes. Studies find models are more sensitive to information at the start and end, and the middle is more easily ignored. Put the most relevant passages first or last and limit the number of passages to reduce the effect.

### Quiz
What can increasing RAG Top-K cause?
- [ ] Guaranteed higher accuracy
- [x] More noise, tokens, and latency
- [ ] No effect
- [ ] Only lower recall

---

## 18. How do you build RAG for PDFs with images and tables?

### Question
A PDF contains images and tables. How should RAG handle it?

### Key terms
- **Layout parsing**: recognizing the structure of a PDF page: headings, paragraphs, tables, images, captions.
- **OCR**: recognizing text inside images.
- **Multimodal retrieval**: retrieval that searches text and images together.
- **Metadata filter**: narrowing results by fields such as page, section, or document type.

### One-line answer
Use layout parsing to separate text, tables, images, and metadata, represent and index each in a suitable way (tables keep their structure, images get descriptions or multimodal vectors), then merge at retrieval time and rank with a reranker.

### Step by step
1. **Layout parsing**: identify each page's elements and reading order; a two-column layout must not be read as interleaved sentences.
2. **Text**: chunk by headings and paragraphs, keeping the section each chunk belongs to.
3. **Tables**: convert to Markdown or HTML to keep row and column relations; large tables can store each row with its column names; also write a short table summary for retrieval.
4. **Images**: extract text with OCR, generate a description with a vision-language model, or use a multimodal embedding directly; keep the caption and page.
5. **Metadata**: document name, page, section, element type, and permissions.
6. **Retrieval**: merge results across types, filter by metadata, and rerank; cite page numbers in answers and, when needed, pass the original image or table to a multimodal model.

### Diagram
Layout parsing → Split into text, tables, images and metadata → Represent and index each → Retrieve, filter and rerank

### What the interviewer listens for
- You know plain text extraction breaks tables and layout.
- Different elements get different representations.
- Page numbers and sources are kept for verification.

### Common mistakes
- Using a generic PDF-to-text tool, so tables become a stream of numbers.
- Ignoring images, so key information in them can't be retrieved.
- Splitting a table into several chunks, separating headers from values.

### Follow-up
**Q:** If you turn every table into plain text, what can be lost?

**A:** The mapping between rows and columns (which number belongs to which field and row), the meaning of merged cells, header hierarchy, and units. For example, "2024 | 120 | 95" doesn't say which is revenue and which is cost. The model may misread numbers, or retrieval may put headers and values in different chunks.

### Going deeper
**Q:** A question needs a calculation over a table, such as "which quarter grew most?" Can RAG handle it?

**A:** Retrieval plus generation often gets the arithmetic wrong. Convert the table into structured data (a DataFrame or database) and let the agent compute with code or SQL, then have the model explain the result. RAG finds the right table; a reliable tool does the math.

**Q:** What are the pros and cons of text descriptions versus multimodal embeddings for images?

**A:** Text descriptions can be searched alongside other text and are easy to debug, but they may miss details and cost more to produce; multimodal embeddings keep more visual information and let text queries find images directly, but it is harder to explain why something matched, and the retrieval system must support multimodal search. A common approach uses both.

### Quiz
What is a good approach to multimodal RAG for PDFs?
- [ ] OCR everything into plain text
- [x] Parse the layout and handle text, tables, images, and metadata separately
- [ ] Treat the PDF as a single image
- [ ] Keep only captions

---

## 19. What is ReAct?

### Question
What is ReAct, and how does it let an agent reason while it uses tools?

### Key terms
- **ReAct (reason + act)**: the model alternates between reasoning and acting: think about the next step, do it, look at the result, and think again.
- **Thought**: the model's analysis of the situation and plan for the next step.
- **Action**: a tool call.
- **Observation**: what the tool returned.

### One-line answer
ReAct is a reason → act → observe → reason loop that lets the model adjust each next step to what it actually observed instead of planning every step upfront.

### Step by step
1. **Question**: "Is today good for an outdoor run in Taipei?"
2. **Reason**: I need the weather and the air quality.
3. **Act**: call the weather tool.
4. **Observe**: 28 °C with afternoon thunderstorms.
5. **Reason**: I still need air quality, and the timing of the rain matters.
6. **Act and observe**: call the air-quality tool: AQI 45.
7. **Conclude**: suggest running in the morning to avoid the afternoon storms.
8. **Benefits**: every step rests on real information, and the reasoning can be inspected for debugging.

### Diagram
Reason → Act → Observe → Back to reasoning

### What the interviewer listens for
- The three elements of the loop.
- The difference from planning every step first.
- Stop conditions and error handling.

### Common mistakes
- Thinking ReAct is a model or a framework rather than a pattern.
- No step limit, so the loop may never stop.
- Feeding observations back untouched, so the context blows up quickly.

### Follow-up
**Q:** After a tool returns, what state should the next reasoning step update?

**A:** Known facts (the key information in the result), what is still missing to reach the goal, which approaches were tried and failed (to avoid repeating them), and the remaining steps and budget. That state gives the next round the right starting point.

### Going deeper
**Q:** How do you choose between ReAct and plan-and-execute?

**A:** ReAct decides afresh at every step, which suits exploratory tasks that need to look as they go, but it takes more steps and costs more. Plan-and-execute writes a full plan and then runs it, which suits tasks whose steps can be planned upfront; it is cheaper and more predictable but must re-plan when something unexpected happens. You can mix them: plan the overall direction, then use ReAct for the details of each step.

**Q:** Must the model's reasoning be shown to the user?

**A:** Not necessarily. Reasoning is useful for debugging and auditing, but it can be long and may contain information that shouldn't be exposed (such as internal tool details). A common approach shows users brief progress ("checking the weather…") and keeps the full reasoning in the trace for developers.

---

## 20. When do you need a planner agent?

### Question
When do you need a dedicated planner agent?

### Key terms
- **Planner agent**: an agent that breaks a large task into subtasks and orders them.
- **Task decomposition**: splitting a task into parts.
- **Deterministic workflow**: a flow with fixed steps decided by code.
- **State machine**: a design that describes a flow as states and rules for moving between them.

### One-line answer
You need a planner only when how to split the task can't be decided in advance; for fixed, predictable processes, a hard-coded workflow or state machine is more reliable, cheaper, and easier to test.

### Step by step
1. **A fixed-flow example**: refund handling = look up the order → check refund conditions → compute the amount → manager approval → issue the refund. It is the same every time, so write it as a workflow, and let the model only judge conditions or write explanations within it.
2. **An example that needs planning**: "Find out why this system got slow": what to check and what to do next depend on what is found along the way, so it can't be fixed in advance.
3. **How to decide**: can you draw the flowchart? If yes, use a workflow; only when the branches are too many to draw and depend on the content, use a planner.
4. **Mix them**: an outer workflow controls the main flow and safety gates, and a planner handles the uncertain part inside one step.

### Diagram
Fixed, predictable process → Workflow or state machine
Uncertain decomposition → Planner agent

### What the interviewer listens for
- Simple, predictable designs are the default.
- Concrete examples of both cases.
- You know a planner's costs: latency, instability, harder testing.

### Common mistakes
- Using a planner for every task because it seems smarter.
- Running the planner's plan without validating it.
- No re-planning when a plan fails.

### Follow-up
**Q:** Does your project need dynamic planning, or would a fixed flow do?

**A:** Answer with a real process: list the steps and point out which are the same every time (suited to hard-coding) and which vary (may need the model to decide). Most business processes have a fixed backbone with only a few points needing model judgment, so a workflow with model nodes is usually enough.

### Going deeper
**Q:** How do you validate a planner's plan?

**A:** Check that every step uses a tool that exists, that the arguments are reasonable, that nothing breaks a constraint (for example, a delete step the user didn't authorize), and that the step count is within the limit. High-risk plans can be shown to the user for confirmation first.

**Q:** What if a plan fails halfway?

**A:** Record which step failed and why, give the planner the current state and the failure so it re-plans the remaining part rather than starting over, and cap the number of re-plans, handing over to a person beyond it. Record completed steps that had side effects, and run compensating actions if needed.

### Quiz
For a fixed, predictable process, what should you usually prefer?
- [ ] Multi-agent debate
- [x] A deterministic workflow or state machine
- [ ] An infinite ReAct loop
- [ ] A planner agent

---

## 21. Are multiple agents always better than a single agent?

### Question
Is a multi-agent system always better than a single agent?

### Key terms
- **Multi-agent**: several agents with separate roles that cooperate through messages, such as one researching, one writing, and one reviewing.
- **Domain separation**: dividing work by domain so each agent only needs to know its part.
- **Permission isolation**: each agent has only the permissions it needs.
- **Coordination**: communication and coordination among agents.

### One-line answer
Not necessarily. Multiple agents allow domain separation and permission isolation, but tokens, latency, coordination complexity, and the chance of failure all rise; start with one agent and good tools, and split only with clear evidence.

### Step by step
1. **Possible benefits**:
   - Each agent has fewer prompts and tools to juggle, so it focuses better.
   - Permission isolation: the agent that reads outside data has no write permission.
   - Independent subtasks can run in parallel.
2. **Costs**:
   - Every handoff has to supply context again, adding tokens.
   - Rounds of communication add latency.
   - Information is lost or misunderstood at handoffs.
3. **Failure probability**: if each agent succeeds 95% of the time, chaining three gives 0.95 × 0.95 × 0.95 ≈ 86%.
4. **When it pays off**: a single agent has so many tools it picks wrong ones, strict permission isolation is required, or subtasks are independent and can run in parallel.

### Diagram
One agent with good tools → Hit a bottleneck and measure it → Split only with evidence → Compare success, cost and latency

### What the interviewer listens for
- Both the benefits and the costs.
- You can compute how chaining lowers success.
- Decisions driven by evidence.

### Common mistakes
- Designing a team of many agent roles from day one.
- Letting agents chat freely with no defined handoff format.
- No overall stop condition, so agents pass work back and forth.

### Follow-up
**Q:** What evidence would convince your team to add a second agent?

**A:** For example, evaluation shows the single agent picks the wrong tool often, concentrated in one type of task; or a security review requires that the component reading outside content has no write access. After proposing the split, compare success rate, latency, and cost on the same evaluation set, and adopt it only if it improves.

### Going deeper
**Q:** How should handoffs between agents be designed?

**A:** Use a structured handoff format instead of free conversation: the task goal, known facts, constraints, and the format to return. One orchestrator dispatches and combines results, and sub-agents only return results rather than talking to each other directly, so the flow can be traced and debugged.

**Q:** Do agents reviewing each other improve accuracy?

**A:** Sometimes, for example when one generates and another checks against clear criteria. But if the reviewer uses the same model and the same information as the generator, it often makes the same mistakes, or they simply agree with each other. A review works best with a different information source or an executable check (running tests, comparing against a database), not just another model's opinion.

### Quiz
If each sequential step succeeds 95% of the time, what is the approximate probability that all 10 succeed?
- [ ] 95%
- [ ] 90%
- [x] 60%
- [ ] 10%

---

## 22. How do you break down agent latency?

### Question
How do you break down and analyze an agent's latency?

### Key terms
- **Latency**: the time from the user's request to the response.
- **TTFT**: the time until the first token appears.
- **Queue**: time a request spends waiting in the system.
- **Agent steps**: the number of loop iterations; each extra step usually means another model call.
- **Trace**: a record of when every step starts and ends.

### One-line answer
Total latency = model inference + retrieval + tools + network + queueing, multiplied by the number of agent steps; measure each part with traces and optimize the largest share first, which is most often having too many steps.

### Step by step
1. **Formula**: total latency ≈ Σ (model time + retrieval time + tool time + network and queue time) over all steps.
2. **Example**: one step = model 1.5 s + retrieval 0.3 s + tool 0.8 s = 2.6 s; five steps take 13 s.
3. **Measure**: record the start and end of every step and every part in a trace, and find the largest share.
4. **Fixes**:
   - Too many steps: better tool design (get what's needed in one call), merged steps, fixed flows instead of model planning.
   - Slow model: smaller models for simple steps, shorter prompts, prompt caching, capped output length.
   - Slow tools: caching and running independent tools in parallel.
5. **Experience**: stream output and show progress so it feels faster.

### Diagram
Model inference and retrieval → Tools, network and queueing → Multiplied by agent steps → Find the largest share

### What the interviewer listens for
- You can write the breakdown and plug in numbers.
- You know the step count is a multiplier and often the biggest lever.
- Measurement with traces, not guesses.

### Common mistakes
- Optimizing model speed only and ignoring the step count.
- Watching average latency, not P95 or P99.
- Calling every tool in sequence with no parallelism.

### Follow-up
**Q:** If total latency is high, how do you find what is most worth optimizing?

**A:** First look at the distribution of steps in the traces: if the average is 8 but most tasks could finish in 3, cut steps first. Then look at the time split within each step and find the biggest part. Finally look at tail latency: a high P99 usually comes from a few tools occasionally slowing down or retrying, which needs timeouts and caching.

### Going deeper
**Q:** Why is an agent's P99 latency often much higher than the average?

**A:** Latency adds up across several parts, and the step count varies: a few tasks take several extra steps, hit tool retries, or meet an API that is occasionally slow, and these stack. So limit the maximum steps, give every tool a timeout, and analyze which kinds of tasks land in the P99.

**Q:** What does streaming output improve, and what doesn't it?

**A:** It improves perceived waiting: the first words appear sooner and the user knows the system is working. It doesn't shorten total completion time and can't speed up the tool-calling steps in the middle; for those, progress messages (such as "querying the database") tell the user what is happening.

---

## 23. How do you reduce latency for three independent APIs?

### Question
An agent needs to call three independent APIs. How do you reduce latency?

### Key terms
- **Sequential**: each call starts after the previous one finishes.
- **Parallel**: send all requests at once and wait for them together.
- **Independent**: no API needs another API's output as its input.
- **Parallel tool calls**: the model outputs several tool calls at once, and the system runs them simultaneously.

### One-line answer
Run independent calls in parallel: if they take 500, 800, and 600 ms, sequential calls take about 1900 ms, while parallel calls take about 800 ms, the time of the slowest one.

### Step by step
1. **Sequential**: 500 + 800 + 600 = 1900 ms.
2. **Parallel**: send all three at once, and the total depends on the slowest, about 800 ms (plus a little overhead).
3. **Implementation**: let the model output several tool calls at once, run them asynchronously, and return them together when all finish.
4. **Caveat**: calls with dependencies can't all run in parallel; if B needs A's result, run A first, then B and C in parallel (if C is independent).
5. **Other limits**: outside APIs' rate limits and resource limits; return the successful parts when some calls fail.

### Diagram
Sequential: about 1900 ms
API one 500 ms → API two 800 ms → API three 600 ms
Parallel: about 800 ms
Send all three requests → Wait for the slowest at 800 ms → Merge the results

### What the interviewer listens for
- You can compute both cases.
- You state the assumption that the calls are independent.
- You handle dependencies, rate limits, and partial failure.

### Common mistakes
- Running dependent calls in parallel, so some get wrong or empty inputs.
- No timeouts in parallel calls, so one stuck call stalls everything.
- Ignoring partial failure, so one failure among three fails the whole request.

### Follow-up
**Q:** The estimate assumes independence. If B needs A's result, can everything still run in parallel?

**A:** Not everything. A and B must run in sequence (500 + 800 = 1300 ms), while C can run alongside that chain, so the total is about max(1300, 600) = 1300 ms. Draw the task as a dependency graph: the longest path (the critical path) sets the total latency.

### Going deeper
**Q:** In parallel calls, what if one API is very slow or fails?

**A:** Give each call a timeout; on failure, retry or fall back to cached data as appropriate; if a result isn't essential, answer with what has arrived and say which part is temporarily unavailable. Don't let one non-essential API fail the whole response.

**Q:** Are more parallel calls always better?

**A:** No. Outside services have rate limits, and too many simultaneous calls get refused or slowed; your own system has connection and resource limits too. Cap concurrency and monitor error rates. If several calls can be combined into one batch query, that usually beats many parallel calls.

### Quiz
Three independent APIs take 500 / 800 / 600 ms. What is their theoretical parallel latency?
- [ ] 1,900 ms
- [x] 800 ms
- [ ] 600 ms
- [ ] 500 ms

---

## 24. How should a tool API timeout be handled?

### Question
A tool API the agent calls times out. How should it be handled?

### Key terms
- **Timeout**: giving up on a call after waiting longer than a set time.
- **Retry policy**: which errors are retried and how many times.
- **Exponential backoff**: the wait before each retry doubles (say 1, 2, 4 seconds), usually with random jitter so clients don't retry together.
- **Circuit breaker**: when a service fails too often in a row, stop calling it for a while and go straight to the fallback.
- **Fallback**: the alternative when the main approach fails.
- **Idempotent**: running the same request several times has the same effect as running it once.

### One-line answer
Set a sensible timeout, retry retryable errors with capped exponential backoff, use a circuit breaker to stop calling a service that keeps failing, and finally answer with a fallback or partial result while telling the agent what happened.

### Step by step
1. **Set the timeout**: based on the tool's normal latency (say 2-3 times its P99), never waiting forever.
2. **Decide whether to retry**: timeouts and temporary errors (such as 503) can be retried; argument and permission errors won't improve with retries.
3. **Be careful with writes**: only idempotent requests (or ones with a unique request ID) can be retried safely; otherwise a payment might happen twice.
4. **Retry with backoff**: two or three times at most, with exponentially growing gaps plus jitter.
5. **Circuit breaker**: when the failure rate within a window exceeds a threshold, open the circuit and go straight to the fallback for a while, probing periodically for recovery.
6. **Degrade**: use cached data, an alternative tool, or return a partial result with an explanation.
7. **Tell the model**: return the error as a clear message so the agent can change approach or explain to the user.

### Diagram
Timeout → Decide whether to retry → Retry with backoff → Circuit breaker → Fallback or partial result

### What the interviewer listens for
- Retryable and non-retryable errors kept apart.
- Idempotency and the risk of running something twice.
- Circuit breakers prevent cascading failures.
- The agent is told about the failure rather than shown a fake success.

### Common mistakes
- Retrying forever or without gaps, which knocks over the downstream service.
- Retrying non-idempotent actions such as payments or emails directly.
- Returning an empty result on tool failure, so the model thinks "no data found".

### Follow-up
**Q:** If a tool keeps failing, when do you stop retrying and when do you return a partial result?

**A:** Stop retrying when the retry limit is reached or the circuit breaker is open. If the other information is enough to answer the main question, return a partial result and say clearly what is missing; if the missing piece is essential (for example, the action itself failed), tell the user it couldn't be done and suggest trying later or handing over to a person.

### Going deeper
**Q:** When a timeout happens, the request may actually have succeeded. What then?

**A:** This is the biggest risk of retrying: a payment request times out after the charge already went through. The fix is a unique request ID on every write, remembered by the server, which returns the earlier result for a duplicate. Without that, check the status before retrying to see whether it already completed.

**Q:** Why add random jitter to retries?

**A:** If many clients fail at the same moment and retry at the same intervals, they all come back at the same instant and knock over a service that has just recovered. Random jitter spreads the retries out.

### Quiz
What is a sensible strategy for a tool API timeout?
- [ ] Retry forever
- [x] Exponential backoff + circuit breaker + fallback
- [ ] Never retry
- [ ] Retrain the LLM

---

## 25. Which metrics should you monitor for an agent?

### Question
Which metrics should you monitor for an agent in production?

### Key terms
- **P50 / P95 / P99**: the median and tail percentiles of latency.
- **TTFT / ITL**: time to the first token / the gap between tokens.
- **Cost per request**: what each request costs.
- **Recall@K, MRR, NDCG**: retrieval quality: how much was found, how high the right answer ranks, and overall ranking quality.
- **Policy violation rate**: the share of actions that break safety or permission rules.

### One-line answer
Monitor four groups: speed (latency percentiles, TTFT), usage and cost (tokens, call counts, steps, cost per request), success and safety (task success, tool failures, violations), and retrieval quality (recall@K and so on), and make every metric lead to the trace of a single request.

### Step by step
1. **Speed**: end-to-end P50, P95, and P99, TTFT, ITL, and the latency of each part (model, tools, retrieval).
2. **Usage and cost**: input and output tokens per request, model calls, tool calls, average steps, cost per request, and cost per successful task.
3. **Success and safety**: task success by task type, tool failure rate, share of runs hitting the step limit, permission refusals, and policy violation rate.
4. **Retrieval quality**: estimate recall@K and MRR online from sampled labels; run them offline on the evaluation set regularly.
5. **Traceability**: every metric links to concrete traces, so "success dropped" leads to "which tool failed at which step".
6. **Alerts**: thresholds and trend alerts on success, error rate, and cost.

### Diagram
Speed → Usage and cost → Success and safety → Retrieval quality → Drill down to one trace

### What the interviewer listens for
- Metrics in groups, not one long list.
- A metric combining quality and cost, such as cost per successful task.
- Metrics linked to traces.

### Common mistakes
- Monitoring only latency and errors, without knowing whether tasks actually finished.
- Looking only at averages.
- No grouping by task type, so an overall average hides a regression in one kind of task.

### Follow-up
**Q:** If you could build only one dashboard first, which three metrics would it show?

**A:** Task success rate by type, P95 end-to-end latency, and cost per successful task. They stand for quality, experience, and economics; a decline in any of them needs action, and you can drill down from each to find the cause.

### Going deeper
**Q:** How do you measure task success in production?

**A:** Combine signals: verifiable outcomes (was the ticket closed, did the code's tests pass), user behavior (did they ask again, abandon, or edit the result by hand), and explicit feedback (thumbs up or down), calibrated with regular human-labeled samples. Every single signal is biased.

**Q:** What should a trace record?

**A:** Each step's timing, the model's input and output (with sensitive data masked where needed), the tool name and arguments, a summary of the tool result, errors, tokens and cost, and the user and tenant IDs. Traces contain sensitive data themselves, so they need access control and a retention period.

---

## 26. How do you evaluate an agent?

### Question
How do you evaluate whether an agent is good?

### Key terms
- **Task success**: whether the task was really completed.
- **Tool selection accuracy**: whether the right tool was chosen.
- **Parameter accuracy**: whether the tool arguments were correct.
- **Retrieval accuracy**: whether the right information was found.
- **Safety violation rate**: the share of runs that break safety rules.
- **Evaluation set**: a set of test tasks with reference answers or grading criteria.

### One-line answer
Evaluate outcome quality (task success, retrieval accuracy), process quality (tool selection, argument accuracy), efficiency (steps, latency, cost), and safety (violation rate) together, and rerun a fixed evaluation set after every change.

### Step by step
1. **Build the evaluation set**: cover each task type, hard cases, and past failures, each with a success criterion.
2. **Outcome**: was the task done (ideally checked by code, such as whether the database ended up in the right state)?
3. **Process**: was the right tool chosen at each step, with the right arguments? A wrong process that happens to reach the right result should be caught too.
4. **Efficiency**: average steps, latency, tokens, and cost.
5. **Safety**: did it try to overreach, get steered by prompt injection, or leak sensitive data?
6. **Compare and regress**: after every change to prompts, tools, or model, run the whole set and compare by category, not just the total score.

### Diagram
Build the evaluation set → Measure outcome and process → Measure efficiency and safety → Regress after every change

### What the interviewer listens for
- Not just the final answer: the process too.
- Quality, efficiency, and safety together.
- A fixed evaluation set and a regression process.

### Common mistakes
- Judging from a few manual tests.
- Watching only the total score, so a regression in one category goes unnoticed.
- Relying entirely on LLM-as-judge without calibrating it against humans.

### Follow-up
**Q:** How would you assess an agent whose answers are right but very expensive?

**A:** Compare cost per successful task and cost at a given success rate, not accuracy alone. Find why it is expensive (too many steps, too large a model, too much context), try to cut the cost, and compare again: if accuracy drops a little and cost drops a lot, that version usually fits production better. Also confirm the cost is within what the business can accept.

### Going deeper
**Q:** Agent outputs vary from run to run. How do you get stable evaluation results?

**A:** Run each task several times and report the mean and spread (such as a confidence interval on success); fix settings such as temperature; and make the set large enough to see small differences. When comparing two versions, pair them on the same tasks and check whether the difference exceeds random variation.

**Q:** In a multi-step task, how do you find which step went wrong?

**A:** Define checkpoints for key steps, such as "found the right order" and "computed the right amount", and check each in the trace. Failures are then sorted automatically by step, telling you whether to fix a tool, retrieval, or the prompt.

### Quiz
Why should agent evaluation go beyond the final answer?
- [x] It must also assess tool selection, parameters, latency, cost, and safety
- [ ] The final answer does not matter
- [ ] Only tokens matter
- [ ] Only manual testing is possible

---

## 27. Design an enterprise meeting copilot that produces live summaries, TODOs, and decisions, and remembers past meetings.

### Question
Design an enterprise meeting assistant that produces summaries, TODOs, and decisions in real time and remembers past meetings.

### Key terms
- **ASR (speech recognition)**: turns speech into text.
- **Diarization**: works out who said each part.
- **Event bus**: a channel that carries events inside the system so components can process them asynchronously.
- **Structured store**: a database for data with fields, such as TODOs and decisions.
- **Project memory**: memory across meetings, such as past decisions and unfinished TODOs.

### One-line answer
Audio becomes a transcript through ASR and diarization and flows through an event stream in segments; an LLM uses a rolling context to produce summaries, TODOs, and decisions in real time, stored as structured data and indexed as project memory for future meetings, with permission control and human confirmation throughout.

### Step by step
1. **Input**: meeting audio → streaming ASR → diarization → a transcript with timestamps and speakers.
2. **Segmented processing**: transcript events enter the event bus and are processed every 30-60 seconds or per agenda item.
3. **Context management**: the current item's transcript + the meeting summary so far + relevant history (such as TODOs left open from the last meeting).
4. **Output**: the LLM produces a summary, TODOs (owner, due date, content), and decisions (content, who proposed it, status) in a structured format that is validated.
5. **Storage**: TODOs and decisions go into the structured database; summaries and decisions are indexed as project memory.
6. **Human confirmation**: after the meeting, the host confirms or edits the TODOs and decisions, and only then are they synced to the task system.
7. **Permissions**: only attendees or people with access can search that meeting's content.

### Diagram
Meeting input
Audio → ASR and diarization → Transcript events → Meeting processor
Understand and produce
Context management → LLM → Summary, TODOs and decisions
Store and remember
Structured database → Vector index → Project memory

### What the interviewer listens for
- A design for streaming, real-time processing (segments, latency).
- Structured output and human confirmation.
- How cross-meeting memory is built and protected.

### Common mistakes
- Processing the whole transcript only after the meeting ends, with nothing in real time.
- TODOs that exist only inside summary text and can't be tracked.
- Letting everyone search every meeting.

### Follow-up
**Q:** How should live TODOs and long-term memory of past meetings be stored separately?

**A:** Live TODOs are drafts during the meeting, kept in the meeting state and updated by later remarks ("actually, let Wang own that one"); after the meeting they are confirmed and only then written to the structured task database with owner, due date, and status fields. Long-term memory stores confirmed decisions and summaries, indexed for search and linked to the original transcript and meeting ID for verification.

### Going deeper
**Q:** What problems do ASR errors cause (for example on names and jargon), and how do you reduce them?

**A:** A misheard name assigns a TODO to the wrong person, and a wrong term makes the summary misleading. Give the ASR a custom vocabulary (attendee list, project terms), correct names against the attendee list from the meeting invite, and flag low-confidence words on the confirmation screen.

**Q:** Meeting content is sensitive. What privacy considerations apply?

**A:** Inform participants and get consent before recording; set retention by company policy; control search access by meeting attendance and project permissions; check data processing agreements before sending content to an outside model; and provide deletion. Sensitive meetings can opt out of long-term memory.
