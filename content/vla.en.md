# VLA notes (English)

English text for the notes in `vla.zh.md`, matched by note number. The Chinese file holds each note's chapter; how to add a note is described at the top of it.

---

## 0. What is the core difference between VLA and VLM?

### Key terms
- **VLM (vision-language model)**: looks at images and reads text, then outputs a text answer, such as describing a scene or answering a question.
- **VLA (vision-language-action)**: builds on a VLM's understanding and also outputs actions a robot can execute.
- **Policy output**: the action target the model produces, such as an end-effector pose, joint targets, or gripper open/close.
- **Low-level actuation**: turning action targets into motor current or torque, handled by the controller.
- **Controller**: software or hardware that tracks targets at high frequency, handling feedback and safety limits.

### One-line answer
A VLM understands images and text and outputs text, while a VLA can also generate actions a robot can execute from observations and instructions, such as end-effector poses, joint targets, or gripper commands; a VLA usually does not output motor torque directly but hands its targets to a low-level controller that converts them, tracks them, and applies safety limits.

### Step by step
1. **The same scene**: a red cup and a blue cup on a table, with the instruction "pick up the red cup".
2. **VLM output**: "The red cup is on the left of the image, near the table edge." That is a text description.
3. **VLA output**: an action, such as move the end effector to a coordinate, close the gripper, lift 10 cm.
4. **Action form**: commonly changes in end-effector position and orientation (for example 7 dimensions: xyz, rotation, gripper), or joint targets.
5. **Low-level execution**: the controller tracks these targets at 100 Hz or more and handles limits on speed, torque, and collisions.
6. **Division of labor**: the VLA decides what to do; the controller handles how to do it safely.

### Diagram
Camera image and language instruction → The VLA predicts an action target → The controller turns it into motor commands → The robot executes

### What the interviewer listens for
- That what a VLA adds is action output.
- The difference between policy output and low-level actuation.
- That actions can be represented in different ways.

### Common mistakes
- Saying a VLA drives the motors directly.
- Thinking a VLM that prints an "action" as text is a VLA.
- Ignoring the role of the controller and safety limits.

### Follow-up
**Q:** Why doesn't a VLA usually output motor torque directly?

**A:** Torque control needs very high frequency (often 1 kHz or more) and an accurate dynamics model, while one large-model inference can take tens to hundreds of milliseconds, so it can't keep up; outputting torque directly also makes safety limits hard to apply. Having the VLA output higher-level targets for the controller to track at high frequency makes both speed and safety easier.

### Going deeper
**Q:** Should a VLA's action space be end-effector coordinates or joint angles?

**A:** End-effector coordinates (task space) are intuitive and easier to share across robots but need inverse kinematics, which can hit singularities or have no solution; joint angles are directly executable but tied to one robot and don't transfer. The choice usually depends on the data sources and cross-robot needs.

**Q:** How does evaluating a VLA differ from evaluating a VLM?

**A:** A VLM can be scored on answer accuracy; a VLA's actions must be executed in a real or simulated environment to see their effect, measuring task success, completion time, collisions, and human interventions. Low offline action error doesn't guarantee the task gets done.

### Quiz
What is the core difference between VLA and VLM?
- [ ] VLA only produces text
- [x] VLA generates actions from observations and instructions
- [ ] VLM requires ROS 2
- [ ] VLA does not need robot state

---

## 1. What is the typical VLA data flow?

### Key terms
- **Robot state**: proprioceptive information such as joint angles, velocities, and gripper opening.
- **Multimodal encoding**: turning images, text, and state into vectors and fusing them.
- **Action head**: the module that outputs actions from the fused information.
- **Safety check**: checking whether an action exceeds limits on speed, range, or force.
- **Closed loop**: reading back sensor information after execution as input to the next decision.

### One-line answer
A typical VLA encodes and fuses camera images, the language instruction, and robot state, an action head outputs actions, a safety check passes them to the controller to execute, and sensor state is read back afterwards to close the loop; when explaining it, state each stage's input, output, frequency, and responsibility.

### Step by step
1. **Sensing**: the camera captures images at 30 FPS, joint encoders report state at 200 Hz, and the user gives one language instruction.
2. **Encode and fuse**: a vision encoder handles images, a language model the instruction, and a small network the state, all fused into one conditioning representation.
3. **Action head**: outputs several future steps, for example running at 10 Hz and producing 8 steps each time.
4. **Safety check**: limits speed, workspace, and force, and discards stale or abnormal actions.
5. **Controller**: tracks the action targets at 100 Hz or more.
6. **Feedback**: new images and state after execution feed the next inference.

### Diagram
Camera, language and robot state → Multimodal encoding and fusion → Action head → Safety check and controller → Actuation
Read sensors back after execution → Update the next observation

### What the interviewer listens for
- Each stage's inputs and outputs.
- The different frequencies of different stages.
- Safety checks and the closed loop.

### Common mistakes
- Drawing only "image → model → action", leaving out state and the controller.
- Not mentioning frequency, as if the whole path ran at one speed.
- Ignoring the safety check.

### Follow-up
**Q:** Which stage in this flow most often becomes the latency bottleneck?

**A:** Usually model inference (a large VLA can take tens to hundreds of milliseconds), but preprocessing (resizing, format conversion), data movement, queuing, and waiting for the next control cycle are often underestimated. Measure each stage with timestamps instead of looking only at the model's inference time.

### Going deeper
**Q:** How can images and state at different frequencies be used together?

**A:** Align them by timestamp: every sample records its capture time, and at inference you take the image and state nearest the same moment (interpolating if needed), keeping the latest data in buffers. Different frequencies aren't the problem; misaligned times are.

**Q:** How many loops are closed here?

**A:** At least two: each VLA inference uses new observations (a low-frequency loop), and each controller cycle corrects tracking error with encoder feedback (a high-frequency loop). Each has its own deadline and must be designed and verified separately.

### Quiz
What is the typical VLA data flow?
- [ ] Image → LLM → HTML
- [x] Camera, instruction, and robot state → model → actions → controller
- [ ] GPU → CPU → NPU
- [ ] Text input alone

---

## 2. How does action tokenization represent continuous actions?

### Key terms
- **Continuous action**: for example moving the end effector 0.0234 m along x, any real number.
- **Normalization**: scaling each dimension into a fixed range, such as [−1, 1].
- **Bin**: the range split into 256 equal parts, each mapped to an integer.
- **DoF (degrees of freedom)**: the number of dimensions in the action vector, such as 7.
- **Autoregressive generation**: generating one token at a time, each depending on the ones before.

### One-line answer
Action tokenization normalizes each action dimension and quantizes it into discrete bins, so a Transformer can generate action tokens the way it generates text tokens; the costs are quantization error and the latency of generating one token at a time, and coarser bins can mean larger error.

### Step by step
1. **Raw action**: a 7-dimensional vector, such as an x displacement of 0.0234 m.
2. **Normalize**: using training-data statistics (for example the 1st and 99th percentiles), scale x into [−1, 1], giving 0.47.
3. **Quantize**: split [−1, 1] into 256 bins, each about 0.0078 wide; 0.47 falls in bin 188.
4. **Generate**: the model outputs 7 tokens in order, each the bin index for one dimension.
5. **Restore**: take the bin's center value and denormalize back to meters.
6. **Error**: the maximum error is about half a bin; if x spans ±5 cm, half a bin is about 0.2 mm.

### Diagram
Continuous action values → Normalize with statistics → Quantize into bin indices → The model generates tokens → Decode and denormalize

### What the interviewer listens for
- The full flow of normalizing, quantizing, and restoring.
- Estimating quantization error.
- The latency cost of autoregression.

### Common mistakes
- Thinking 256 bins × 7 dimensions needs a 256⁷-sized vocabulary: 256 tokens per dimension is enough.
- Ignoring that normalization statistics must match training.
- Not evaluating how quantization error affects fine manipulation.

### Follow-up
**Q:** With 7-dimensional actions and 256 bins per dimension, how large an action vocabulary does the model need?

**A:** Only 256 action tokens (shareable across dimensions), generated 7 at a time in order. The number of combinations is 256⁷, but the model generates one dimension at a time and needs no token per combination. The cost is 7 generation steps per action, with latency growing with dimension.

### Going deeper
**Q:** How can the number of action tokens or the latency be reduced?

**A:** For example, compress an action sequence with a frequency-domain transform (such as DCT) before tokenizing to reduce the tokens to generate; switch to continuous generation (diffusion, flow matching) to produce a whole chunk at once; or decode several dimensions in parallel. Compare precision and latency for each.

**Q:** Moving to a robot with a different action range, how should quantization be handled?

**A:** Recompute normalization statistics from the new robot's data and confirm the action semantics (coordinate frame, units, dimension order) match; reusing old statistics can make the same token mean a completely different real action.

### Quiz
How does action tokenization represent continuous actions?
- [ ] Split images into patches
- [x] Map continuous action values to discrete bins
- [ ] Add Gaussian noise to actions
- [ ] Send TCP packets to motors

---

## 3. What is action chunking?

### Key terms
- **Action chunk**: actions for several future time steps predicted at once, such as 16 steps.
- **Inference rate**: how many times per second the model runs.
- **Receding horizon**: executing only the first part of each prediction, then predicting again from new observations.
- **Stale chunk**: by the later steps, the observation the prediction was based on is out of date.

### One-line answer
Action chunking predicts actions for several future time steps at once, lowering how often the model must rerun and making motion more coherent; but by the later part of a chunk its observation is stale and reactions slow down, so it is often paired with a receding horizon that executes only the first part before replanning from new observations.

### Step by step
1. **Step-by-step prediction**: control at 50 Hz means running the model every 20 ms; a large model takes 100 ms and can't keep up.
2. **Chunked prediction**: predict 16 steps (0.32 s) at once, so the model runs only every 0.32 s.
3. **The problem**: the object gets bumped at step 2, but the remaining 14 steps still run as planned until the next inference corrects it.
4. **Receding horizon**: execute only the first 8 steps before predicting again from new observations, balancing reaction speed against inference load.
5. **Evaluate**: compare success rate, reaction time, and smoothness across chunk lengths and execution fractions.

### Diagram
Predict a chunk from the current observation → Execute the first part → Get a new observation → Predict the next chunk

### What the interviewer listens for
- The benefit of lowering the inference rate.
- The stale-chunk problem.
- How a receding horizon works and its trade-off.

