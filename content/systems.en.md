# 2027 AI Systems Engineer

---

## 5. W01–W04 · Computer Systems & Architecture

### Key terms
The OS and hardware map virtual addresses to physical memory.

Monthly deliverable: AI System Architecture Diagram (C4)

### One-line answer
Processes have separate virtual address spaces. Threads in one process share a heap and have their own stacks.

### Step by step
**W01 · 01-04–01-10 · Process, Thread, Virtual Memory**
Sketch API and worker address spaces. Mark state that must travel in messages.

**W02 · 01-11–01-17 · Concurrency, Mutex, Deadlock**
Trace two threads acquiring two locks. Use one lock order to remove circular wait between them.

**W03 · 01-18–01-24 · System Design, Scalability**
Add a second worker and check whether database waits explain the throughput change.

**W04 · 01-25–01-31 · Microservices, Event-driven Architecture**
Draw users, services and events in a C4 diagram for IndustrialClaw. Name the owner of task state.

### What the interviewer listens for
Distinguish shared data from data passed across processes.

### Common mistakes
Equating services with threads hides deployment boundaries.

### Follow-up
**Q:** Do extra processes share a task list automatically?

**A:** Ordinary in-memory lists do not synchronize automatically. Dispatch work through a queue.

### Going deeper
**Q:** Do identical addresses imply identical data?

**A:** Two processes can map the same virtual address to different physical pages.

**Q:** Do locks prevent all concurrency bugs?

**A:** Two threads can deadlock if each holds one lock and waits for the other.

### Quiz
What do threads in a process normally share?
- [x] Heap
- [ ] Call stack
- [ ] Program counter
- [ ] Register state

