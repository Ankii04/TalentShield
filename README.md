# TalentShield AI

**Responsible Hiring & Credential Intelligence Lab** — an independent synthetic-data engineering portfolio by Ankit Kumar, designed around the Tryfacta AI Intern Associate workstreams. This is not a Tryfacta product, real recruitment system, or credential verification service.

**Previously deployed v1.1.0 demo (not automatically updated by this branch):** https://talentshield-ai-ankit.ankii-3708.chatgpt.site

## v2.0.0 — secured synthetic AI engineering lab

The full TalentShield project now has an additional versioned synthetic policy API and OpenAPI 3.1 contract, independent of its existing fictional hiring dashboard. It demonstrates production-oriented patterns without processing real resumes, making employment decisions, claiming genuine license verification, or requiring a paid model.

- **Contract-first integrations:** GET `/openapi.json` and schema-validated `/api/v2/tools/call`. Allowed tools retrieve fictional policy evidence, verify one cited chunk, and inspect the existing fixed QKV implementation.
- **Scoped retrieval:** two deliberately different fictional policy corpora (Alpha and Beta), sparse-vector cosine similarity, versioned sources, bounded context, a conditional one-retry workflow, and exact-source answers or abstention. This is not a trained embedding model.
- **Security:** operator-configured bearer tokens, tenant and role mapped only from authentication, fail-closed configuration, strict tool arguments, payload/size and request limits, synthetic PII/instruction rejection, no arbitrary document uploads or tools, reviewer-only policy-evidence approval.
- **Review + audit:** tenant-scoped, bounded demo activity. Optional local SQLite persists reviews and synthetic audit events across restarts. Worker uses limited process-local state by default. Neither is a real production identity/enterprise audit system.
- **Optional inference:** locally installed Ollama on loopback can suggest citation ordering only. Exact IDs are validated; final text is reconstructed from sources, with deterministic fallback. No raw user questions, real data or cloud model calls. The model is unmodified and not fine-tuned.
- **Actual framework integration:** optional `examples/langgraph-client` uses LangChain structured tools (Zod) and LangGraph conditional graph; independent dependency lock. The default application remains dependency-free.
- **Evaluation:** run the existing synthetic matching/security/fairness suite plus OpenAPI, role isolation, guarded tool, citation, abstention, review and persistence checks.

### Run securely on your computer

Default public demo (synthetic fixtures only): `npm run dev`.

For the secure console, first generate distinct random tokens. For a Unix shell:

```bash
export TS_ALPHA_VIEW_TOKEN="$(openssl rand -hex 32)"
export TS_ALPHA_REVIEW_TOKEN="$(openssl rand -hex 32)"
export TS_BETA_VIEW_TOKEN="$(openssl rand -hex 32)"
export TS_BETA_REVIEW_TOKEN="$(openssl rand -hex 32)"
export TS_STATE_DB=./synthetic.sqlite
npm run dev
```

Use the appropriate token in the **OpenAPI & tools** page at http://127.0.0.1:5173. Keep these local secrets private; never copy them into a shared screenshot, query string, commit or chat. Without configured tokens the v2 routes fail closed. For optional Ollama inference, set `TS_LOCAL_MODEL` to an already installed local model name before launching. Never assume a model is installed or a live provider has been exercised.

Example authenticated request (synthetic question only):

```bash
curl -X POST http://127.0.0.1:5173/api/v2/ask \
  -H "Authorization: Bearer $TS_ALPHA_VIEW_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query":"How often can staff work from home?","k":1}'
```

See [production-oriented engineering notes](docs/PRODUCTION_UPGRADE.md), [OpenAPI contract](docs/openapi.json), and [master prompt / follow-on work](docs/MASTER_PROMPT.md). For optional LangGraph example, run `npm ci` and `npm test` within that directory, set `TS_CLIENT_TOKEN` to a viewer token, and invoke `npm run run -- "How often can staff work from home?"` while the server is active.

### Validation commands

```bash
npm test
npm run smoke
npm run evaluate
npm run build
npm run openapi
```

Optional contract validation requires Python jsonschema: `TS_CONTRACT_CHECK=1 npm run smoke`. To include the real LangGraph client in the HTTP smoke, install its pinned dependencies and use `TS_GRAPH_SMOKE=1`.

Optional browser smoke: install Playwright and its headless browser separately; run `TS_BROWSER_SMOKE=1 npm run smoke`. The main server binds localhost by default. The container binds inside its network but Compose publishes to host loopback only.

**Limits:** a portfolio lab with production-oriented design patterns, not a production hiring product. No real PII or candidate uploads, no legal/fairness guarantees, no trained transformers, no external credential registry, no autonomy over hiring, no provider fine-tuning. The synthetic legacy endpoints remain public; only the versioned policy API demonstrates tenant isolation. Real deployment requires a separate reviewed identity, authorization, storage and operational design.

## Original synthetic matching dashboard (v1 workflow preserved)

Requirements: Node.js 22+; no API keys, cloud subscriptions, database or npm dependencies.

```bash
npm run dev
# Open http://localhost:5173
npm test
npm run evaluate  # writes docs/evaluation.json
```

