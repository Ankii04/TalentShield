# TalentShield AI

**Responsible Hiring & Credential Intelligence Lab** — an independent synthetic-data engineering portfolio by Ankit Kumar, designed around the Tryfacta AI Intern Associate workstreams. This is not a Tryfacta product, real recruitment system, or credential verification service.

**Live demo:** https://talentshield-ai-ankit.ankii-3708.chatgpt.site

## Run the working demo

Requirements: Node.js 22+; no API keys, cloud subscriptions, database or npm dependencies.

```bash
npm run dev
# Open http://localhost:5173
npm test
npm run evaluate  # writes docs/evaluation.json
```

The Cloudflare Worker artifact is produced with `npm run build`. The public demo uses server-backed, read-only APIs; review events are session-local in your browser. No real resumes can be uploaded. The server only accepts known synthetic fixture IDs and role/mode choices.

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
