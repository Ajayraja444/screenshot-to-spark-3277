<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Medicine schedule, voice intents and replies live as pure functions in `src/lib/nalam.ts` (tested in `src/lib/nalam.test.ts`); UI components only call them — keeps the rules testable without a browser.
- Today's schedule and family log are stored in the browser (localStorage) and loaded after hydration — SSR must not read browser storage; the backend only holds the per-phone alarm plan.
- Voice uses the browser Web Speech API (`src/hooks/use-speech.ts`), with tap-able sample phrases as the fallback when recognition is unsupported.
- Prescription reading runs server-side: `src/lib/prescription.functions.ts` (server function) lazily imports `src/lib/prescription.server.ts` (Lovable AI Gateway, structured output); the AI only extracts a medicine list and pure rules in `nalam.ts` turn it into pill cards — keeps the key off the browser and the scheduling testable.
- Reminders: in-app pop-ups run on a timer while open; closed-app alarms are Web Push — the browser syncs a per-phone alarm plan (`buildPushSync` in `nalam.ts`) to the `push_devices` table via `src/lib/push.functions.ts`, and a Lovable Cloud schedule calls `/api/public/jobs/push-reminders` every 5 minutes, which uses pure `src/lib/push-schedule.ts` to decide what to send — the schedule stays testable and the medicine data otherwise stays on the device.
- Web Push signing keys are derived from the `VAPID_SEED` secret in `src/lib/push.server.ts` (no key material in code); `public/push-sw.js` only shows notifications and never caches pages, so it is safe in preview.
- Each dose has a take-window after its time (`missAfterMin`); `autoMarkMissed` in `nalam.ts` applies it on load and on every clock tick — keeps the "late = missed" rule in one tested place.
- Live voice talk uses GPT Live via a persistent WebSocket relay (`src/lib/live-relay.server.ts`, dispatched at `/api/live` in `src/server.ts`; `live-vite-plugin.ts` serves it in dev) and the `useLiveVoice` hook; the browser only sends language + a plain medicine summary (`buildVoiceContext`), and harder questions are delegated to a backend model with no tools — keeps the API key server-side and the call read-only.