### Common mistakes
- Thinking a lower inference rate makes each inference cheaper: each run costs the same or more.
- Executing a whole chunk before replanning, reacting too slowly to disturbances.
- Not measuring the effect of different chunk lengths.

### Follow-up
**Q:** How should the chunk length be chosen?

**A:** Too short: the inference rate is high, the model may not keep up, and motion is less coherent; too long: reactions are slow and disturbances take long to correct. Choose by inference latency, how dynamic the task is, and the control rate, and compare success rate and reaction time on real tasks.

### Going deeper
**Q:** What if motion is discontinuous at the handover between old and new chunks?

**A:** Blend smoothly at the handover (for example a linear mix over a few steps), start the new prediction from the actual current state, or fuse overlapping predictions with temporal ensembling; but blending can also add lag or produce unreasonable averages, so evaluate tracking error.

**Q:** What if the previous chunk runs out before inference finishes?

**A:** Design for it up front: start inference before the chunk is used up (asynchronous inference); if it truly can't make it, the controller should enter a safe behavior (slow down, hold pose, or stop in a controlled way) rather than reuse old actions indefinitely.

### Quiz
What is action chunking?
- [ ] Run full inference at every step
- [x] Predict a sequence of future actions at once
- [ ] Compress actions into video
- [ ] Reduce the controller to 1 Hz

---

## 4. How do open-loop and closed-loop control differ?

### Key terms
- **Open loop**: executes planned actions without correcting from new feedback.
- **Closed loop**: keeps reading new observations or sensors and corrects actions by the error.
- **Deadline**: how long each pass of a loop may take.
- **Hierarchical control**: a slow upper planning layer plus a fast lower tracking layer.

### One-line answer
Open loop executes planned actions without correcting from new feedback, while closed loop keeps correcting from new observations; VLA systems often pair a low-frequency VLA policy with a high-frequency closed-loop controller, and the two can coexist, but you should state clearly each loop's frequency and deadline.

### Step by step
1. **Open-loop example**: the robot follows a precomputed trajectory, doesn't notice the table was pushed, and grasps empty air.
2. **Closed-loop example**: each new image confirms the cup's position, and drift is corrected.
3. **Where the VLA sits**: it infers 5-10 times per second and revises the plan from new images, a low-frequency closed loop.
4. **Where the controller sits**: joint controllers run 500-1000 times per second and correct tracking error from encoder feedback, a high-frequency closed loop.
5. **Inside a chunk**: between two VLA inferences, the chunk runs open loop with respect to vision, but joint position is still closed loop through the controller.

### Diagram
VLA at low frequency: new image → update the action plan
Controller at high frequency: read encoders → correct tracking error → output motor commands

### What the interviewer listens for
- An example that shows the difference.
- That the VLA and controller form different loops at different frequencies.
- Each loop's deadline stated clearly.

### Common mistakes
- Calling a VLA system purely closed loop or purely open loop.
- Ignoring that chunk execution is open loop with respect to vision.
- Not saying which loop has which deadline.

### Follow-up
**Q:** While a chunk executes, the object is suddenly moved. How does the system react?

**A:** The controller keeps tracking the original target and can't see the object move; correction waits until the next VLA inference with a new image. So chunks shouldn't be too long, or there should be event-triggered replanning (for example rerunning inference or stopping when contact force looks abnormal).

### Going deeper
**Q:** What happens if the high-frequency controller misses its deadline?

**A:** Delayed control commands increase tracking error and can cause oscillation, and in contact tasks may apply excessive force. So high-frequency control loops usually run on a real-time system, isolated from GPU inference with its unpredictable latency, and are monitored by a watchdog.

**Q:** When is open-loop execution acceptable?

**A:** When the environment is stable, actions are short, and errors are tolerable, such as repetitive motions on a fixed fixture; or as a short, bounded bridge while closed-loop information is temporarily unavailable. Even then, keep safety limits and timeout handling.

### Quiz
How do open-loop and closed-loop control differ?
- [ ] Closed-loop needs no sensors
- [ ] Open-loop guarantees safety
- [x] Closed-loop corrects actions using new feedback
- [ ] They are identical

---

## 5. Why does a VLA need proprioception?

### Key terms
- **Proprioception**: the robot's sense of its own state, such as joint angles, velocities, and gripper opening.
- **Observation ambiguity**: state that images alone can't pin down, such as an occluded arm or a velocity you can't see.
- **Timestamp**: the time each sample was captured.
- **Interpolation**: estimating a value at an in-between moment from the samples before and after.

### One-line answer
Cameras see the outside world, and proprioception tells the model the robot's own joint positions, velocities, and gripper state, reducing the ambiguity of relying on images alone; images and state at different rates must be aligned with timestamps, buffers, and interpolation before going to the policy together.

### Step by step
1. **Ambiguity example**: half the arm is blocked by an object, so the elbow angle can't be seen; or a still arm and a slowly moving arm look the same in one image.
2. **State fills the gap**: joint encoders give angles and velocities directly, and the gripper sensor gives its opening.
3. **Rate difference**: the camera runs at 30 FPS (one image every 33 ms), joint state at 200 Hz (one sample every 5 ms).
4. **Align**: take the image's capture time, find the state samples before and after it in the buffer, and interpolate to the same moment.
5. **Feed the model**: encode the image together with the aligned state.

### Diagram
Camera image with a timestamp → Joint state stored in a buffer → Interpolate to the image time → Feed both to the policy

### What the interviewer listens for
- Information images can't provide.
- How to align data at different rates.
- That timestamps must come from a consistent source.

### Common mistakes
- Aligning by arrival time instead of capture time.
- Thinking images are enough to know the robot's state.
- Ignoring that camera and controller clocks aren't synchronized.

### Follow-up
**Q:** Why align by capture time rather than arrival time?

**A:** Between capture and arrival an image goes through exposure, transfer, and decoding, which can add tens of milliseconds of variable delay; aligning by arrival pairs newer joint state with older images, and the model learns the wrong correspondence. Use the sensor's capture timestamp and keep device clocks synchronized.

### Going deeper
**Q:** Could adding proprioception make the model over-rely on it?

**A:** Yes. The model may "memorize trajectories" from joint state alone and ignore where objects are in the image, failing when object positions change. Add noise or random masking to the state during training, and test generalization when object positions vary.

**Q:** Different robots have different state dimensions. How is that handled?

**A:** Use a state encoder per robot to map different dimensions into a shared representation, and unify units, coordinate frames, and normalization. This is one of the main challenges of cross-embodiment learning.

### Quiz
Why does a VLA need proprioception?
- [ ] It is only needed for audio
- [x] It provides the robot’s joint and pose information
- [ ] It replaces cameras
- [ ] It is only used during training

---

## 6. What characterizes a diffusion policy?

### Key terms
- **Diffusion policy**: treats an action sequence as the sample to generate, producing actions by denoising step by step from noise.
- **Denoising steps**: how many network passes it takes to go from noise to the final action.
- **Multimodal distribution**: several valid ways to act in the same situation, such as going around an obstacle on the left or the right.
- **Condition**: observations such as images and state that guide the denoising.

### One-line answer
A diffusion policy, conditioned on observations, generates continuous actions by denoising step by step from noise, and can represent multimodal strategies without averaging two valid behaviors into an invalid one; but inference cost grows with the number of denoising steps, and reducing steps requires revalidating success rate, smoothness, and safety.

### Step by step
1. **The multimodal problem**: half the demonstrations go around an obstacle on the left and half on the right. A model trained with mean squared error learns the average: straight into the obstacle.
2. **The diffusion approach**: learn the whole action distribution; generation starts from noise and ends at one of the valid behaviors.
3. **Training**: add noise to demonstrated actions, and the network, conditioned on observations, predicts the noise.
4. **Inference**: for example 100 denoising steps, one network pass each; at 5 ms per step that's 500 ms.
5. **Speed-up**: methods such as DDIM bring it down to 10 steps, about 50 ms, but success rate and smoothness must be retested.

### Diagram
Observations as the condition → Start from noisy actions → Denoise repeatedly → Get an action sequence

### What the interviewer listens for
- The advantage of handling multimodal distributions.
- The link between latency and denoising steps.
- Revalidation after reducing steps.

### Common mistakes
- Thinking a diffusion policy runs the network only once.
- Looking only at speed after reducing denoising steps.
- Answering latency questions without stating steps and per-step time.

### Follow-up
**Q:** An interviewer asks about a diffusion policy's latency. How do you answer?

**A:** Break it into "denoising steps × per-step time + pre- and post-processing", for example 10 steps × 5 ms + 10 ms of encoding = 60 ms; then explain, with action chunking, how much motion each inference covers and how the controller keeps executing during inference.

### Going deeper
**Q:** Why does mean-squared-error regression fail on multimodal cases?

**A:** The optimal solution under mean squared error is the conditional mean. The average of left and right falls in the middle, right into the obstacle. Diffusion, Gaussian mixtures, or discrete tokens can represent several peaks and avoid this.

**Q:** How can a diffusion policy generate in one step?

**A:** Distillation (training a student to imitate the multi-step result in one step), consistency models, and similar. Speed improves greatly, but multimodal expressiveness or precision may suffer, so compare on real tasks.

### Quiz
What characterizes a diffusion policy?
- [ ] It only supports discrete actions
- [x] It generates actions through iterative denoising
- [ ] It needs no observation conditioning
- [ ] It always requires one inference step

---

## 7. How is flow matching used in VLA?

### Key terms
- **Flow matching**: learns a velocity field describing how samples should flow from noise to real data.
- **Velocity (vector) field**: at each position and time, which direction to move and how fast.
- **Numerical integration**: moving along the velocity field in small steps, such as with Euler's method.
- **π0**: a representative VLA that generates actions with flow matching.

### One-line answer
Flow matching learns a velocity field that maps a simple noise distribution onto the real action distribution, and at inference integrates numerically from noise to produce a continuous action chunk; π0 is the representative example, and the numerical integration usually takes several model passes, so it does not guarantee a single forward pass.

### Step by step
1. **Training sample**: take a real action sequence x₁ and noise x₀, and pick a point between them, xₜ = (1 − t)x₀ + t·x₁.
2. **Training target**: given xₜ and time t (plus observation conditions), the network predicts the velocity x₁ − x₀.
3. **Inference**: start from noise and take, say, 10 Euler steps, each x ← x + 0.1 × predicted velocity.
4. **Output**: a continuous action sequence, for example 50 steps.
5. **Versus diffusion**: the paths are straighter, so fewer steps often give good results, but it is still multi-step.

