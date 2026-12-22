# Temporary Rules

Rules here override `AGENTS.md` and `.agents/ORCHESTRATION.md` while they are active. To turn a rule off, delete it or change **Active** to `no`. Ignore any rule whose **Expires** time has passed.

## Browser verification instead of Manual Feedback

- **Active:** yes
- **Expires:** 2026-12-23 10:50 EST
- **Rule:** You may use the web browser MCP (the built-in browser / preview tools) to check UI work yourself. Don't ask the user Manual Feedback questions anymore: verify layouts, spacing, responsiveness and interactive states in the browser (at 1280x720, plus a narrow width when relevant), and fix problems in a follow-up PR. Playwright and Puppeteer are still not allowed.