### Further reading
- [OSTEP](https://pages.cs.wisc.edu/~remzi/OSTEP/)
- [MIT 6.1810](https://pdos.csail.mit.edu/6.1810/)
- [System Design Primer](https://github.com/donnemartin/system-design-primer)
- [Architecture Patterns with Python](https://www.cosmicpython.com/)
- [C4 Model](https://c4model.com/)

---

## 6. W05–W08 · Distributed Systems & Agent Architecture

### Key terms
Idempotence means repeated execution has the same intended effect.

Monthly deliverable: Distributed Agent Architecture Design

### One-line answer
Use a stable task ID to identify retries and persist progress and results across workers.

### Step by step
**W05 · 02-01–02-07 · RPC, gRPC, Distributed System**
Trace a completed gRPC call whose reply is lost. Mark what the caller knows.

**W06 · 02-08–02-14 · Replication, Consistency, Raft**
Take one of three Raft nodes offline. Two votes still form a majority under fixed membership.

**W07 · 02-15–02-21 · Message Queue, Task Scheduling**
Stop a worker after saving a result but before acknowledging delivery. Check for duplicate writes.

**W08 · 02-22–02-28 · Multi-Agent, Harness, Orchestration**
Design scheduling, leases and recovery for an agent harness. Test takeover by a second worker.

### What the interviewer listens for
Identify crash points that cause duplicates and explain recovery.

### Common mistakes
Assuming a timeout proves the remote action never ran.

### Follow-up
**Q:** Is a completion flag enough?

**A:** A crash can separate an external effect from the flag. Deduplicate or reconcile downstream.

### Going deeper
**Q:** Does lease expiry stop the old worker?

**A:** A paused worker can resume. Reject stale lease generations at the write boundary.

**Q:** Can one surviving node commit new entries in a three-node cluster?

**A:** A fixed three-member Raft group needs a majority. One vote is insufficient.

### Quiz
What should stay stable across RPC retries?
- [ ] The previous process address
- [x] The operation's idempotency key
- [ ] The original socket descriptor
- [ ] A newly generated task ID

### Further reading
- [MIT 6.5840 Distributed Systems](https://pdos.csail.mit.edu/6.5840/)
- [Designing Data-Intensive Applications](https://dataintensive.net/)
- [Building Effective Agents](https://www.anthropic.com/research/building-effective-agents)

---

## 7. W09–W13 · Engineering Judgment

### Key terms
Technical debt is future maintenance work created by current trade-offs.

Monthly deliverable: LLM Runtime Technology Comparison & ADR

### One-line answer
An architecture decision record (ADR) states constraints, alternatives, rationale and triggers for review.

### Step by step
**W09 · 03-01–03-07 · Architecture Trade-offs**
Document hardware, concurrency and latency limits before screening runtimes.

**W10 · 03-08–03-14 · Technology Selection, Build vs. Buy**
List interfaces your team must maintain when building versus adopting a runtime.

**W11 · 03-15–03-21 · Technical Debt, TCO**
Include upgrades, downtime and migration in total cost of ownership (TCO).

**W12 · 03-22–03-28 · ADR, Architecture Review**
Compare vLLM, Ollama, LM Studio, SGLang and llama.cpp on a common workload. Flag unsupported cases.

**W13 · 03-29–04-04 · Quarterly review**
Review the ADR and identify a measurement that would change the choice.

### What the interviewer listens for
Name a rejected option and the requirement it failed.

### Common mistakes
Counting licensing alone misses maintenance effort.

### Follow-up
**Q:** How would you break a performance tie?

**A:** Compare upkeep, rollback and migration given team capabilities.

### Going deeper
**Q:** Why record rejected options?

**A:** Budget or traffic changes can invalidate previous constraints.

**Q:** How do you report unsupported hardware?

**A:** Mark it unavailable with a reason. Zero confuses missing support with poor speed.

### Quiz
Which evidence best supports a runtime choice?
- [ ] Fastest single run
- [ ] Feature count
- [x] Matched tests on target hardware
- [ ] Repository stars

### Further reading
- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)
- [Architecture Decision Records](https://adr.github.io/)
- [Martin Fowler](https://martinfowler.com/)
- [Software Engineering at Google](https://abseil.io/resources/swe-book)
- [Technology Radar](https://www.thoughtworks.com/radar)

---

## 8. W14–W17 · GPU Programming

### Key terms
SIMT executes instructions across a group of threads operating on their own data.

Monthly deliverable: CUDA / HIP Benchmark

### One-line answer
Check indices and bounds in GPU vector addition before timing kernels and transfers separately.

### Step by step
**W14 · 04-05–04-11 · GPU Architecture, SIMT**
Explain SIMT divergence by tracing different branches within a warp.

**W15 · 04-12–04-18 · CUDA, Thread, Block, Grid**
Compute a 1D index from block index times block size plus thread index. Guard against indices at or above N.

**W16 · 04-19–04-25 · GPU Memory Hierarchy**
Compare contiguous and strided reads. Record effective bandwidth and access patterns.

**W17 · 04-26–05-02 · HIP, ROCm, CUDA Portability**
Compare CUDA and HIP where supported. Document hardware, compiler flags and synchronization.

### What the interviewer listens for
State useful bytes, timing boundaries and numerical error.

### Common mistakes
Testing only full blocks misses tail errors.

### Follow-up
**Q:** How do you check the final block?

**A:** Use one element more than a block and compare every output with a CPU reference.

### Going deeper
**Q:** How much data does a vector sum move per element?

**A:** Two FP32 reads and one write give 12 useful bytes.

**Q:** How do you compute effective bandwidth?

**A:** Divide 12N bytes by kernel seconds and convert to GB/s.

### Quiz
What can a host timer miss immediately after asynchronous launch?
- [ ] Array length
- [ ] Compiler version
- [ ] Thread index
- [x] Outstanding GPU work

### Further reading
- [CUDA Programming Guide](https://docs.nvidia.com/cuda/cuda-c-programming-guide/)
- [CUDA Best Practices](https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/)
- [AMD ROCm Documentation](https://rocm.docs.amd.com/)

---

## 9. W18–W21 · LLM Inference Internals

### Key terms
Attention uses queries to find relevant positions. KV caching reuses prior keys and values.

Monthly deliverable: LLM Memory Analysis Report

### One-line answer
Estimate weights, KV cache and workspace separately and compare their sum with measured peak memory.

### Step by step
**W18 · 05-03–05-09 · Transformer, Attention**
Trace how a query scores earlier keys and combines their values.

**W19 · 05-10–05-16 · Prefill, Decode, KV Cache**
Record cache growth separately during prefill and decoding.

**W20 · 05-17–05-23 · PagedAttention, FlashAttention**
Contrast cache page allocation in PagedAttention with tiled attention computation in FlashAttention.

**W21 · 05-24–05-30 · Quantization, Precision**
On an available A6000 or Orin NX, vary context, batch or precision one at a time. Compare estimates with measurements.

### What the interviewer listens for
Distinguish cache capacity, allocation and memory traffic.

### Common mistakes
Assuming weight quantization changes cache precision automatically.

### Follow-up
**Q:** Why can measured memory grow in steps?

**A:** An allocator can reserve a full page and reuse it until filled.

### Going deeper
**Q:** Why can a larger batch exhaust memory?

**A:** Weights are shared but sequences generally need their own cache space.

**Q:** What should you test after lowering precision?

**A:** Compare quality and latency on matched cases to verify kernel support pays off.

### Quiz
At fixed precision without sharing, what directly grows a full KV cache?
- [x] More cached tokens
- [ ] Shorter log retention
- [ ] A new service name
- [ ] Less frequent monitoring

### Further reading
- [PagedAttention paper](https://arxiv.org/abs/2309.06180)
- [FlashAttention](https://github.com/Dao-AILab/flash-attention)
- [vLLM Documentation](https://docs.vllm.ai/)

---

## 10. W22–W26 · Inference Optimization

### Key terms
Tail latency describes delays among the slowest requests.

Monthly deliverable: LLM Inference Benchmark Report

### One-line answer
Hold workload fixed and measure first-token time, token gaps, throughput and tail latency together to assess scheduling.

### Step by step
**W22 · 05-31–06-06 · Continuous Batching, Scheduling**
Compare short-request waits under static and continuous batching.

**W23 · 06-07–06-13 · Tensor / Pipeline Parallelism**
Draw communication within a tensor-parallel layer and between pipeline stages.

**W24 · 06-14–06-20 · Triton, GPU Kernel Optimization**
Change one Triton tile size. Validate outputs before comparing runtime.

**W25 · 06-21–06-27 · Nsight, GuideLLM, Profiling**
Capture load and latency with GuideLLM and compare the GPU timeline in Nsight.

**W26 · 06-28–07-04 · Quarterly performance lab**
Summarize P95, P99, VRAM and available energy data. Compare compute and bandwidth ceilings with a roofline model.

### What the interviewer listens for
Quantify the latency cost of throughput gains.

### Common mistakes
Changing model and scheduler together obscures causality.

### Follow-up
**Q:** How do you localize a first-token slowdown?

**A:** Separate queueing from prefill and compare traces at matched input lengths.

### Going deeper
**Q:** Why can larger batches slow the first token?

**A:** At low traffic, waiting to fill a batch can outweigh compute savings.

**Q:** How do you read a roofline bound?

**A:** Compare measured performance with the smaller of peak compute and bandwidth times arithmetic intensity.

### Quiz
Throughput rose. How do you check slow requests?
- [ ] Check only parameter count
- [x] Compare P99 latency under matched load
- [ ] Use only mean GPU utilization
- [ ] Check only batch size

### Further reading
- [Triton Tutorials](https://triton-lang.org/main/getting-started/tutorials/index.html)
- [NVIDIA Nsight Systems](https://developer.nvidia.com/nsight-systems)
- [GuideLLM](https://github.com/vllm-project/guidellm)
- [AMD ROCm Inference](https://rocm.docs.amd.com/)
- [vLLM Optimization](https://docs.vllm.ai/en/latest/configuration/optimization/)

---

## 11. W27–W30 · Software Verification

### Key terms
Property tests check a rule across many generated inputs.

Monthly deliverable: Automated Testing Framework

### One-line answer
Reproduce the bug, verify the fix with the same case and add it to continuous integration.

### Step by step
**W27 · 07-05–07-11 · Unit Test, Integration Test**
Unit-test task transitions and integration-test persistence across restarts.

**W28 · 07-12–07-18 · Property-based Testing**
Generate retry sequences and check that completed tasks never return to running.

**W29 · 07-19–07-25 · Contract Test, Testcontainers**
Start isolated dependencies with Testcontainers. Check API fields and error formats.

**W30 · 07-26–08-01 · AI Code Review, Regression Testing**
Review AI-generated changes. Gate releases on timeout, retry and invalid-parameter tests.

### What the interviewer listens for
Explain the boundary tested and real dependencies left out.

### Common mistakes
Checking success responses without verifying stored state.

### Follow-up
**Q:** How do you handle flaky failures?

**A:** Capture seeds, timing and dependency versions and minimize the failing case.

### Going deeper
**Q:** When is an integration test necessary?

**A:** Transaction rollback and constraints rely on storage behavior that mocks may miss.

**Q:** How do you shrink a failure?

**A:** Remove unrelated actions until a minimal reproducing sequence remains.

### Quiz
What shows the test catches the original defect?
- [ ] Testing only the new build
- [ ] Removing failed assertions
- [x] Fails before the fix and passes afterward
- [ ] A long test name

### Further reading
- [pytest](https://docs.pytest.org/)
- [Hypothesis](https://hypothesis.readthedocs.io/)
- [Testcontainers](https://testcontainers.com/)
- [Google Testing Blog](https://testing.googleblog.com/)

---

## 12. W31–W34 · Agent Evaluation

### Key terms
An end state is an observable outcome such as a created order.

Monthly deliverable: Agent Evaluation Framework

### One-line answer
Score task success, tool choice and argument accuracy separately to locate agent failures.

### Step by step
**W31 · 08-02–08-08 · LLM Evaluation Methodology**
Create fixed cases with expected end states and acceptable alternate paths.

**W32 · 08-09–08-15 · OpenAI Evals, Inspect AI**
Map the cases to OpenAI Evals or Inspect AI and record versions.

**W33 · 08-16–08-22 · Tool Calling, Task Success Rate**
Check tools, arguments, final state and recovery. Save evidence for each.

**W34 · 08-23–08-29 · LLM-as-a-Judge, Promptfoo**
Compare versions with Promptfoo. Audit judge disagreements manually and report cost, duration and regressions.

### What the interviewer listens for
Define denominators, success criteria and human checks.

### Common mistakes
Treating fluent text as proof of completion.

### Follow-up
**Q:** How can you check judge bias?

**A:** Blind versions, swap answer order and compare with human scores.

### Going deeper
**Q:** Can different tool paths both succeed?

**A:** Allow both if they meet permissions, cost limits and end-state requirements.

**Q:** How do you compare regressions?

**A:** List old passes that now fail so new gains cannot hide regressions.

### Quiz
The right tool edits the wrong record. How should you score it?
- [ ] Full success
- [ ] Count only tokens
- [ ] Exclude the case
- [x] Correct tool, failed arguments and task

### Further reading
- [OpenAI Evals](https://github.com/openai/evals)
- [Inspect AI](https://inspect.aisi.org.uk/)
- [Promptfoo](https://github.com/promptfoo/promptfoo)
- [SWE-bench](https://www.swebench.com/)

---

## 13. W35–W39 · System Reliability

### Key terms
An error budget is the tolerated number or share of bad events in a window.

Monthly deliverable: AI System Observability Dashboard

### One-line answer
A service level indicator (SLI) measures performance. Its objective (SLO) determines the allowed bad events in a window.

### Step by step
**W35 · 08-30–09-05 · SLI, SLO, Error Budget**
A 99.9% target over 10,000 eligible requests allows ten bad events.

**W36 · 09-06–09-12 · Retry, Circuit Breaker**
Cap retries and back off for transient failures. Open a circuit breaker for sustained failures.

**W37 · 09-13–09-19 · OpenTelemetry, Distributed Tracing**
Connect Agent, Task, MCP and runtime spans through OpenTelemetry.

**W38 · 09-20–09-26 · Prometheus, Grafana**
Collect request counts in Prometheus and chart budget burn in Grafana.

**W39 · 09-27–10-03 · Quarterly review**
Replay a timeout and correlate logs, metrics and traces to identify the dependency.

### What the interviewer listens for
Connect alerts to user impact and recovery actions.

### Common mistakes
Counting attempts instead of user requests in the denominator.

### Follow-up
**Q:** When should retries stop?

**A:** Stop on permanent errors or when the deadline cannot accommodate another call.

### Going deeper
**Q:** How do retries amplify load?

**A:** Three layers making three attempts each can issue 27 downstream calls.

**Q:** Why avoid request IDs as metric labels?

**A:** Each request creates a new time series. Use traces for individual lookups.

### Quiz
Ten bad events allowed and seven used. How many remain?
- [x] Three
- [ ] Seven
- [ ] Ten
- [ ] Seventeen

### Further reading
- [Google SRE Books](https://sre.google/books/)
- [OpenTelemetry](https://opentelemetry.io/docs/)
- [Prometheus](https://prometheus.io/docs/)
- [Grafana](https://grafana.com/docs/)

---

## 14. W40–W43 · AI Security

### Key terms
Least privilege grants only the operations and resources required.

Monthly deliverable: Agent Security & Reliability Report

### One-line answer
The executor must authorize proposed tool calls against the user, resource and operation.

### Step by step
**W40 · 10-04–10-10 · OWASP GenAI Security**
Use OWASP GenAI risk categories to map external text inputs and reachable data.

**W41 · 10-11–10-17 · Prompt Injection, Tool Permissions**
Use synthetic documents to verify that unauthorized requests are denied without writes.

**W42 · 10-18–10-24 · Container Isolation, Sandboxing**
Check file, network and memory limits in a sandbox using dummy credentials.

**W43 · 10-25–10-31 · Chaos Engineering, Failure Recovery**
Simulate process loss, timeouts, memory exhaustion and dependency outages in isolation. Record recovery time.

### What the interviewer listens for
Separate model intent, execution permissions and isolation boundaries.

### Common mistakes
Relying solely on prompts to limit privileged tools.

### Follow-up
**Q:** How can you verify enforcement?

**A:** Check the denial log and compare resource state before and after.

### Going deeper
**Q:** Does a read-only task need write access?

**A:** Grant scoped reads only. The tool should reject writes.

**Q:** How do you assess containment?

**A:** Verify other jobs finish and resources are reclaimed after the test job stops.

### Quiz
Where should final authorization happen before a write?
- [ ] Model confidence score
- [x] Tool executor
- [ ] Output style
- [ ] Button color

### Further reading
- [OWASP GenAI Security Project](https://genai.owasp.org/)
- [Docker Security](https://docs.docker.com/engine/security/)
- [NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework)
- [Principles of Chaos Engineering](https://principlesofchaos.org/)

---

## 15. W44–W47 · Product Ownership

### Key terms
Acceptance criteria describe a repeatable scenario, action and expected result.

Monthly deliverable: AI Product PRD & Release Plan

### One-line answer
A product requirements document (PRD) translates user pain into measurable acceptance criteria and release decisions.

### Step by step
**W44 · 11-01–11-07 · Problem Definition, Customer Needs**
Identify manual intervention in IndustrialClaw and measure time spent today.

**W45 · 11-08–11-14 · PRD, MVP, Acceptance Criteria**
Scope a minimal feature and specify success, failure handling and performance limits.

**W46 · 11-15–11-21 · Technical Roadmap, DORA Metrics**
Sequence dependencies and track delivery speed and stability with DORA measures.

**W47 · 11-22–11-28 · Ownership, Technical Leadership**
Name a release owner, define stop conditions and rollback, and schedule a design review.

### What the interviewer listens for
Explain feature priority and rollback conditions.

### Common mistakes
Equating deployment count with user value.

### Follow-up
**Q:** How do you decide whether to keep a feature?

**A:** Compare manual intervention and completion time on similar tasks before and after release.

### Going deeper
**Q:** How do you narrow the first release?

**A:** Complete one common workflow and defer automation for rare exceptions.

**Q:** Is faster execution enough to ship?

**A:** Check failures and user completion to guard against correctness loss.

### Quiz
Which acceptance criterion is reproducible?
- [ ] Feature rich
- [ ] Users should be happy
- [x] P95 below two seconds under a defined load
- [ ] Feels faster

### Further reading
- [Amazon Leadership Principles](https://www.amazon.jobs/content/en/our-workplace/leadership-principles)
- [Working Backwards](https://workingbackwards.com/)
- [SVPG](https://www.svpg.com/articles/)
- [Shape Up](https://basecamp.com/shapeup)
- [DORA](https://dora.dev/)
- [Scrum Guide](https://scrumguides.org/)

---

## 16. W48–W52 · Capstone & Interview

### Key terms
A baseline fixes a reference version and workload for comparison.

Monthly deliverable: AI Systems Engineering Portfolio

### One-line answer
Each engineering claim in a portfolio needs a traceable setup, baseline and reproducible evidence.

### Step by step
**W48 · 11-29–12-05 · System Architecture Integration**
Connect C4, distributed task design and ADRs to explain key trade-offs.

**W49 · 12-06–12-12 · Performance & Reliability Validation**
Rerun performance and reliability cases. Integrate agent evaluations, security findings and the PRD.

**W50 · 12-13–12-19 · English Technical Presentation**
Give a ten-minute English talk covering problem, solution, measurements and limits.

**W51 · 12-20–12-26 · AMD / Qualcomm Mock Interview**
Practice an AMD or Qualcomm interview. Explain what needs retesting on new hardware.

**W52 · 12-27–12-31 · Annual review**
Separate verified results, open questions and next steps in the annual review.

### What the interviewer listens for
Separate individual contributions, team results and untested assumptions.

### Common mistakes
Presenting annual goals as measured results.

### Follow-up
**Q:** Can you reuse a speedup on different hardware?

**A:** Retest because bandwidth, compute capacity and software support can shift the bottleneck.

### Going deeper
**Q:** How do you open a ten-minute talk?

**A:** Open with the user problem, constraints and one key measurement before the design.

**Q:** What if the device is unavailable?

**A:** Label estimates, assumptions and planned steps. Leave measured results blank.

### Quiz
What supports a latency improvement claim?
- [ ] A planned target
- [ ] A screenshot without setup details
- [ ] Lines of code
- [x] Matched distributions and reproduction steps

### Further reading
- [Staff Engineer](https://staffeng.com/)
- [www.oreilly.com](https://www.oreilly.com/library/view/the-staff-engineers/9781098118723/)
- [www.oreilly.com](https://www.oreilly.com/library/view/the-managers-path/9781491973882/)

---

## 01. Why does the first token take so long?

### Key terms
TTFT measures time to the first token. TPOT measures the average wait per subsequent token.

### One-line answer
Measure first-token latency separately, then divide the remaining time by the output count minus one to isolate generation speed.

### Step by step
1. The first token arrives at 800 ms and token 101 at 2,800 ms.
2. The 100 intervals average 2,000 / 100 = 20 ms each.
3. If startup is slow, inspect server queue time and prompt processing (prefill).

### What the interviewer listens for
Reconstruct the metrics from timestamps and identify the next trace to inspect.

### Common mistakes
Charging all 800 ms to the GPU ignores networking and queueing.

### Follow-up
**Q:** What if there is only one token?

**A:** There is no subsequent interval. Report TPOT as unavailable.

### Going deeper
**Q:** How can you distinguish queueing from long prompts?

**A:** Vary arrival rate at fixed prompt length, then vary length at fixed rate and compare stage timings.

**Q:** Does a 20 ms average imply smooth streaming?

**A:** Averages can hide stalls. Inspect high percentiles of inter-token gaps.

### Quiz
Token 1 arrives at 800 ms and token 101 at 2,800 ms. What is TPOT?
- [ ] 8 ms
- [x] 20 ms
- [ ] 28 ms
- [ ] 800 ms

---

## 02. Why can requests exhaust memory after the model loads?

### Key terms
The KV cache stores past keys and values per layer for reuse by attention.

### One-line answer
For full attention, raw KV bytes equal 2 times layers times KV heads times head dimension times bytes per element times total cached tokens.

### Step by step
1. Assume 32 layers, 8 KV heads, 128 dimensions per head and 2 bytes per element.
2. Each token takes 131,072 bytes, or 128 KiB.
3. Four requests caching 4,096 tokens each need 2 GiB without sharing.

### What the interviewer listens for
Budget weights, cache and workspace separately.

### Common mistakes
Using query heads instead of KV heads for grouped-query attention.

### Follow-up
**Q:** What changes with longer output?

**A:** Another 1,024 cached tokens per request adds 512 MiB across the four requests.

### Going deeper
**Q:** Why might measurements differ?

**A:** Page allocation can reserve extra space and shared prefixes can reduce storage.

**Q:** What if weights use four bits?

**A:** Check the cache dtype separately. The estimate holds if KV stays at 16 bits.

### Quiz
At 128 KiB per token, how much do four unshared caches of 4,096 tokens each need?
- [ ] 128 MiB
- [ ] 512 MiB
- [x] 2 GiB
- [ ] 8 GiB

---

## 03. Must a short request wait for the entire batch?

### Key terms
Continuous batching lets the scheduler change batch membership between generation iterations.

### One-line answer
Continuous batching can admit requests at iteration boundaries when cache and compute budgets permit.

### Step by step
1. Two slots are occupied. A needs 100 more tokens, B needs two and C is waiting.
2. At one token each per round, B finishes after two rounds and A has 98 left.
3. If resources permit, C can start prefill in the next round.

### What the interviewer listens for
Distinguish admission from first-token delivery.

### Common mistakes
Assuming an open slot guarantees enough GPU memory.

### Follow-up
**Q:** What if C has a long prompt?

**A:** Chunk prefill to interleave decoding for A and measure its output gaps.

### Going deeper
**Q:** How can long requests avoid starvation?

**A:** Increase priority with wait time and inspect delays by request length.

**Q:** How would you verify the change?

**A:** Replay identical arrival times and lengths. Compare throughput, TTFT and inter-token gaps.

### Quiz
B finishes in round two. With enough resources, when can C first join?
- [x] At the start of round three
- [ ] After A finishes
- [ ] After all requests are resubmitted
- [ ] Before round two starts

---

## 04. How do you find capacity under a latency target?

### Key terms
P95 is the 95th percentile. Arrival and completion rates count incoming and finished requests per second.

### One-line answer
Increase arrival rate in steps and retain the highest tested load that meets latency and error targets without sustained queue growth.

### Step by step
1. Require P95 TTFT at most one second and errors below 1%. Fix the input and output length distributions.
2. At 8 requests per second P95 is 0.8 seconds. At 10 it is 1.3 seconds. Both runs have stable queues and no errors.
3. Eight requests per second passed. Test nine next to narrow the range.

### What the interviewer listens for
State the workload assumptions and the untested range.

### Common mistakes
Treating the highest passing sample as a hard limit.

### Follow-up
**Q:** Why inspect the queue?

**A:** With ten arrivals and nine completions per second and no drops, outstanding work grows by 60 per minute.

### Going deeper
**Q:** How do timeouts count?

**A:** Count timeouts as failures and report total requests to avoid survivor bias.

**Q:** Why repeat runs?

**A:** Warmup and bursts affect tail latency. Standardize warmup and repeat steady-state measurements.

### Quiz
Eight requests per second passes and ten misses the target. What follows?
- [ ] Nine must pass
- [ ] Eight is the hardware limit
- [ ] Deploy at ten
- [x] Eight passed. Test nine next