### Diagram
Start from noisy actions → The network predicts the velocity → Integrate one small step along it → Repeat until the action chunk is ready

### What the interviewer listens for
- That what is learned is a velocity field.
- That inference needs numerical integration.
- That π0 is the representative case.

### Common mistakes
- Saying flow matching always needs only one forward pass.
- Treating it as identical to diffusion: the ideas are close but the training targets differ.
- Not explaining how integration steps affect latency.

### Follow-up
**Q:** How do you decide the number of integration steps?

**A:** Compare latency and task performance at different step counts on the target hardware: fewer steps mean lower latency but possibly rougher actions; more are more precise but slower. Pick the fewest steps whose timing, success rate, and smoothness are all acceptable.

### Going deeper
**Q:** Why is flow matching often seen as better suited than diffusion to real-time action generation?

**A:** Its training paths are straight lines between noise and data, so the learned velocity field is smoother and fewer integration steps often give similar quality; the training target is also simpler. The real advantage must still be compared on the same task and hardware.

**Q:** Can inference reuse the previous chunk to speed up?

**A:** You can try initializing the new chunk from the second half of the previous one instead of pure noise, reducing the steps needed and making neighboring chunks more continuous; but it may carry forward an outdated plan, so verify how it reacts to disturbances.

### Quiz
How is flow matching used in VLA?
- [ ] Directly solve inverse kinematics
- [x] Learn a vector field along a probability path to generate actions
- [ ] It is only a quantization method
- [ ] Replace camera calibration

---

## 8. What does an action expert do?

### Key terms
- **VLM backbone**: the pretrained vision-language model that understands images and instructions.
- **Action expert**: a module dedicated to generating actions, taking semantic conditions from the backbone plus robot state and outputting continuous actions.
- **Semantic condition**: the backbone's representation of what to do and where the target is.
- **Precision sensitivity**: how much results change when quantized or run at lower precision.

### One-line answer
In some VLA designs the VLM backbone extracts semantic conditions and a dedicated action expert fuses in robot state and predicts continuous actions, separating semantic understanding from continuous control generation; this is how some architectures work rather than all models, and the two parts' inference rates and precision sensitivity can be handled separately.

### Step by step
1. **The backbone's job**: understand "put the red cup in the box" and the image, producing a semantic representation.
2. **The action expert's job**: combine the semantic representation with joint state and generate a continuous chunk with flow matching or diffusion.
3. **Scale**: the backbone often has billions of parameters; the action expert is smaller, say hundreds of millions.
4. **Rate**: the backbone's representation can update less often, while the action expert can run more often or take several generation steps.
5. **Precision**: action generation is more sensitive to numeric error, so it often keeps higher precision when quantizing.

### Diagram
Image and instruction enter the VLM backbone → Produce semantic conditions → The action expert fuses robot state → Output continuous actions

### What the interviewer listens for
- The reasons for the split.
- That not every VLA is designed this way.
- The effect on inference rate and precision.

### Common mistakes
- Thinking every VLA has an action expert.
- Quantizing the backbone and action head the same way without evaluation.
- Not measuring the two parts' latency separately.

### Follow-up
**Q:** When quantizing, why keep the action expert at higher precision?

**A:** Actions are continuous values, and small errors can turn directly into position offsets or jitter that hurt grasp success; the action expert has few parameters, so keeping high precision costs little memory. The backbone holds most of the parameters, so quantizing it gains more. Test each layer's sensitivity in practice.

### Going deeper
**Q:** How does information pass between the backbone and the action expert?

**A:** Commonly the action expert reads the backbone's intermediate representations or KV through attention (shared attention layers, cross-attention), or takes only a few output vectors. The design affects latency and whether the backbone's computation can be cached.

**Q:** Can the backbone run at a low rate and the action expert at a high rate?

**A:** It's a valid design direction: the semantic representation changes slowly and can update every few cycles, while the action expert generates repeatedly with the latest state; but check behavior when the semantic representation goes stale, such as whether it reacts in time when an object is moved.

### Quiz
What does an action expert do?
- [ ] Display the UI
- [x] Generate actions through a specialized module
- [ ] Act as a motor driver
- [ ] Compress images

---

## 9. Why should temporal ensembling be used carefully?

### Key terms
- **Temporal ensembling**: when several overlapping chunks have predicted the same moment, executing a weighted average of those predictions.
- **Overlapping predictions**: each inference predicts several future steps, so consecutive inferences overlap in time.
- **Tracking error**: the gap between the actual motion and the target.
- **Response lag**: the time between a change in the environment and the action responding.

### One-line answer
Temporal ensembling fuses different chunks' predictions for the same moment to improve smoothness, but averaging conflicting action modes can produce invalid trajectories and the weighting adds smoothing lag; evaluate it by tracking error and response lag, not only by whether the trajectory looks smooth.

### Step by step
1. **Overlap**: inferring every 0.1 s with each prediction covering 0.5 s means each moment is predicted by 5 inferences.
2. **Weighted average**: for example weighting older predictions more or less, averaging into the final action, which smooths the trajectory.
3. **Conflict example**: an older prediction plans to go around on the left and a newer one switches to the right; the average goes straight into the obstacle.
4. **Lag**: weighting older predictions dilutes corrections from new observations, so reactions slow down.
5. **Evaluate**: measure tracking error, response lag, and success rate against a version without ensembling.

### Diagram
Several inferences predict the same moment → Weighted average → The trajectory gets smoother → Check for invalid averaged actions and lag

### What the interviewer listens for
- How ensembling works and what it buys.
- An example of multimodal conflict.
- Evaluating with tracking error and response lag.

### Common mistakes
- Thinking smooth means accurate.
- Averaging directly on a multimodal policy.
- Not measuring response lag.

### Follow-up
**Q:** If predictions differ a lot from each other, what should you do?

**A:** A large difference may mean the policy switched modes (for example going around the other side), so don't average; use the newest prediction, or ensemble only when the difference is below a threshold. Also log these events to check whether they were reasonable replans.

### Going deeper
**Q:** Besides temporal ensembling, how else can motion be smoothed?

**A:** Limit velocity and acceleration in the controller, interpolate trajectories smoothly, add a smoothness loss in training, or start each new chunk from the actual current state. Each can add lag or limit reactions, so evaluate them together.

**Q:** What difference does weighting newer versus older predictions make?

**A:** Weighting newer predictions reacts faster but may be jumpier; weighting older ones is smoother but reacts more slowly. Choose by how dynamic the task is, and compare quantitatively by response lag and success rate.

### Quiz
Why should temporal ensembling be used carefully?
- [ ] It guarantees zero latency
- [ ] It always improves success
- [x] It can average actions into an invalid trajectory
- [ ] It requires four GPUs

---

## 10. How do behavior cloning and reinforcement learning differ?

### Key terms
- **Behavior cloning (BC)**: supervised learning that treats expert demonstrations as the correct answers.
- **Reinforcement learning (RL)**: improving a policy by trying things in an environment and using rewards.
- **Distribution shift**: the model reaches states that never appeared in the demonstrations.
- **DAgger**: let the model run, have an expert label the right action for the states it reaches, and add them to training.

### One-line answer
BC does supervised learning on expert demonstrations, simple and effective but prone to distribution shift as small errors compound into states never seen in demonstrations; RL improves the policy through interaction and rewards and can surpass the demonstrations, but must handle safe exploration and reward design, and the two are often combined.

### Step by step
1. **BC training**: collect 1000 human teleoperated grasps and learn "see this image, do this action".
2. **Distribution shift**: the model is off by 1 cm at the first step, the next images are ones never seen in demonstrations, and the error grows.
3. **DAgger**: let the model run, have the expert label correct actions for the drifted states, add the data, and retrain.
4. **RL training**: define a reward (+1 for lifting the object) and try many times in simulation or reality.
5. **RL's difficulty**: random exploration on a real robot can break things; with a poorly designed reward, the model finds loopholes.
6. **Combine**: get a good starting point with BC, then fine-tune with RL to raise success rate.

### Diagram
BC: collect expert demonstrations → supervised learning → deploy
RL: try in the environment → get rewards → update the policy → try again

### What the interviewer listens for
- Where the data and learning signal come from.
- BC's distribution shift and DAgger.
- RL's safety and reward problems.

### Common mistakes
- Thinking enough BC demonstrations eliminate distribution shift.
- Ignoring RL's safety cost on real robots.
- Treating the two as mutually exclusive.

### Follow-up
**Q:** When collecting demonstrations, how can distribution shift be reduced?

**A:** Deliberately include recovery actions in the demonstrations (drift a little on purpose and pull back) so the model learns to recover; increase the variety of initial states and object positions; and use DAgger to collect states the model actually reaches.

### Going deeper
**Q:** Why is RL often done in simulation?

**A:** Simulation allows fast, parallel trials without damaging hardware and can reset the environment; but simulation differs from reality, so domain randomization, system identification, and real-data fine-tuning are used to narrow the gap.

**Q:** What happens with a poorly designed reward?

**A:** The model finds behavior that scores high but misses the intent, for example learning to close the gripper on nothing if the reward only checks "gripper closed". Rewards must correspond to real task completion, and actual behavior should be checked by people.

### Quiz
How do behavior cloning and reinforcement learning differ?
- [ ] BC only trains language
- [x] BC learns demonstrations; RL maximizes return
- [ ] RL needs no environment interaction
- [ ] They are identical

---

## 11. What is the main challenge in cross-embodiment learning?

### Key terms
- **Embodiment**: a robot's physical build, including degrees of freedom, joints, gripper, and sensors.
- **Cross-embodiment learning**: training one model on data from many different robots.
- **Action semantics**: what each dimension of the action vector means, in what units and coordinate frame.
- **Embodiment-specific encoder/decoder**: per-robot conversion modules.

### One-line answer
The main challenge is that action semantics differ between robots: degrees of freedom, joint order, coordinate frames, control interfaces, and action limits all vary, so action vectors of the same length don't mean the same actions; don't mix raw action vectors directly, but align them with per-robot encoding and decoding, normalization, and data formats.