The Cloudflare Worker artifact is produced with `npm run build`. The original public v1 demo uses server-backed, read-only APIs; review events are session-local in your browser. No real resumes can be uploaded. The server only accepts known synthetic fixture IDs and role/mode choices.

Python document lab (optional):

```bash
pip install -r formats/requirements.txt
node scripts/export-fixtures.mjs
python formats/synthetic_documents.py
npm test
```

This creates four fictitious records in PDF, DOCX and TXT formats, extracts the actual text with pypdf/python-docx, and checks all 12 extracted documents against the real JS engine. It is a bounded local format adapter, not a hosted upload parser or OCR.

## Guided interview demo (3 minutes)

1. Overview: 120 synthetic resumes, 96 registry-confirmed in their own role cohorts, four job requisitions. 24 cohort registry exceptions and role-dependent review totals are computed. Browser API round-trip latency is shown; Worker in-process clock can be unavailable. 
2. Candidate Intelligence: switch keyword, QKV attention, hybrid; inspect score contributions, required skills, redacted line evidence and review gaps. A high score cannot bypass the mandatory credential and evidence checks in hybrid ordering.
3. Credential Verification: inspect an expired/unknown record. Registry is fictional and fixed as of 2026-12-20.
4. Interview Studio: compare the same core competency questions and case-specific evidence follow-ups. Approve a draft, not a candidate.
5. Security Lab: replay suspicious text, conflicting fields and fixture identity mismatch. Demonstrate no model/tool access or score overrides.
6. Responsible AI Lab and Evaluations: execute invariant tests and compare retrieval baselines with known synthetic cohort labels. Show actual measurements; export JSON.
7. Audit Trail: record review actions, then export session-local trace, reset session.

## Architecture

Browser UI → Worker GET API → fixture validation → PII masking and allowlisted extraction → QKV cross-attention ranking + structured requirement checks → fictional registry verification → evidence explanations → role rubric templates → human review in browser session.

- Source: `src/engine.js`, `src/api.js`, `src/index.html`
- Worker artifact: `dist/server/index.js` (build merges the sources)
- Local server: `scripts/server.mjs`
- Python file-format adapter: `formats/synthetic_documents.py`
- Tests: `tests/*.test.mjs`
- Evaluation evidence: `docs/evaluation.json`
- Design, scope, threats and interview prep: `docs/ENGINEERING.md`

The scorer is deliberate: 35% QKV attention support on transparent fixed skill embeddings, 40% mandatory skill coverage, 15% preferred skill coverage, 10% experience coverage. Hybrid mode sorts evidence-complete records first, then score and stable ID. Baseline comparisons sort by raw lexical or attention score. This is a match score, not a probability of suitability. The code is restricted to synthesized mock records. No actual employment decisions.

## QKV matching (v1.1.0)

Each normalized job skill is a query; each distinct candidate skill is a key/value. Each is a one-hot vector in the same 23-concept space. Q and K use fixed scaled identity projections (scale = sqrt(6 * sqrt(d))), V uses identity. Append an all-zero no-evidence key/value. Compute softmax(QK^T / sqrt(d)), multiply by V, and project the resulting context onto the requested skill vector. Mean support over role skills is the attention score. An absent skill contributes zero, and per-query key weights sum to one. The fixed logit 6 is a prototype design choice, not training. The attention score is not a probability; this is a transparent single-head cross-attention implementation, not a learned transformer or contextual embedding model. Cosine matching is removed. Keyword remains as a benchmark and hybrid retains eligibility checks. Explainability exposes per-skill matching value support in the UI.

## Why the implementation differs from the original proposal

A portable dependency-free Worker is a deployable full-stack demonstration with predictable resource use and no paid model API. Local Python demonstrates actual document extraction. QKV uses hand-engineered one-hot skill embeddings (alias normalization), fixed diagonal query/key projections and identity value projection, not pretrained dense model embeddings; the workflow is explicit sequential orchestration, not LangGraph. Interview drafts are structured deterministic templates, not LLM output. The public instance has no PostgreSQL/pgvector, database login, live credentials, real PII processing, arbitrary upload, durable shared audit, or model integration. These are deliberate prototype limits and not résumé claims. No real candidate data or tools can be ingested from the public UI.

## Data / endpoints

All records are produced by a fixed-seed generator in source. Every record contains a fictional ID, education, skills, years, credential and a synthetic project description. Registry records link holder ID, type, expiry and fictional issuer. Protected attributes are omitted from the operational dataset; isolated synthetic counterfactual checks append irrelevant attributes. The server strips them before parsing.

GET /api/health, /api/roles, /api/run?role=health-it&mode=hybrid, /api/interview?role=health-it&id=SYN-001, /api/security, /api/fairness, /api/evaluation. Any non-GET returns 405. No shared mutation, no external calls. Other role IDs: nurse, gov-security, ai-intern. Mode IDs: keyword, attention, hybrid.

## Licensing and disclosure

Original demonstration code. No copied proprietary product UI, no company logo or claims of affiliation. Patterns were informed by the author's existing ClaimsLens (allowlisted document retrieval and replayable checks), FlowDesk (explicit human confirmation), PII Redaction Tool (entity redaction and evaluations), and AI Investment Research Agent (staged trace and evidence validation). No third-party repository source was copied into this project.
