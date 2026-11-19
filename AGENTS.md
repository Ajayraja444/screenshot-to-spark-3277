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
- Today's schedule and family log are stored in the browser (localStorage) and loaded after hydration — there is no backend yet, and SSR must not read browser storage.
- Voice uses the browser Web Speech API (`src/hooks/use-speech.ts`), with tap-able sample phrases as the fallback when recognition is unsupported.
- Prescription reading runs server-side: `src/lib/prescription.functions.ts` (server function) lazily imports `src/lib/prescription.server.ts` (Lovable AI Gateway, structured output); the AI only extracts a medicine list and pure rules in `nalam.ts` turn it into pill cards — keeps the key off the browser and the scheduling testable.
- Reminders are in-app only (checked on a timer while the page is open, plus browser notifications); closed-app alarms come from the downloadable calendar file — there is no push/service-worker backend.