### Step by step
1. **Example**: robot A's first action dimension is end-effector x displacement (meters); robot B's is the first joint angle (radians). Mixed directly, the model learns contradictory mappings.
2. **Different DoF**: 6-axis arms, 7-axis arms, dual arms, and mobile bases have different action dimensions.
3. **Different frames**: base frame, end-effector frame, camera frame.
4. **Alignment**: unify units and frames, normalize per robot, and use per-robot input and output heads.
5. **Data labels**: each sample records its robot type and control mode, and the model conditions on them.

### Diagram
Raw data from different robots → Unify units and coordinate frames → Normalize each robot separately → Per-robot encoding and decoding → A shared model backbone

### What the interviewer listens for
- Concrete ways action semantics differ.
- That raw action vectors can't be mixed directly.
- Concrete alignment methods.

### Common mistakes
- Thinking matching dimensions means data can be mixed.
- Using one set of normalization statistics for every robot.
- Ignoring differences in control mode (position versus velocity control).

### Follow-up
**Q:** How do you deploy a cross-embodiment model on a new robot?

**A:** Collect a small number of demonstrations on the new robot, confirm its action semantics and compute normalization statistics, train or fine-tune its own action head (fine-tuning the whole model if needed), and verify success rate and safety limits on real tasks.

### Going deeper
**Q:** Why do cross-embodiment learning at all, instead of training each robot separately?

**A:** One robot's data is limited; data from many robots helps the model learn more general visual and task understanding, needing less data for new tasks or robots. That only holds if alignment is done well; otherwise mixed data does harm.

**Q:** How do end-effector action representations help cross-embodiment learning?

**A:** End-effector poses mean roughly the same thing across arms ("where the hand moves"), so they're easier to share than joint angles; but workspace, reach, and gripper differences still need handling, and each robot's inverse kinematics converts them into joint commands.

### Quiz
What is the main challenge in cross-embodiment learning?
- [ ] All robots have the same joint count
- [x] Action semantics differ between robots
- [ ] Physical data is unnecessary
- [ ] All cameras must be identical

---

## 12. What happens with a 100 ms camera/action misalignment?

### Key terms
- **Time misalignment**: the paired image and action in the data actually happened at different times.
- **Capture timestamp**: the time the image was actually taken.
- **Action execution timeline**: the times actions were actually sent and executed.
- **Observation-action mapping**: what the model learns, "see this, do that".

### One-line answer
Misalignment teaches the model the wrong observation-action mapping, causing position offsets, lagging when following, or oscillation; align the data on image capture times and the action execution timeline, and put data quality ahead of blindly adding model parameters.

### Step by step
1. **Where it comes from**: images are recorded by arrival time, while exposure, transfer, and decoding add 100 ms.
2. **Wrong pairing**: the arm moves at 20 cm/s, so 100 ms is 2 cm; the image the model sees lags the true state by 2 cm.
3. **What it learns**: the model thinks "at this position, do this action", so when deployed its actions are always a beat late or offset.
4. **Symptoms**: grasp positions shift, it lags behind moving objects, and it may correct back and forth and oscillate.
5. **Fix**: use capture timestamps, measure and compensate fixed delays, synchronize device clocks, and re-pair the data.

### Diagram
Images recorded by arrival time → Paired with newer actions → The model learns a shifted mapping → Offsets or oscillation when deployed

### What the interviewer listens for
- Quantifying the position error from the misalignment.
- The symptoms at deployment.
- Alignment methods, with emphasis on data quality.

### Common mistakes
- Thinking a big enough model learns to compensate on its own.
- Not measuring the sensors' real latency.
- Handling time differently in training and deployment.

### Follow-up
**Q:** How do you measure a camera's real latency?

**A:** For example, film an LED or an on-screen time code driven by the same clock and compare the time shown in the image with the image's timestamp; or have the arm make a sudden move and compare when the encoders record it starting with when the motion first appears in the images.

### Going deeper
**Q:** What if the misalignment isn't fixed but varies?

**A:** Varying delay can't be fixed with a constant offset; get accurate capture times from hardware and software (hardware triggers, driver-provided timestamps), synchronize devices with a clock protocol such as PTP, monitor the delay distribution, and discard samples with excessive delay.

**Q:** Does inference latency at deployment cause a similar problem?

**A:** Yes. With 100 ms of inference, the world has moved on 100 ms by the time the action is sent. Simulate the same delay in training (pairing delayed observations with actions), have the model predict multi-step chunks, or correct with the latest state in the controller.

### Quiz
What happens with a 100 ms camera/action misalignment?
- [ ] Only the UI becomes slower
- [x] The model may learn misaligned observation–action pairs
- [ ] There is no effect
- [ ] Generalization automatically improves

---

## 13. What causes the sim-to-real gap?

### Key terms
- **Sim-to-real gap**: a policy that works well in simulation does worse on a real robot.
- **Domain randomization**: randomly varying physical and visual parameters in simulation so the policy copes with many conditions.
- **System identification**: measuring the real system's parameters to make simulation closer to reality.
- **Domain adaptation**: adjusting the model to do better in the target domain (reality), for example by fine-tuning on real data.

### One-line answer
The gap between simulation and reality is spread across physics (friction, mass, motor delay), sensing (lighting, depth errors, noise), and timing (control loops, communication delay); use domain randomization so the policy tolerates variation, system identification to make the simulation more accurate, and real-data fine-tuning to narrow the gap.

### Step by step
1. **Physics**: simulated friction is 0.5, the real table only 0.3, so objects slide away.
2. **Sensing**: simulated lighting is even while real scenes have glare and shadows; depth cameras fail on transparent objects.
3. **Timing**: in simulation actions take effect instantly, while real motors have 20 ms of delay plus communication jitter.
4. **Domain randomization**: randomize friction (0.2-0.8), mass, lighting, and delay in training so the policy doesn't depend on specific values.
5. **System identification**: measure real friction, mass, and motor response and correct the simulation parameters.
6. **Real fine-tuning**: collect a small amount of real data to fine-tune, and verify in the real environment.

### Diagram
Find physics, sensing and timing differences → Domain randomization and system identification → Fine-tune on real data → Verify in the real environment

### What the interviewer listens for
- The sources of the gap, grouped by category.
- The difference between domain randomization and domain adaptation.
- A verification process.

### Common mistakes
- Thinking only of visual differences and ignoring delay and physics.
- Randomization ranges so wide the policy becomes overly cautious.
- Not quantifying the gap in the real environment.

### Follow-up
**Q:** How do domain randomization and domain adaptation differ?

**A:** Domain randomization makes the simulation cover many variations during training, hoping reality is just one of them, and needs no real data; domain adaptation uses data from the target domain (reality) to adjust the model, such as fine-tuning on real data or aligning feature distributions. They are often used together.

### Going deeper
**Q:** How do you quantify the sim-to-real gap?

**A:** Run the same task set in simulation and reality (same objects and initial conditions) and compare success rate, completion time, and trajectory error; then swap in parameters one at a time (for example adding real delay) to find the main sources of the gap.

**Q:** How should randomization ranges be chosen?

**A:** Center them on measured real parameters and cover the variation that can actually occur; too narrow won't adapt to reality, too wide makes the policy overly cautious or hard to train. Widen ranges step by step and verify the effect in the real environment.

### Quiz
What causes the sim-to-real gap?
- [ ] Only text tokens
- [x] Physics, sensing, and timing differences
- [ ] Only model formats
- [ ] Only the UI

---

## 14. How should a VLA system be evaluated?

### Key terms
- **Action MSE**: mean squared error between predicted and demonstrated actions, an offline metric.
- **Rollout**: letting the policy actually execute a task once in the environment.
- **Intervention rate**: the share of runs where a person had to take over.
- **OOD generalization**: performance on objects, scenes, or instructions not seen in training.
- **P99 latency**: the slowest 1% of inference or response times.

### One-line answer
Low offline error doesn't mean the robot actually completes the task, so training loss or action MSE alone isn't enough; track task success rate, completion time, collision rate, intervention rate, P99 latency, and out-of-distribution generalization, and read offline metrics alongside real rollout performance.

### Step by step
1. **Offline metric**: action MSE on the validation set is low, meaning the model imitates the demonstrations closely.
2. **Why it isn't enough**: small errors compound during execution, and in multimodal cases an action with low average error can be invalid.
3. **Real rollouts**: run each task 50 times and record success rate and completion time.
4. **Safety metrics**: collisions, force-limit violations, and human interventions.
5. **System metrics**: end-to-end P99 latency and whether control cycles overrun.
6. **Generalization**: new objects, new placements, new phrasings of instructions, and how much success drops.

### Diagram
Offline action error → Real rollout success rate and completion time → Safety and latency metrics → Out-of-distribution tests

### What the interviewer listens for
- The limits of offline metrics.
- A multi-dimensional set of evaluation metrics.
- Generalization and safety tests.

### Common mistakes
- Judging the model by training loss alone.
- Reporting only success rate and ignoring collisions and interventions.
- Test scenes nearly identical to training.

### Follow-up
**Q:** Real rollouts are expensive. How do you design an efficient evaluation?

**A:** Fix a representative set of tasks and initial conditions and run each enough times to estimate success rate (with confidence intervals); screen candidates with simulation or offline metrics first and send only promising versions to real evaluation; and record videos of failures to analyze causes.

### Going deeper
**Q:** Is the difference between 80% and 85% success meaningful?

**A:** It depends on the number of trials. With 20 runs each, one or two successes is a 5-10% swing and may just be noise. Compute binomial confidence intervals or run a statistical test, and add trials if needed.

**Q:** Why look at P99 latency rather than the average?

**A:** Robot control has deadlines, and one occasional long delay can cause a collision or a dropped object; the average hides these spikes. Measure tail latency and confirm there is safe handling for overruns.

### Quiz
How should a VLA system be evaluated?
- [ ] Only loss
- [ ] Only TOPS
- [x] Success, safety, latency, and generalization together
- [ ] Only VRAM

---

## 15. How large are the FP16 weights of a 3B model?

### Key terms
- **Parameter**: a learnable number in the model.
- **FP16**: 16 bits, or 2 bytes, per value.
- **INT8 / INT4**: 1 byte or 0.5 byte per value.
- **Activations**: intermediate results during computation.
- **Workspace**: scratch space the inference engine needs while computing.
- **Metadata**: extra information such as quantization scale factors.

### One-line answer
A 3B model's FP16 weights are about 3 × 10⁹ × 2 bytes = 6 × 10⁹ bytes, about 6 GB (decimal); that is only the raw weights, and deployment also needs activations, KV cache, workspace, and the runtime, plus scale factors and other extra data after quantization.

