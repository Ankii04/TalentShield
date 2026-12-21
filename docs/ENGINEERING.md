# Engineering findings / scope
Date: 2026-12-20. Prototype, synthetic-only.

## Requirements analysis
The Tryfacta Intern Associate JD calls for six workstreams, small teams, ship/test/document outputs, synthetic/anonymized data, fairness testing and auditable rankings. The project is not an official hiring artifact or proof of legal compliance.

| JD workstream | Actual prototype | Limit |
|---|---|---|
| Search & matching | Alias normalization, fixed-projection QKV cross-attention, lexical baseline, hybrid scoring | Not trained neural embeddings or pgvector |
| Screening & interviews | Role-fixed competency questions, gap follow-ups, rubric draft approval | No LLM or automated evaluation of answers |
| Credential verification | Holder/type/expiry against generated registry; missing/unknown/conflict handled | No external or actual credentials |
| Workforce automation | Staged workflow, human review and session audit | No employee onboarding/timesheets/invoicing |
| Talent graph & data | Structured candidate-skill-role-credential relationship in memory | No graph DB or ETL service |
| Platform & AI quality | Synthetic security, PII and fairness suites; reproducible evaluation and API controls | No formal compliance or production assurance |

## Architecture and boundaries
```
Browser (read-only) ---- GET synthetic parameter API ---- Cloudflare Worker / local Node
    |                                                 |
    |                                                 -> fixed seed corpus
    |                                                 -> allowlisted parser + redaction
    |                                                 -> QKV cross-attention & hybrid scoring
    |                                                 -> synthetic credential lookup
    |                                                 -> explanation + interview templates
    |                                                 -> live evaluation harness
    v
sessionStorage audit, human review, JSON export
```

Records: roles(id, required[], preferred[], minYears, credentialType), candidate(id, education, years, skillAliases[], credentialId, project), credential(id, holder, type, expiry, issuer), result(candidateId, components, score, evidenceRefs, credentialStatus, reviewState), event(time, runId, type, synthetic detail). In-memory relations immutable. If evolving to authorized controlled research, use FK/unique constraints, scope all rows by tenant, separate review events, and store only minimum redacted evidence. No shared persistence in demo.

## Threat model
- Public uploads and arbitrary job description ingestion excluded. Non-GET rejected; route parameter allowlist; fixture identity validation.
- Embedded instructions are not executable. A pattern detector flags several benign synthetic adversarial patterns. Parser admits only named fields, first occurrence retained, duplicates flagged. No model, tools, raw secret access or external actions exists. Novel obfuscation and broader document formats untested.
- Contact entities and specific synthetic sensitive attribute fields are masked before parsing; no claim of general-purpose PII defense. Only exact known fixture patterns.
- CSP restricts resources/connect to self; DOM escapes evidence; browser session-local actions avoid cross-visitor mutation.
- No authentication needed for public synthetic read-only data. Not production RBAC, distributed rate limit, durable audit or SOC2/ISO certification. No paid calls, bounded corpus and request parameter sizes, but no formal abuse resistance.
- Inspired by responsible AI and OWASP LLM prompt injection/privacy risks; not an audited NIST/OWASP compliance implementation.
- Any expansion to real recruitment would require independent legal, privacy, employment, accessibility, security and fairness review. This demonstration specifically forbids real input or hiring decisions.

## Evaluation methodology
120 fixed fictional records, 30 per role, 18 designed relevant cases in each cohort. Scenario labels assigned at generation independent of score formula, but corpus structure and curated taxonomy overlap; retrieval is deliberately simple and likely optimistic. Precision@K = relevant hits/K, recall@K = hits/18. Baseline and hybrid evaluate the same corpus. Extraction uses four held-out line fixtures with manually specified normalized skills and field values. Local formats use 12 real synthetic files. PII span fixture metrics use four hand-authored strings. Credential suite covers five statuses. Security suite covers six bounded assertions, including benign false-positive and duplicate rejection. Fairness checks use 24 counterfactual pairs across four roles with irrelevant attributes appended; score, eligibility and explanation checked. This is invariance, not proof of demographic parity or unbiased hiring. Latency is 20 in-process rank-and-parse samples, not network/LLM latency; rerun for environment-specific values. A Worker clock that does not advance is reported as unavailable, never zero latency; browser round-trip latency includes HTTP response parsing. Actual values in evaluation.json, generated by npm run evaluate.

## Interview talking points
**30 seconds:** I built a synthetic credential-intelligence lab where matching is auditable and human review is explicit. I compare lexical and QKV attention baselines, validate fictional licenses, show redacted evidence and test security and counterfactual invariance. No real applicant data or autonomous decisions.

**Why no LLM?** Fixed skill embeddings and attention projections are transparent and testable, and templates ensure candidates see consistent core questions. Real embeddings and LLM evidence summarization would need independent labels, evaluation, bounded tool access and a provider. This demo requires no keys.

**Why credential status separate?** Similarity is not proof of mandatory qualification. An exact registry record with holder/type/expiry match is required for demo evidence completeness; unknown is not a rejection.

**How measure quality?** Point to actual report, denominators and scope. Explain synthetic data bias and small sample limits; avoid generalization.

**Why server Worker rather than FastAPI/pgvector?** Server-backed API deployed on an available low-overhead host. The local Python adapter demonstrates file extraction; no need for an external database carrying fake data. In a controlled next phase use typed schema, PostgreSQL/pgvector, server authorization, model adapter and curated evaluation set. Do not claim these have been implemented.

**How handle prompt injection?** This is a no-model bounded parser demonstration; incoming text is data and there are no action tools. Suspicious patterns are flagged and ignored in scoring; duplicate fields prevent completeness. General LLM injection resistance remains untested.
