# Master implementation prompt — TalentShield full version

Act as a team of experienced AI platform engineers, security engineers, testing specialists and UX/product engineers. Continue the existing FULL TalentShield repository, never the Lite version. Read the existing project history, README, source files, tests and architecture before editing. Preserve the original synthetic demo and do not overwrite main. Work only on an isolated branch; maintain honest evidence.

## Mission
Make TalentShield a defensible educational responsible-AI engineering lab with production-oriented design. Expose AI tools over OpenAPI 3.1, connect scoped retrieval and grounding, and demonstrate the AI fundamentals studied in the student's handwritten notes: tokenizer/embeddings, vector search, RAG, Transformer/QKV attention, attention complexity, context/memory, model parameters, pretraining vs fine-tuning, inference/hallucinations, LangChain tools and LangGraph workflows. Do not confuse a toy model, hand-engineered vectors, templates, or mocked provider with a trained transformer.

## Engineering priorities
1. Audit baseline and run all existing tests. Keep the current synthetic recruiter dashboard only as a fictional study fixture. Never introduce real applicants, protected-attribute inference, automated rejection/hiring, live credentials, or unsupported compliance claims.
2. Implement a versioned, contract-first API. Generate OpenAPI from source, validate requests/responses, provide bounded error bodies and request IDs. Expose only safe synthetic tools and schema-validated parameters. Include security/tenant/role requirements and prevent arbitrary tool invocation.
3. Build deterministic, evidence-grounded RAG first, with version metadata, access-filtered retrieval before ranking, bounded context, source citation validation, one bounded retry and abstention. Use exact-source reproduction by default. Document what is learned versus fixed. Do not send raw user questions/documents to an external model.
4. Add optional real local model integration through an explicitly configured loopback provider, strictly limited to fictional context and verified outputs. Set timeouts and output budgets. On model failure/uncited output, degrade to deterministic source answer. No cloud subscriptions or public model access.
5. Implement independent LangChain structured tools and LangGraph state/conditional branching example to demonstrate actual frameworks. Pin audited dependencies, disable external tracing, and test normal and failure branches. Avoid gratuitous dependencies in the main app.
6. Make tenant and role mapping auth-derived. Synthetic reviewer can approve policy evidence or request clarification only. Versioned API may not expose real employment actions. Use durable local state adapter for review/audit; retain bounded, minimal event metadata. Prove cross-tenant IDs fail and concurrent review transitions are atomic.
7. Preserve meaningful QKV math tests and demonstrate normalized softmax, absent evidence, fixed projection design, and complexity. Add retrieval, citation completeness, abstention, invalid schema, injection, PII, human-review, rate limit, malformed provider output, restart and contract regression cases. Distinguish unit, HTTP smoke, browser and mock provider tests.
8. Deliver one straightforward run command, Docker config, environment setup without secrets, API documentation, clear UX, dependency and threat review, test results, and a truthful feature matrix. Store only synthetic fixtures in Git. Never force push or rewrite main.

## Acceptance criteria
- Existing dashboard tested and preserved.
- Public OpenAPI 3.1 JSON and contract operations work.
- Secure API disabled by default without valid tokens; no unauthorized cross-tenant reads/reviews, unknown tools or schema extensions.
- Two synthetic organizations give different correct answers to the same query, with citations; an unsupported query abstains.
- Review is a policy-evidence decision, requires reviewer role, prevents transition race, and persists in optional local SQLite.
- Real LangChain/LangGraph example works with pinned dependencies and API verification. Local LLM integration is optional and its live status must be stated.
- Reproducible automated tests, real HTTP, browser if environment supports; document any missing verification accurately.

## Follow-on beyond this branch
Further effort should focus on contract validation against OpenAPI JSON Schema, schema generation deduplication, malicious-input and fuzz testing, dependency audits and human-readable API docs. Future educational additions may include a small labeled synthetic embedding/reranker experiment with train/dev/test separation, comparison to sparse baseline and a local model benchmark IF compute and a suitable local model already exist. Do not claim pretrained/fine-tuned weights if no training ran. For any deployment beyond this educational fixture, stop and have a human review data permissions, identity, fairness, retention and operations requirements before exposing real data or calling third-party tools.