### Step by step
1. **Compute**: 3 × 10⁹ parameters × 2 bytes = 6 × 10⁹ bytes.
2. **Units**: 6 GB in decimal; about 5.59 GiB counting in 2³⁰.
3. **INT8**: about 3 GB; INT4 about 1.5 GB (excluding scale factors).
4. **Extra memory**: activations from image encoding, the KV cache of the language part, the inference engine's workspace, and the CUDA or NPU runtime.
5. **Example**: on an 8 GB edge device, 6 GB of FP16 weights plus the extras likely won't fit, so quantization is needed.

### Diagram
Parameter count × bytes per parameter → Raw weight size → Add activations, cache and workspace → Estimate the memory actually needed

### What the interviewer listens for
- Computing weight size quickly.
- The difference between GB and GiB.
- That real memory needs go beyond the weights.

### Common mistakes
- Counting FP16 as 4 bytes.
- Judging whether a device fits from the weights alone.
- Forgetting the scale factors of quantized formats.

### Follow-up
**Q:** Why is the real size after INT4 quantization larger than 1.5 GB?

**A:** Each group of weights (say every 32 or 128) stores a scale factor (sometimes also a zero point), usually in FP16; and some layers (embeddings, the output layer, or a sensitive action head) may stay at higher precision. The real size depends on the format and which layers are quantized.

### Going deeper
**Q:** On edge devices, what does memory affect besides whether the model fits?

**A:** Speed: small-batch inference is memory-bandwidth bound and reads all the weights every inference, so larger weights are slower. With 100 GB/s of bandwidth and 6 GB of weights, just reading the weights takes about 60 ms; INT4 cuts that sharply.

**Q:** How do you confirm the real peak memory?

**A:** Run inference with real inputs on the target device, record peak memory with system or engine tools, and test the longest inputs and the most images; leave room for other programs (camera, control, the operating system).

### Quiz
How large are the FP16 weights of a 3B model?
- [ ] About 0.75 GB
- [ ] About 1.5 GB
- [ ] About 3 GB
- [x] About 6 GB

---

## 16. Why can’t NPU TOPS alone predict VLA FPS?

### Key terms
- **TOPS**: theoretical operations per second, often counted at INT8.
- **Operator support**: whether the NPU supports every operation in the model.
- **Fallback**: operations the NPU doesn't support run on the CPU or GPU instead.
- **Layout conversion**: different hardware needs different data layouts, and converting takes time.
- **Thermal throttling**: lowering clock speed when the temperature is too high.

### One-line answer
TOPS is theoretical compute, while real performance is also limited by operator support and fallback, memory bandwidth, layout conversion, synchronization, and thermal throttling, so TOPS can't be converted straight into FPS; measure end-to-end P95 and P99 latency on the target device.

### Step by step
1. **Theoretical estimate**: 5 trillion operations per inference on a 100 TOPS NPU gives 20 ms in theory.
2. **Utilization**: usable compute is often far below peak, say 30%, which makes it about 67 ms.
3. **Fallback**: an attention operation the NPU doesn't support falls back to the CPU, plus moving data back and forth.
4. **Memory bandwidth**: at small batch sizes, reading weights may take longer than computing.
5. **Others**: layout conversion, synchronization between devices, pre- and post-processing, and throttling after running for a while.
6. **Measure**: run continuously on the target device and record each stage's time plus P95 and P99.

### Diagram
Theoretical compute → Subtract operator fallback and data movement → Limited by memory bandwidth and throttling → Measure end-to-end latency

### What the interviewer listens for
- Several limiting factors.
- That small batches are memory-bandwidth bound.
- Emphasis on end-to-end measurement and tail latency.

### Common mistakes
- Dividing the operation count by TOPS and calling it latency.
- Testing only briefly and missing thermal throttling.
- Measuring only model inference, not pre- and post-processing.

### Follow-up
**Q:** How do you find which operations fall back to the CPU?

**A:** Use the inference framework's or vendor's profiling tools to see which execution unit each subgraph is assigned to and each operation's time; once you find fallbacks, rewrite them into supported forms, swap in equivalent operations, or adjust the model export settings.

### Going deeper
**Q:** Why run long-duration tests?

**A:** As the device heats up it may throttle, so performance drops from what it was at startup; memory fragmentation and background programs also matter. Robots work for long periods, so measure at a stable temperature and watch how latency changes over time.

**Q:** Can two chips with the same TOPS perform very differently?

**A:** Yes. Memory bandwidth, supported operators and precisions, compiler maturity, and data-movement architecture all differ. When choosing hardware, test with your own model rather than comparing TOPS on a spec sheet.

### Quiz
Why can’t NPU TOPS alone predict VLA FPS?
- [ ] TOPS equals FPS
- [x] Memory, fallbacks, and data movement also affect performance
- [ ] NPUs are always slower than GPUs
- [ ] Only batch size matters

---

## 17. Does zero-copy mean no data movement at all?

### Key terms
- **Zero-copy**: avoiding a specific redundant copy, for example letting the GPU read the camera buffer directly instead of copying it elsewhere first.
- **Format conversion**: for example NV12 to RGB, or changing the data layout.
- **Device boundary**: where data crosses between the CPU and a GPU or NPU.
- **Buffer lifetime**: a block of memory's path from allocation through use to release.
- **Profiler**: a tool that records each step's time and data movement.

### One-line answer
No. Zero-copy usually means only that a specific redundant copy was avoided, and format conversion, device boundaries, synchronization, and driver limits can still cause movement or waiting; verify the full buffer lifetime and copy path with a profiler.

### Step by step
1. **The claim**: camera images reach the inference engine zero-copy.
2. **The real path**: the camera outputs NV12, the model needs normalized RGB, and the conversion creates a new buffer.
3. **Layout conversion**: the NPU needs a particular layout, so there is another conversion.
4. **Synchronization**: the GPU must wait until the camera finishes writing the buffer, which can mean waiting.
5. **Driver limits**: some memory can't be accessed directly by another device, so the driver copies behind the scenes.
6. **Verify**: use a profiler to see the actual memory copies and wait times.

### Diagram
The camera writes a buffer → Format and layout conversion → Synchronize across devices → The inference engine reads it → Confirm the real movement with a profiler

### What the interviewer listens for
- The actual scope of zero-copy.
- Where movement can still happen.
- Verifying with tools rather than trusting claims.

### Common mistakes
- Seeing "zero-copy" and assuming movement costs nothing.
- Ignoring new buffers created by format conversion.
- Not checking synchronization waits.

### Follow-up
**Q:** How can format conversion costs be reduced?

**A:** Do conversions on hardware acceleration units where possible (such as an image signal processor), fold the conversion into the model's first layer, choose an input format the model can use directly, or have the camera output the needed format. After changes, revalidate the image content and accuracy.

### Going deeper
**Q:** Why are synchronization waits also a hidden cost?

**A:** They may not show up in copy statistics, but they stall the pipeline: the inference engine waits for the camera, the controller waits for inference results. Only by looking at idle time on the timeline can you tell whether the bottleneck is compute, movement, or waiting.

**Q:** What correctness risk comes with sharing buffers?

**A:** If the producer overwrites a buffer while the consumer is still reading it, you get a half-new, half-old image. Use double or ring buffers and manage ownership and release timing explicitly.

### Quiz
Does zero-copy mean no data movement at all?
- [ ] Yes, no data moves
- [x] No; conversion, synchronization, and movement may remain
- [ ] It only applies to the cloud
- [ ] It only works for text

---

## 18. How can a 120 ms VLA inference coexist with a 100 Hz controller?

### Key terms
- **Asynchronous layering**: the VLA and controller run on different threads or devices, each at its own rate.
- **Action chunk**: a stretch of trajectory the VLA predicts at once.
- **Validity deadline**: the latest time each chunk may be used.
- **Watchdog**: monitors whether commands update on time and triggers a safe action on timeout.
- **Controlled stop**: slowing to a stop in a planned way instead of cutting power abruptly.

### One-line answer
Use asynchronous layering: the VLA predicts action chunks at a low rate, and the real-time controller takes still-valid trajectory points from a buffer every 10 ms and applies local feedback, with deadline checks, a watchdog, and controlled stops so the VLA never blocks the control thread; a 100 Hz controller does not mean the VLA's sensor-to-new-action latency is 10 ms.

### Step by step
1. **The problem**: if the controller waited 120 ms for the VLA every 10 ms, the control loop would stall.
2. **Run separately**: the VLA infers asynchronously on the GPU, each time producing, say, 0.5 s of trajectory stamped with a timestamp and validity deadline.
3. **Buffer**: every 10 ms the controller takes the target for the current moment from the buffer, interpolates, and applies joint feedback.
4. **Handover**: when a new chunk arrives, switch smoothly from the current state.
5. **Watchdog**: if no new valid chunk arrives by the deadline, the controller slows and stops in a controlled way.
6. **Latency**: from image capture to the new action starting is about 120 ms plus preprocessing and transfer, not 10 ms.

### Diagram
The VLA predicts chunks asynchronously → Deadline checks and buffering → The controller executes a point every 10 ms → The watchdog stops safely on timeout

### What the interviewer listens for
- The asynchronous layered design.
- Buffering, deadlines, the watchdog, and controlled stops.
- The difference between control rate and sensor-to-action latency.

### Common mistakes
- Calling the VLA synchronously inside the control thread.
- Continuing to execute expired chunks.
- Thinking 100 Hz control means a 10 ms system reaction time.

### Follow-up
**Q:** What if a new chunk's starting point doesn't match the robot's current state?

**A:** The new chunk was predicted from an observation 120 ms old, and the robot has moved since. Drop the outdated beginning of the chunk, start from the point matching the current time, and blend smoothly at the handover; or account for the expected latency at inference time.

### Going deeper
**Q:** Where should the watchdog live?

**A:** In an independent, reliable real-time environment (a high-priority thread on a real-time OS, or an MCU) that doesn't depend on GPU or inference timing; it checks command timestamps and data age, not just whether a process is alive.

**Q:** How do you shorten sensor-to-new-action latency?

**A:** Cut inference time (quantization, a smaller model, an optimized engine), cut preprocessing and data movement, overlap inference with the previous chunk's execution, and leave time before each chunk starts. Measure end-to-end P99, not just the average.

