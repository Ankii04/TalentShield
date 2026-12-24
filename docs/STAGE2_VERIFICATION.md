# Stage 2 measured verification (24 Dec 2026)
This full project was recovered from the verified private base archive because the original checkout was absent after cloud workspace restart. Base archive SHA256: 0a1c4e9074c537df9a67e917a4c160b327224ac7b6471c81e0fda8ee7e134294. The archive contains the original full project and stage 2 changes; this is not a new Git commit or publication.
- 32/32 Node core tests pass; new malformed-source-ID and opaque internal-error test passed.
- 4/4 LangChain/LangGraph tests pass; new citation substitution and unsupported trust scope rejection passed.
- Build and actual local Node HTTP smoke pass, with independent client source re-verification. 21 JSON Schema contract bodies checked across 14 HTTP samples. SQLite local synthetic audit/review store and tenant isolation passed.
- Updated browser UI disables stale draft actions and identifies active scope. Browser smoke test includes additional assertions; actual interactive run remains unverified, because local Chromium wrapper has no installed binary and allowed cloud browser localhost returned ERR_CONNECTION_REFUSED despite successful local HTTP server tests. No remote exposure or alternate network bypass attempted.
- No model training, live LLM inference, production deployment, real applicant processing, public push, or hiring decisions.
