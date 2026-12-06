# Versioned frontend and backend contract

| Endpoint | Contract |
| --- | --- |
| GET /api/v1/knowledge | schemaVersion 1, en and ar arrays of M01 ProjectDetail with stable GUIDs and slugs |
| POST /api/v1/assistant/chat | Existing chat request and JSON response shape, including answer, confidence, sources and optional navigation |
| POST /api/v1/assistant | Next.js BFF endpoint, same-origin JSON, 12 KiB body limit, 8-second upstream deadline |

Chat sends question, language, existing /work/{slug} context and up to six prior turns with source IDs. ASP.NET Core remains the validator and grounding authority. The browser only renders recognized project source links and offers a user-clicked allowlisted project action. The test frontend maps those paths to /{locale}/work/{slug}. Legacy query-based canonical URLs remain live on Blazor. A future cutover must implement legacy redirects or equivalent routing first.

The BFF uses a server-configured fixed origin and forwards no browser credentials or proxy headers, and sets Origin from the configured backend URL to satisfy the legacy origin guard. The existing backend routes and speech path stay compatible. Before hosted adoption, authenticate the BFF hop with a scoped secret or private network where supported, apply visitor quotas at the edge and service-wide provider budget on the backend. Shared BFF egress must not be treated as unique visitor identity. The current localhost proof has no provider keys. No cross-origin browser calls or wildcard CORS are needed. Validate a configured canonical frontend origin at deployment.