### Quiz
How can a 120 ms VLA inference coexist with a 100 Hz controller?
- [ ] Reduce the controller to 8 Hz
- [ ] Block the 100 Hz callback on VLA inference
- [x] Separate VLA and real-time control with buffered trajectories and a watchdog
- [ ] Remove safety checks

---

## 19. Quantization drops grasp success from 95% to 82%. What next?

### Key terms
- **Quantization**: representing weights or activations at lower precision (such as INT8 or INT4).
- **Mixed precision**: sensitive layers keep high precision and the rest are quantized.
- **Calibration**: using representative data to set quantization ranges.
- **Sensitivity analysis**: quantizing layer by layer to find which affect results most.
- **Pareto trade-off**: choosing options not beaten on every axis by another, across latency, memory, success, and safety.

### One-line answer
The gains from quantization must be weighed together with task quality and safety, and faster inference alone is no reason to ship; the reasonable path is to trace sensitive layers, try mixed precision (for example keeping the action head in FP16), recalibrate with representative data, then measure success rate and safety metrics in real rollouts, trading off latency, memory, success, and safety.

### Step by step
1. **Confirm the problem**: with enough trials, is 82% still clearly below 95%, and what kind of failures are they (off-target grasps, empty grasps, collisions)?
2. **Sensitivity analysis**: quantize one part at a time (only the backbone, only the action head) to find what causes the drop.
3. **Mixed precision**: keep the action head and sensitive layers in FP16 and leave the rest quantized.
4. **Recalibrate**: calibrate with real data covering the range of scenes and motions, not a few images.
5. **Verify**: real rollout success rate, collision rate, and P99 latency.
6. **Decide**: list each option's latency, memory, success rate, and safety, and choose the one that meets requirements.

### Diagram
Success rate drops → Find sensitive layers → Mixed precision and recalibration → Verify with real rollouts → Compare latency, success and safety

### What the interviewer listens for
- Refusing "faster is good enough".
- A systematic way to locate the cause.
- Deciding with real rollouts and several metrics.

### Common mistakes
- Shipping because speed hit the target.
- Abandoning quantization without finding the cause.
- Looking only at offline action error.

### Follow-up
**Q:** Why does the choice of calibration data affect success after quantization?

**A:** Calibration data sets each layer's activation range; with only a few simple images, the larger values seen in real manipulation get clipped and action predictions drift. Calibration data should cover real lighting, objects, and motion ranges.

### Going deeper
**Q:** What if mixed precision pushes latency back over budget?

**A:** List the options: a smaller model, lower image resolution or fewer tokens, fewer denoising or integration steps, longer chunks, or faster hardware; remeasure success and safety for each, and choose the best combination within budget.

**Q:** Which safety metrics should be compared before and after quantization?

**A:** Collisions, force or speed limit violations, intervention rate, and the frequency of abnormal motion (jitter, sudden large moves); even with similar success rates, worse safety metrics mean it can't ship.

### Quiz
Quantization drops grasp success from 95% to 82%. What next?
- [ ] Deploy immediately
- [ ] Consider only FPS
- [x] Investigate sensitive layers and mixed precision; reassess success and safety
- [ ] Increase joint speed

---

## 20. How does OpenVLA turn vision and language into actions?

### Key terms
- **OpenVLA**: an open-source VLA built on a pretrained VLM that represents actions as discrete tokens.
- **256 bins**: each normalized action dimension split into 256 equal bins.
- **Autoregressive prediction**: generating one action token at a time.
- **Behavior cloning**: supervised training on robot demonstrations.
- **LoRA**: a fine-tuning method that trains only a few extra parameters.

### One-line answer
The original OpenVLA takes images and language instructions through a pretrained VLM, quantizes normalized continuous actions into 256 bins per dimension, autoregressively predicts discrete action tokens, then decodes and denormalizes them for the controller; it is trained by behavior cloning on robot demonstrations, and new tasks can use LoRA or full fine-tuning, with action semantics and normalization statistics aligned.

### Step by step
1. **Input**: one camera image and an instruction, such as "put the eggplant in the pot".
2. **Encode**: a vision encoder processes the image and the language model the instruction.
3. **Generate**: the model outputs 7 action tokens in order (3 for translation, 3 for rotation, 1 for the gripper).
4. **Decode**: each token maps to a bin center value, denormalized into real displacement and angle.
5. **Execute**: the controller tracks this action, then a new image is taken and the process repeats.
6. **Fine-tune**: collect demonstrations on a new robot, fine-tune with LoRA, and compute normalization statistics from the new data.

### Diagram
Image and language instruction → Pretrained VLM encodes them → Generate action tokens autoregressively → Decode and denormalize → Pass to the controller

### What the interviewer listens for
- The action tokenization flow.
- How it is trained and the fine-tuning options.
- Comparing quantization error, autoregressive latency, and real success rate.

### Common mistakes
- Treating a derivative version's design (such as OpenVLA-OFT) as the original.
- Reusing old normalization statistics when fine-tuning.
- Ignoring the latency of generating 7 tokens per step.

### Follow-up
**Q:** Where does the original OpenVLA's action latency mainly come from?

**A:** The forward passes of the large language-model backbone, plus autoregressively generating 7 tokens per action; each step outputs a single moment's action, so the control rate is limited by inference speed. Derivative versions improve this with parallel decoding and action chunking.

### Going deeper
**Q:** What do you need to fine-tune OpenVLA to a new robot with LoRA?

**A:** Demonstration data from the new robot (images, instructions, actions, time-aligned), confirmation that the action frame and units are as expected, and normalization statistics computed from the new data; after fine-tuning, evaluate success rate in the real environment and compare with full fine-tuning.

**Q:** What concepts is OpenVLA good for learning?

**A:** Action tokenization, VLA architectures built on a VLM backbone, behavior cloning, and parameter-efficient fine-tuning; it is also a good baseline for comparing precision and latency with continuous action generation methods such as π0.

### Quiz
How does OpenVLA turn vision and language into actions?
- [x] Represent quantized actions with discrete action tokens
- [ ] Drive motors directly with text
- [ ] Only generate plans without action outputs
- [ ] Every version uses a diffusion head

