# AI Knowledge Review

Four bilingual (Traditional Chinese / English) AI interview review sites in one place. The landing page lets you pick a topic; all four share the same page design and study, quiz, and review flow.

**[Open the website](https://greamown.github.io/ai-knowledge-review/)**

| Topic | Path | Content |
| --- | --- | --- |
| Agent Knowledge Lab | [`agent/`](agent/) | 32 notes and 20 quiz questions across 12 topics on AI agents: architecture, tool calling, context engineering, memory & RAG, multi-agent, security, evaluation, system design. |
| GenAI Knowledge | [`genai/`](genai/) | 112 scenario-based notes and 54 quiz questions across model architecture, fine-tuning, RAG & agents, inference & deployment. |
| VLA Knowledge Lab | [`vla/`](vla/) | 36 notes and 36 quiz questions on Vision-Language-Action for robotics and Physical AI, across 5 chapters. |
| 2027 AI Systems Engineer | [`systems/`](systems/) | 12 monthly notes covering 52 weeks, 4 inference exercises and 16 quizzes. |

No build step, package install, or backend. Everything is static and served from GitHub Pages.

## Project structure

```text
.
├── index.html                # Landing page: choose a topic, with this browser's progress per topic
├── shared/
│   ├── study.js / study.css  # The study, quiz, and review page shared by all four topics
│   ├── progress-records.js   # Per-item progress records with timestamps and the merge used by sync
│   ├── notes.js              # Reads content/ and interview/ Markdown into the topic pages, then starts study.js
│   ├── cloud-sync.js         # Google sign-in + Firestore sync, used by all four topics
│   └── firebase-config.js    # Public Firebase Web App configuration
├── content/                  # The notes: <topic>.zh.md (source) and <topic>.en.md for agent, genai, vla, systems
├── interview/                # AMD / Qualcomm interview bank: questions.zh.md (source) and questions.en.md
├── agent/                    # Each topic: index.html (page shell + settings in script#seed)
├── genai/                    #   and art.svg (hero illustration, also shown on the landing page)
├── vla/
├── systems/
├── tests/                    # Note format, progress IDs, rendering, progress-record and cloud-sync checks
├── firestore.rules           # Per-user private backup access rules
└── .github/workflows/pages.yml
```

Each topic page holds only its settings in `script#seed` as `{site, questions: [], quiz: []}`: `site` has the storage key, backup name, topic-specific copy (hero, chapter labels and descriptions), and concept-map guides. `Notes.start` fetches the topic's notes and the interview bank, fills in `questions` and `quiz`, then runs `shared/study.js`; the page then starts sync:

```html
<script src="../shared/notes.js"></script>
<script type="module">
  import { startCloudSync } from "../shared/cloud-sync.js";
  await Notes.start("agent"); // loads content/agent.*.md and the interview bank, then runs shared/study.js
  startCloudSync({ progress: studyProgress, field: "agentRecords", legacyField: "agentKnowledge", legacyTimeField: "agentKnowledgeUpdatedAt" });
</script>
```

`studyProgress` provides `records()`, `apply(records)`, `fromLegacy(snapshot, at)`; the page calls `markProgressDirty()` after saving and provides `#firebaseStatus`, `#firebaseLogin`, `#firebaseSync`, `#firebaseLogout`, `#cloudLocalTime`, `#cloudRemoteTime`. Status text follows `<html lang>`.

## Run locally

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000`. Serve from the repository root so the topics can reach `shared/`.

## Progress and cloud sync

Progress is saved in browser `localStorage`, under the same keys the original standalone sites used (`agent-learning-records`, `genai-learning-v1`, `vla-knowledge-lab-v1`, `systems-v1`). Because GitHub Pages serves every project from `greamown.github.io`, progress saved on the old sites is picked up here.

Signing in with Google syncs each topic to its own field of `users/{uid}/backups/latest` (`agentRecords`, `genaiRecords`, `vlaRecords`, `systemsRecords`), so topics never overwrite one another or other apps using the same document. Sync runs on sign-in, about 1.5 seconds after each change, and when the tab is hidden or shown. Each item keeps the time it last changed; a sync keeps the newer record per item in one Firestore transaction, so progress from different devices is merged rather than overwritten. Device clocks decide which change is newer. Older whole-snapshot backups are merged in once and then removed.

The Firebase Web App values in `shared/firebase-config.js` are public client configuration, not service-account credentials. Publish [firestore.rules](firestore.rules) and make sure `greamown.github.io` is an authorized domain in Firebase Authentication.

## Checks

```sh
node --test
```

Runs the shared sync and record checks, the note-format checks for every topic, and checks that progress saved by the older Agent and VLA pages is still counted (Node.js 22+).

## Content maintenance

The notes live in Markdown, not in the pages: `content/<topic>.zh.md` is the source and `content/<topic>.en.md` holds the English text for the same numbers. Each page fetches them when it opens (`cache: "no-cache"`, so an edit appears as soon as GitHub Pages has deployed it). If they can't load (offline, or opened from `file://`), the page shows a reload message and doesn't start, so saved progress is never synced against an empty list. Serve the repository with `python3 -m http.server` to work locally.

To add or change a note, edit the Markdown (the GitHub web editor is enough), run `node --test`, and push to `main`. The top of each `.zh.md` file explains the format and lists the chapter numbers. In short:

- `## 28. Title` starts a note; the line under it is `章節：2` (chapter index). The number is the progress ID: never change or reuse it. Agent notes also carry `舊鍵：…` so progress from the older pages still counts; VLA numbers start at 0 for the same reason.
- Each `### Heading` becomes a section, in this order: 名詞白話, 一句話結論, 逐步推導, 圖示 (optional), 面試官想聽什麼, 常見錯誤, 追問, 延伸深挖, 量測與驗收 (optional), then 測驗 and 延伸閱讀 (both optional). English uses Key terms, One-line answer, Step by step, Diagram, What the interviewer listens for, Common mistakes, Follow-up, Going deeper, Measure and accept, Quiz, Further reading.
- 追問 has at least one `**問：**` / `**答：**` pair and 延伸深挖 at least two (`**Q:**` / `**A:**` in English): every question has its answer.
- In 圖示, each line with `→` is a flow of steps; a line without `→` captions the flow under it. Chinese and English flows have the same number of steps.
- 測驗 is a practice question: the prompt, then options as `- [ ]` with exactly one `- [x]`. Its feedback is the 一句話結論, so keep that section plain text.
- 延伸閱讀 lists sources as `- [title](https://...)`.
- A note not yet in the `.en.md` file shows in Chinese on the English page; English files contain no Chinese characters.

## Deployment

Pushing to `main` deploys the site with GitHub Actions. In **Settings → Pages**, set the source to **GitHub Actions**.

## License

[Apache 2.0](LICENSE)

### AMD / Qualcomm interview bank

The interview questions live in Markdown, not in the pages: [`interview/questions.zh.md`](interview/questions.zh.md) is the source and [`interview/questions.en.md`](interview/questions.en.md) holds the English text for the same numbers. Each topic page fetches both files together with its notes and adds the questions whose `頁面` names that topic. Search `Q01` through `Q31` on a topic page to find them.

To add or change a question, edit the Markdown (the GitHub web editor is enough), run `node --test`, and push to `main`. The top of `questions.zh.md` has a copyable template and the chapter numbers for each topic. In short:

- `## Q32. Title` starts a question; the line under it is `頁面：genai｜章節：3` (page and chapter).
- Sections follow the same format as the notes (see Content maintenance); interview questions must also have 圖示 and 量測與驗收.
- Existing questions carry `編號`, the progress ID; never change it. A new question leaves it out and gets 1000 + its number.
- A question not yet in `questions.en.md` shows in Chinese on the English page.

Every question and note has the same layered sections: key terms, one-line answer, step-by-step reasoning with worked numbers, diagram, what the interviewer listens for, common mistakes, a follow-up with its answer, two deeper questions with answers, and how to measure it. `tests/notes-content.test.cjs` checks this structure for the interview bank and every topic's notes, the progress IDs, and that every follow-up and deeper question is answered.
