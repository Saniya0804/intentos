# IntentOS: Intent-Based Web Navigation

**SNH'26 · Web Development Track · Problem SNH-WD-05 (WebIntentOS)**

Users state a goal ("Why did payment 3 fail?") instead of clicking through menus. The platform builds a workflow, checks permissions, runs it against the real application, verifies each step, and records everything in an audit trail. It is **not a chatbot overlay**: the AI changes the actual application state (filters, navigation, data, file downloads).

🔗 **Live demo:** https://intentos-a9px.onrender.com
> Hosted on a free tier. If the first load is slow, wait about a minute for the server to wake up.


| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.com | password123 |
| Support Agent | support@demo.com | password123 |

## Try these goals
- `Show failed transactions from today`
- `Why did payment 3 fail?`
- `Export today's failed transactions`
- `Refund transaction 4`
- `Refund it` (asks a clarifying question)
- Log in as **Support** and try `Refund transaction 8` to see a permission denial

## How it meets the requirements

| Requirement | Implementation |
|---|---|
| Understand user intent | Gemini converts the goal into a JSON plan |
| Convert intent into executable actions | Plan may only use a fixed **action registry** (`registry.js`) |
| Validate permissions | Role-based checks at planning time and enforced again on the server for every step |
| Construct a workflow | Ordered steps (max 5), validated before use |
| Execute permitted actions | Steps run one at a time and drive the real UI through a shared state store |
| Detect failures | Each action has a `verify()` check; a failure stops the workflow |
| Recover or ask for clarification | Clarification questions, plus a Retry button |
| Auditable action trail | Every step stored in `AuditLog`, grouped by run, visible on the Audit page |

## Architecture

```mermaid
flowchart TD
    A[User types a goal] --> B[POST /api/intent/plan]
    B --> C[Gemini plans steps using only the action registry]
    C --> D{Plan valid?}
    D -- unclear or unrelated --> E[Clarification question]
    D -- yes --> F[Workflow timeline shown]
    F --> G[POST /api/intent/step, one step at a time]
    G --> H{Permission check}
    H -- denied --> I[DENIED and logged]
    H -- allowed --> J[Execute action]
    J --> K{Verify result}
    K -- failed --> L[FAILED and logged]
    K -- ok --> M[Update UI state: filter, navigate, download]
    M --> N[SUCCESS and logged]
```

**Key design decision:** the AI never touches data or code directly. It only chooses from a fixed menu of actions written by the developer. The server runs the action, so a prompt like "delete everything" cannot do anything, because no such action exists. AI output is treated as untrusted input and validated before use.

The same pipeline serves the AI and the buttons. A refund from the button and a refund typed into the goal bar pass through the same permission check and audit logging.

## Tech stack
React (Vite), Zustand, React Router · Node.js, Express · Prisma ORM · MySQL (TiDB Cloud) · Gemini API · JWT authentication · Render

## Run locally
```bash
# server
cd server
npm install
# create .env with DATABASE_URL, JWT_SECRET, GEMINI_API_KEY, GEMINI_MODEL
npx prisma migrate deploy
npm run seed
npm run dev

# client (second terminal)
cd client
npm install
npm run dev
```

## Adding a new action
Add one entry to `server/src/registry.js` with a `description`, `permission`, `execute`, `verify`, `summary`, and `ui`. The planner prompt is built from the registry, so the AI learns the new action automatically.

## Limitations and future work
- Demo data is simulated; a real deployment would connect to a payment provider.
- The action set is intentionally small (6 actions) to keep behavior predictable.
- Plans are capped at 5 steps; later steps cannot adapt to earlier results yet.
- Next steps: rate limiting per user, richer permissions, and plans that adapt to step results.