### Further reading
- [Project overview](https://openvla.github.io/)
- [GitHub / fine-tuning](https://github.com/openvla/openvla)

---

## 21. How does π0 (Pi-zero) generate continuous action chunks?

### Key terms
- **π0**: a VLA from Physical Intelligence that combines a pretrained VLM with a dedicated action expert.
- **Action expert**: a module dedicated to generating continuous actions.
- **Flow matching**: learns a velocity field that turns noise into real actions.
- **π0-FAST**: another version that uses a different discrete action representation; don't confuse the two.
- **openpi**: the official code for models, inference, and fine-tuning.

### One-line answer
π0 combines a pretrained VLM with a dedicated action expert and, conditioned on images, language, and robot state, learns a velocity field over actions with flow matching; at inference it integrates numerically from noisy actions to produce a continuous chunk, executes part of it, and replans from new observations, unlike the original OpenVLA's discrete tokens, and it should not be confused with π0-FAST.

### Step by step
1. **Input**: images from several cameras, a language instruction, and robot state.
2. **Backbone**: a pretrained VLM processes the images and language.
3. **Action expert**: combines the backbone's representation with robot state and predicts the velocity field.
4. **Integrate**: starting from noisy actions, for example 10 integration steps produce a continuous chunk of, say, 50 steps.
5. **Execute and replan**: execute the first part and regenerate from new observations.
6. **Versus OpenVLA**: OpenVLA generates discrete tokens for one step at a time; π0 generates a continuous chunk at once.

### Diagram
Images, language and robot state → VLM backbone and action expert → Integrate from noise into an action chunk → Execute part of it and replan

### What the interviewer listens for
- The roles of the action expert and flow matching.
- A comparison of π0's and OpenVLA's action representations.
- Clarity about integration steps, prediction horizon, and execution horizon.

### Common mistakes
- Confusing π0 with π0-FAST.
- Thinking π0 gets actions in a single forward pass.
- Not saying how many steps are actually executed each time.

### Follow-up
**Q:** Why talk about the prediction horizon and the execution horizon separately?

**A:** The model might predict 50 steps but the system may execute only the first 25 before replanning; the prediction horizon affects motion coherence, and the execution horizon decides how fast it reacts to new observations. Both affect success rate and latency.

### Going deeper
**Q:** What should you watch for when fine-tuning π0 on your own robot with openpi?

**A:** Prepare data in the official format (time-aligned and normalized images, state, and actions), confirm action dimensions and coordinate frames, and choose a suitable chunk length; after fine-tuning, measure success rate and latency in the real environment and check the integration-step setting used at inference.

**Q:** What are the pros and cons of continuous action generation versus discrete tokens?

**A:** Pros: no quantization error, a whole chunk at once, and a good fit for high-rate, fine manipulation; cons: it needs multi-step integration and differs from how language models generate tokens, making integration and training more complex. Choose by the task's precision and latency needs.

### Quiz
How does π0 (Pi-zero) generate continuous action chunks?
- [ ] Encode every action as fixed text
- [x] Generate continuous action sequences through flow matching
- [ ] Only solve inverse kinematics without a learned policy
- [ ] Flow matching guarantees one forward pass

### Further reading
- [Official introduction](https://www.physicalintelligence.company/blog/pi0)
- [π0 paper](https://arxiv.org/abs/2410.24164)
- [openpi / implementation](https://github.com/Physical-Intelligence/openpi)

---

## 22. What matters in NVIDIA Isaac GR00T N1.7 architecture and deployment?

### Key terms
- **GR00T N1.7**: NVIDIA's robot foundation model.
- **VLM backbone**: Cosmos-Reason2-2B (Qwen3-VL architecture), which understands images and instructions.
- **Diffusion Transformer action head**: generates continuous actions by diffusion.
- **GR00T LeRobot format**: the data format the project requires.
- **ONNX / TensorRT**: a model export format and NVIDIA's inference optimization engine.

### One-line answer
GR00T N1.7 combines a Cosmos-Reason2-2B VLM backbone with a Diffusion Transformer action head that generates continuous actions; first align images, state, and actions into the GR00T LeRobot format, then run inference, fine-tuning, and evaluation, and for deployment export ONNX, build a TensorRT engine, compare PyTorch and TensorRT outputs, and measure end-to-end performance, still verifying real task success at the end.

### Step by step
1. **Data**: align camera images, robot state, and actions by time, convert them to the GR00T LeRobot format, and fill in the robot configuration.
2. **Inference**: the backbone processes images and instructions, and the action head generates a chunk by denoising.
3. **Fine-tune**: fine-tune on your own demonstrations and evaluate success rate.
4. **Export**: export the model to ONNX.
5. **Build the engine**: build a TensorRT engine for the target GPU.
6. **Verify**: compare PyTorch and TensorRT outputs, measure each stage's latency, then test real tasks.

### Diagram
Align data into the GR00T LeRobot format → Inference and fine-tuning → Export ONNX and build a TensorRT engine → Compare outputs and measure end-to-end performance

### What the interviewer listens for
- Explaining along "data → backbone → action head → controller".
- The deployment flow and output comparison.
- That passing the comparison isn't the same as task success.

### Common mistakes
- Using an engine built on one GPU on a different kind of GPU.
- Shipping as soon as the output comparison passes.
- Not measuring denoising steps and per-stage latency.

### Follow-up
**Q:** How should the PyTorch versus TensorRT output comparison be done?

**A:** Run both versions on the same inputs (images, state, and the same random noise) and compare the maximum and mean error of the action outputs; set the tolerance by action units and task precision. If the gap is too large, check precision settings and unsupported operations.

### Going deeper
**Q:** Why test task success after the output comparison passes?

**A:** Small numeric differences can accumulate in closed-loop execution, and the comparison inputs may not cover every situation. Only real or simulated task tests confirm that success rate and safety haven't regressed.

**Q:** Which latencies should be measured separately in deployment?

**A:** Image preprocessing, backbone inference, each denoising step and the action head's total, and post-processing plus delivery to the controller; then end-to-end P99. That shows whether cutting denoising steps or quantizing the backbone helps more.

### Quiz
What matters in NVIDIA Isaac GR00T N1.7 architecture and deployment?
- [ ] Only compare GPU TOPS
- [ ] Rename the weights to deploy with TensorRT
- [x] Understand the backbone/action head, robot data, and export validation
- [ ] Skip robot state/action alignment

### Further reading
- [Official GitHub / data format](https://github.com/NVIDIA/Isaac-GR00T)
- [TensorRT deployment guide](https://github.com/NVIDIA/Isaac-GR00T/blob/main/scripts/deployment/README.md)

---

## 23. How do Gemini Robotics and Robotics-ER divide responsibilities?

### Key terms
- **Gemini Robotics**: a VLA that connects images and language to robot actions.
- **Gemini Robotics-ER**: a model focused on spatial understanding, embodied reasoning, and task planning.
- **Embodied reasoning**: understanding where objects are in space, how they relate, and how they can be manipulated.
- **Subtask**: a small step a larger task is broken into, such as "pick up the cup" or "put it on the shelf".

### One-line answer
Gemini Robotics is a VLA that connects images and language to robot actions, while Robotics-ER focuses on spatial understanding, embodied reasoning, and task planning; in the official 1.5 system design, ER acts as the high-level planner and hands subtasks to the Robotics VLA to execute, but high-level planning doesn't replace the low-level controller, and action policies, controllers, and safety checks are still needed.

### Step by step
1. **Task**: "sort the trash on the table into the matching recycling bins".
2. **ER plans**: identifies the objects and bins, looks up local sorting rules if needed, and breaks it into subtasks: pick up the plastic bottle → put it in the plastics bin.
3. **Hand to the VLA**: the Robotics VLA receives the subtask instruction and images and generates actions.
4. **Controller**: tracks the actions and applies safety limits.
5. **Feedback**: observations after execution return to ER, which judges whether the subtask is done and whether to adjust the plan.

### Diagram
ER understands the scene and splits it into subtasks → The Robotics VLA generates actions → The controller executes safely → Observations return to ER to judge completion

### What the interviewer listens for
- A clear separation of the two roles.
- How subtasks, observation feedback, and completion judgments pass between modules.
- That high-level reasoning isn't the same as finished low-level control.

### Common mistakes
- Thinking ER controls the robot directly.
- Ignoring the interface design between modules.
- Not explaining completion checks and failure handling.

### Follow-up
**Q:** When a subtask fails, how does the system respond?

**A:** Observations after execution go back to the planner, which judges whether the subtask is done; on failure it can retry, change approach (such as a different grasp angle), replan, or ask for human help. Set a retry limit to avoid infinite loops.

### Going deeper
**Q:** How should the interface between high-level planning and the action module be designed?

**A:** Subtask instructions should be specific and executable, naming concrete objects and target positions rather than vague goals; returned status should include success, failure, and the reason; and each subtask needs a time limit and completion condition.

**Q:** Why split into two layers instead of one model doing everything?

**A:** High-level reasoning needs a larger model and more time, while action generation needs low latency; layering lets each be optimized and replaced separately and makes problems easier to locate. The cost is the complexity of interface design and error propagation.

### Quiz
How do Gemini Robotics and Robotics-ER divide responsibilities?
- [ ] Both are only motor drivers
- [ ] ER must output torque every control cycle
- [ ] Robotics only understands text and cannot predict actions
- [x] ER handles high-level reasoning/planning; Robotics VLA executes actions

### Further reading
- [Official introduction](https://deepmind.google/blog/gemini-robotics-brings-ai-into-the-physical-world/)
- [1.5 system design](https://deepmind.google/blog/gemini-robotics-15-brings-ai-agents-into-the-physical-world/)

---

## 25. How do you stay safe when occasional GPU scheduling delays miss a control deadline?

### Key terms
- **Watchdog**: an independent mechanism monitoring whether commands update on time.
- **Data age**: how long ago a piece of data was captured.
- **Frame ID**: a number on each image and inference result, used to detect out-of-order and stale data.
- **Fallback controller**: a simple safe controller that takes over when the main policy fails.
- **Hazard analysis**: assessing possible hazards and the acceptable reaction time.

### One-line answer
Safety control must not depend on the GPU finishing on time: an independent real-time CPU task or MCU runs a watchdog that checks command updates, sensing data age, and validity deadlines and rejects late or out-of-order results, leaving time before the deadline for the fallback controller to run and actuate, so it can slow down, brake in a controlled way, or hold a safe pose based on feedback, and resume only after consecutive valid results pass state checks.

### Step by step
1. **Where the watchdog runs**: on a real-time CPU thread or an MCU, not sharing timing with GPU inference.
2. **What it checks**: the latest command's timestamp, sensing data age, and the chunk's validity deadline, not just a process heartbeat.
3. **Reject stale results**: every result carries a frame ID and deadline, and late or out-of-order ones are dropped.
4. **Leave time**: for example, with a 50 ms control deadline and a fallback controller needing 20 ms to react and actuate, the watchdog must decide to switch by 30 ms.
5. **Safe action**: based on encoder and IMU feedback, slow down, brake in a controlled way, or hold a safe pose; reusing the last command must be limited in time and state.
6. **Recover**: switch back to the main policy only after several consecutive valid results pass state checks.

### Diagram
The watchdog checks commands and data age → Detects a timeout or out-of-order result → Switches to the fallback controller → Slows down or stops in a controlled way → Resumes only after consecutive valid results

### What the interviewer listens for
- A safety mechanism independent of the GPU.
- Checking data age and deadlines, not just a heartbeat.
- Time reserved for switching, and conditions for recovery.

### Common mistakes
- Checking only whether the process is alive.
- Reusing the last command indefinitely on timeout.
- Switching back the moment one result arrives.

### Follow-up
**Q:** Why isn't a process heartbeat enough?

**A:** The process can be alive while outputting stale data (the camera froze, inference got an old image); a healthy heartbeat doesn't mean the command is new or based on fresh observations. Check the timestamps and age of commands and sensing data.

### Going deeper
**Q:** How do you verify this safety mechanism actually works?

**A:** Fault injection: deliberately cause GPU stalls, camera dropouts, and communication faults, and measure the worst-case time from fault to detection, switching, and completing the safe action, confirming it stays within what the hazard analysis allows; the fallback controller itself must be verified too.

**Q:** Is the safe action always an immediate stop?

**A:** Not necessarily; it depends on the mechanism and the hazard. Stopping suddenly while holding something heavy may drop it, and near a person it may be better to retreat to a safe position; the hazard analysis decides how to stop, accounting for inertia and braking distance.

### Quiz
How do you stay safe when occasional GPU scheduling delays miss a control deadline?
- [ ] Wait indefinitely for the GPU
- [x] Use an independent watchdog to switch early to bounded safe control
- [ ] Reuse the last velocity command indefinitely
- [ ] GPU stream priority guarantees safety

### Further reading
- [ROS 2 real-time design](https://design.ros2.org/articles/realtime_background.html)

---

## 27. Inference time falls 40%, but end-to-end time falls only 8%. Where is the bottleneck?

### Key terms
- **Amdahl's law**: overall speedup is limited by the share of time spent in the part that was sped up.
- **Throughput**: how many items are processed per second; a 40% throughput gain differs from a 40% time cut.
- **Critical path**: the longest serial path, which decides total time.
- **CPU fallback**: some operations run on the CPU instead.

### One-line answer
First clarify whether "40% faster" means time fell or throughput rose; if inference time fell 40% and end-to-end time fell 8%, then assuming serial stages and unchanged other costs, inference was only 20% of end-to-end time, and the rest goes to pre- and post-processing, queuing, data movement, synchronization, CPU fallback, or waiting for a fixed control cycle, so locate the critical path on a timeline of the same frames.

### Step by step
1. **Setup**: inference was a share f of the total, and inference time fell 40%.
2. **Formula**: end-to-end reduction = f × 0.40 = 0.08, so f = 20%.
3. **If throughput rose 40% instead**: per-run time becomes 1/1.4, about a 28.6% cut; under the same assumptions f = 0.08 ÷ 0.286 ≈ 28%.
4. **Example**: end-to-end 100 ms, inference drops from 20 ms to 12 ms, the other 80 ms unchanged, for 92 ms total.
5. **Find the bottleneck**: on a timeline of the same frames, check pre- and post-processing, queuing, CPU-GPU transfers, layout conversion, synchronization, and CPU fallback.
6. **Fixed cycles**: if results wait for the next control cycle before use, faster inference doesn't make actions happen sooner.

### Diagram
Clarify what the speedup means → Estimate inference's original share with the formula → Find the other costs on a timeline → Locate the critical path

### What the interviewer listens for
- Clarifying the metric's definition first.
- Calculating with Amdahl's law.
- The formula's assumptions and the need to look at the critical path.

### Common mistakes
- Confusing a time reduction with a throughput increase.
- Applying the simple share formula when the pipeline overlaps.
- Looking only at averages, not chasing the slowest frames.

### Follow-up
**Q:** If the pipeline overlaps, does the formula still apply?

**A:** Not directly. With overlap, total time is set by the critical path, and if inference isn't on it, speeding inference up does almost nothing; under changing load the critical path can also move. Draw each frame's timeline to find what really limits total time.

### Going deeper
**Q:** Which times should be compared separately?

**A:** Kernel compute time, inference wall-clock time (including launch and synchronization), throughput, and end-to-end P99; and trace the slowest frames to see which stage caused them, so averages don't mislead you.

**Q:** Why does waiting for the next control cycle eat the speedup?

**A:** If the controller reads new results only every 20 ms, speeding inference from 15 ms to 9 ms still leaves the result waiting for the same cycle boundary, so the actual action time doesn't change. Consider aligning to the cycle or letting the controller use new results as soon as they arrive.

### Quiz
Inference time falls 40%, but end-to-end time falls only 8%. Where is the bottleneck?
- [ ] Every stage must improve proportionally
- [x] Inference originally took about 20% under serial, unchanged-cost assumptions
- [ ] Small end-to-end gains prove accuracy loss
- [ ] Only increase batch size

### Further reading
- [Execution provider subgraph assignment](https://onnxruntime.ai/docs/execution-providers/index.html)

---

## 29. Is Reliable QoS always better than Best Effort for real-time control?

### Key terms
- **QoS (quality of service)**: ROS 2 settings that govern message delivery behavior.
- **Reliable**: ensures delivery, retransmitting if needed.
- **Best Effort**: no retransmission; lost messages stay lost.
- **Deadline QoS**: monitors whether messages arrive within the expected interval.
- **Lifespan**: how long a message stays valid; expired messages aren't delivered.
- **Liveliness**: reflects whether the publisher is still alive.

### One-line answer
Not necessarily. Reliable delivery and on-time completion are different requirements: Reliable's retransmission, buffering, or backpressure can add latency, while Best Effort guarantees neither delivery nor deadlines; choose by message meaning, validity period, and the consequences of loss, add data-age checks, a watchdog, and a safe fallback separately, and confirm that publisher and subscriber QoS settings are compatible.

### Step by step
1. **High-rate images**: with 30 FPS images, losing one matters little but stale images make decisions lag; consider Best Effort with a small queue to favor freshness, and handle consecutive losses.
2. **Reliable's problem**: on an unstable network, retransmissions put old images ahead of new ones and latency grows.
3. **Discrete commands**: a command like "switch to manual mode" must never be lost; use reliable transport plus application-level acknowledgments, sequence numbers, and timeouts.
4. **Deadline QoS**: it can detect overdue message intervals but doesn't guarantee the callback or the whole control path finishes on time.
5. **Safety mechanisms**: both settings need data-age checks, a watchdog, and a safe fallback; Reliable delivery doesn't mean the actuator executed the command.
6. **Compatibility**: a Best Effort publisher and a subscriber requiring Reliable won't connect, so check the settings.

### Diagram
Judge the message's meaning and validity period → Assess the consequences of loss → Choose the reliability setting → Add data-age checks and a watchdog

### What the interviewer listens for
- The difference between reliable delivery and on-time completion.
- Choosing by message type.
- QoS's limits and application-level safety mechanisms.

### Common mistakes
- Thinking Reliable is always safer.
- Thinking Deadline QoS guarantees on-time control.
- Ignoring QoS compatibility, so nodes can't communicate.

### Follow-up
**Q:** What do Deadline, Lifespan, and Liveliness each do?

**A:** Deadline monitors whether messages arrive within the expected interval and notifies on overrun; Lifespan limits how long a message stays valid, so expired messages aren't handed to subscribers; Liveliness reflects whether the publisher is still alive. None of them guarantees the callback or end-to-end execution finishes on time.

### Going deeper
**Q:** When sending images with Best Effort, how do you handle consecutive losses?

**A:** Monitor data age and loss rate, and when they pass a threshold put the policy into a degraded mode (slow down, pause, or ask for a person); if needed, improve the network, lower the resolution, or switch to shared-memory transport.

**Q:** Why doesn't Reliable delivery mean the command was executed?

**A:** The transport only confirms the subscriber received the message; processing, scheduling, the controller, and the actuator can still be delayed or fail. Important commands need application-level acknowledgment (for example the controller reporting the mode switched) and timeout handling.

### Quiz
Is Reliable QoS always better than Best Effort for real-time control?
- [ ] Reliable guarantees end-to-end control deadlines
- [ ] Best Effort guarantees low latency and safety
- [ ] Use the same QoS for every message
- [x] Choose by freshness, loss consequences, and deadlines, with application safety mechanisms

### Further reading
- [Deadline / liveliness / lifespan](https://design.ros2.org/articles/qos_deadline_liveliness_lifespan.html)

---

## 33. How does π1 turn a long instruction into the next action?

### Key terms
- Task reasoning chooses a subgoal, such as putting the second battery in the box.
- Motion reasoning describes how to move, such as lifting above the rim while keeping the gripper closed.

### One-line answer
π1 uses the instruction, observation and progress so far to choose a subgoal, describes the motion in words, then generates continuous actions with its generation expert.

### Step by step
1. Suppose the instruction is to pack two batteries and close the box. One is inside, so pick up the second.
2. Lift it above the rim before moving sideways. Release it inside the box.
3. If it slips onto the table, the next observation should prompt another grasp. Sending a release command does not confirm placement.

### Diagram
Instruction and scene → Check progress → Choose subgoal → Describe motion → Generate actions → Observe again

### What the interviewer listens for
Distinguish a wrong subgoal from a poor path or a tracking failure.

### Common mistakes
Treating a phrase like "lift higher" as an executable joint command.

### Follow-up
**Q:** How would you localize a failure?

**A:** Align images, subgoals, motion descriptions and measured trajectories. Early closure suggests a progress error. A rim collision despite a planned lift calls for checking the trajectory and tracking error.

### Going deeper
**Q:** How do the three model components divide the work?

**A:** The vision-language backbone interprets inputs, the generation expert uses flow matching for actions or video frames, and the value expert estimates state and action values.

**Q:** What evidence supports reasoning?

**A:** Removing reasoning reduced overall progress and throughput. Separate ablations would help isolate each level's contribution.

### Quiz
Which example illustrates motion reasoning?
- [ ] Count the batteries inside
- [x] Keep the grip closed and lift above the rim before moving sideways
- [ ] Decide to pack before closing
- [ ] Count completions per hour

### Further reading
- [Physical Intelligence | π1 architecture and reasoning](https://www.pi.website/blog/pi1)

---

## 34. How does π1 learn from video and favor effective actions?

### Key terms
- Action-native pretraining includes robot actions alongside images, video and language from the start.
- Advantage measures how much expected return an action adds relative to a baseline in the same state.

### One-line answer
π1 learns physical interactions through joint action and video generation, then uses advantage labels derived from value predictions to favor more effective actions.

### Step by step
1. A video shows how a handle moves with a drawer but rarely provides robot joint commands.
2. Train one generation expert to predict frames and actions. Robot data connects observations to controls.
3. From the same starting point, a pull may work or slip. Label action quality during training and request the preferred quality at inference.

### What the interviewer listens for
Explain which motion cues video provides and how advantage conditioning changes which behavior the model imitates.

### Common mistakes
Equating pixel displacement with gripper displacement or treating positive advantage as guaranteed success.

### Follow-up
**Q:** How do you calculate advantage?

**A:** A common definition is A(s,a) = Q(s,a) - V(s). Values of 0.7 and 0.5 give +0.2. This illustrates the concept. Actual labels depend on estimation and grouping.

### Going deeper
**Q:** Why compare against a baseline in the same state?

**A:** Finishing an almost open drawer is easy. Raw return alone may undervalue a good recovery after a slip.

**Q:** How would you test advantage conditioning?

**A:** Hold data, architecture and evaluation scenes fixed and compare runs with and without conditioning. The authors found better progress and throughput on short dexterous tasks. Gains on every long task remain unproven.

### Quiz
What distinguishes effective pulls from slips in mixed training data?
- [ ] Video resolution
- [ ] Instruction length
- [x] Advantage labels derived from value predictions
- [ ] Camera count

### Further reading
- [Physical Intelligence | π1 pretraining and reinforcement learning](https://www.pi.website/blog/pi1)

---

## 35. What does a physical task horizon of nearly seven minutes mean for π1?

### Key terms
- Task duration is the time an expert takes to teleoperate the same robot through the task.
- Task progress measures how much was completed and allows partial credit.

### One-line answer
Fit task progress against expert teleoperation time and read the duration at 50% predicted progress to obtain the physical task horizon.

### Step by step
1. Test diverse instructions in unseen scenes and time an expert on each task.
2. Score each model attempt and estimate how progress varies with task duration.
3. Find where the fitted curve crosses 50% progress. The authors report about 39 seconds for π0.7 and just under seven minutes for π1 on this evaluation.

### Diagram
Time expert → Score robot attempts → Fit progress curve → Read duration at 50% progress

### What the interviewer listens for
Identify whose time is on the horizontal axis and what the vertical axis measures before comparing models.

### Common mistakes
Reading seven minutes as a runtime limit or assuming half the tasks were fully solved.

### Follow-up
**Q:** How can 50% average progress differ from success rate?

**A:** Suppose each task has four equally weighted steps and the robot always stops after two. Average progress is 50% and full success is 0%.

### Going deeper
**Q:** How would you choose between models with equal horizons?

**A:** Compare completions per hour, human interventions and failure costs on matched tasks. Retries can slow delivery despite similar progress.

**Q:** Why avoid comparing minutes across unrelated benchmarks?

**A:** Precision insertion and repeated transfers may both take three minutes but challenge different skills. Match task mix, hardware, expert timing and scoring.

### Quiz
How was the nearly seven-minute figure obtained?
- [x] Read expert duration at 50% fitted progress
- [ ] Average robot time on successful attempts
- [ ] Find the longest uninterrupted run
- [ ] Take the median duration across tasks

### Further reading
- [Physical Intelligence | π1 long-horizon evaluation](https://www.pi.website/blog/pi1)
