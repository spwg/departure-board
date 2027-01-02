<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## NJ Transit RailData testing

For local integration testing, prefer NJ Transit's test backend so production
`getToken` quota is not consumed. Start it with `npm run dev:njt-test`, which
sets `NJT_ENV=test` (the test host, and token keys of its own) while reading
credentials from ignored `.env.local`. Do not place credentials in tracked
files or expose them in command output. Restart the dev server after changing
environment variables, then verify one station with
`curl http://127.0.0.1:3000/api/departures/NY`; a live test response reports
`"fixtures":false`. Use `npm run dev` with `NJT_ENV=production` only when
production RailData behavior is specifically required; `NJT_ENV` has no
default.

## Agent skills

### Issue tracker

Issues and PRDs are tracked in this repository's GitHub Issues. See `docs/agents/issue-tracker.md`.

### Domain docs

This is a single-context repository. See `docs/agents/domain.md`.
