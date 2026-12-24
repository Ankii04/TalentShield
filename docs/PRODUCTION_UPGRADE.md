# TalentShield AI v2 production-oriented architecture

## Source and design
The existing full repository at Ankii04/TalentShield was v1.1.0, not Lite. It contained a dependency-free Worker and local Node server, 120 generated fictional records, fixed 23-dimensional QKV skill matching, synthetic credentials, redaction, interview templates, and evaluation tests. We preserved that synthetic dashboard and built a separate secured policy evidence API.

```mermaid
flowchart TD
 A[Browser or OpenAPI client] --> B[Bearer auth & tenant role]
 B --> C[Body limit & schema guard]
 C --> D[Allowlisted tool registry]
 D --> E[Tenant-scoped synthetic policy index]
 E --> F{Evidence sufficient?}
 F -->|No| G[Refine once or abstain]
 F -->|Yes| H[Context budget & exact citations]
 H --> I[Optional local model orders IDs]
 I --> J[Validate IDs or fallback]
 H --> J
 J --> K[Policy review draft]
 K --> L[Authorized reviewer]
 L --> M[SQLite audit / review adapter]
 G --> M
 D --> N[Fixed QKV math inspection]
```

### AI fundamentals implemented, distinguished from simulations

| Topic | Concrete code and decision |
|---|---|
| LLM | Optional local Ollama inference adapter, not default; model can order cited fictional source IDs only. |
| Tokenization | `textTokens`: main regex word/phrase normalization; optional graph measures actual cl100k_base BPE tokens via js-tiktoken (illustrative encoding, not the Ollama model's tokenizer). Main context capped in chars, optional client also caps measured tokens. |
| Token IDs and embeddings | Fixed 23-concept vectors in original QKV, sparse term-frequency retrieval vectors; not learned neural embeddings or model vocabulary IDs. |
| Vector search | In-memory exact cosine search over versioned tenant chunks with canonical aliases; no external vector database. |
| RAG and private docs | Fixed fictional policy corpus + retrieved excerpts + bounded context + exact citations/abstain. Existing Python local adapter parses synthetic PDF/DOCX/TXT fixtures; v2 does not accept private or real documents. |
| Transformer attention | Preserved original fixed cross-attention implementation; `inspect_attention` exposes weights and support on allowlisted skills. |
| QKV | Scaled dot-product, softmax and weighted values with an explicit no-evidence slot; tested invariants. |
| Attention cost | Fixed cross-attention per query × candidate key, not full sequence O(n²) self-attention; cap evidence and explain lengths. |
| Context and memory | Bounded 1,800-character evidence context, optional graph also caps 512 measured tokens, one refinement, no uncontrolled long-term memory; bounded review/audit, SQLite optional. |
| Model size | No 7B/model-weight claims; optional provider receives only approved synthetic fixture passages and has 2,048 configured context tokens. |
| Pre-training / fine-tuning | Neither attempted. Do not train on hiring decisions, real identity data or feedback. Evaluate versioned synthetic retrieval fixtures instead. |
| Inference / hallucination | Exact source answer reconstruction; insufficient evidence abstains; optional model failures/invalid IDs fall back to deterministic output. |
| LangChain / LangGraph | Optional actual framework example wraps the local API in LangChain structured tools and uses LangGraph conditional nodes, one refinement and exact-source verification. No external telemetry or arbitrary agents. |

Framework references: [LangChain tools](https://docs.langchain.com/oss/javascript/langchain/tools), [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview), [State/edge/termination patterns](https://docs.langchain.com/oss/javascript/langgraph/errors/GRAPH_RECURSION_LIMIT).

## Boundary and threat assumptions
- Public legacy v1 routes return only generated synthetic fixtures; their data is intentionally public. Only v2 provides a scoped tenant demonstration.
- Credentials are environment-configured random strings; no built-in test credential grants access when deployed. Duplicate configured secrets fail closed. This is not OAuth/OIDC/JWT or enterprise IAM.
- Tenant context comes from auth, never body/query. Strict JSON prevents unknown fields. Tools are read-only fictional operations; unknown tools and cross-tenant IDs fail. The policy review operation is intentionally separate, requiring reviewer role, and accepts only evidence approval or clarification.
- Queries are limited to 320 characters; known instruction override and structured PII patterns are rejected; no caller question is sent to optional inference or saved. Pattern rules do not detect all personal data or attacks. Do not enter real information.
- Responses use JSON, no-store and security headers. Local UI uses escaped output and clears secure context when leaving page or token changes. Local API is not exposed on public interfaces by default.
- Request limit is 60 authenticated requests/minute per synthetic tenant/role in process. Shared distributed rate limits, upstream abuse protection and expensive ML isolation are not implemented.
- Worker state resets on isolate restarts and cannot synchronize across instances. Optional local SQLite is bounded at 100 events/drafts per tenant, supports parameterized queries and atomic review-state transitions. It is not tamper-proof, an enterprise audit trail, or multi-region storage.
- Production-grade in a real environment would require TLS, external identity with per-person access, revocation/key rotation, tenancy enforcement in a managed database, encrypted storage policies, durable audit retention, abuse controls, operational monitoring, deployment review, vulnerability assessments and lawful processing. **Do not use this for real applicant assessment or employment decisions.**

## Testing schemas
OpenAPI JSON is generated from `scripts/openapi.mjs`; version and route list verification are automated. Implementation uses strict allowlists/shape validation independent of client schema. Optional `TS_CONTRACT_CHECK=1 npm run smoke` validates actual HTTP request and response bodies using Python jsonschema. The actual API and the optional LangGraph client are tested with synthetic fixtures, and a real Node HTTP smoke checks startup, UI availability, API auth, distinct tenants, review rights, SQLite store and retrieval metrics.

The five-query policy benchmark checks four answerable questions and one unanswerable question in each tenant. Perfect scores on this authored tiny set are not generalized accuracy. The original 120-candidate synthetic scenario labels and fairness pairs remain separate from these policy tests.
