# How we build Mela without stepping on each other

## 1. Stay in your folder
- You own **one folder**: `web/src/features/<your-feature>/` (or `console/src/features/<…>/`). Edit only inside it.
- Every feature is **already wired** into `web/src/app/routes.tsx`. You do not need to touch it.
- Features **never import each other**. Need something from another feature? Use an event (`@shared/events`) or ask the app-shell owner.
- `web/src/app/` (shell, home, settings, routes) belongs to the **app-shell owner**. `web/src/shared/` changes need a quick OK in the group chat, because everyone depends on it.
- Strings live in your feature's `i18n.ts` (English + Amharic). No shared string file, so no conflicts.

## 2. Git workflow
1. `git checkout -b feat/<feature>` from `main` (e.g. `feat/journal`).
2. Commit small and often. Pull `main` into your branch at least twice a day.
3. Before a pull request: `npm run build` must pass (it type-checks too). Backend: `go vet ./... && go build ./...`.
4. Open a PR to `main`. One other person glances at it and merges. Never push straight to `main`.
5. Merge windows: **Day 1 evening** (screens exist, navigation works) and **Day 2 midday** (feature done). Day 2 afternoon is for fixing and rehearsing the demo only.

## 3. Talking to the backend
- Use `api()` / `publicApi()` / `events()` from `@shared/api/client` (console: `@shared/api`). Never call `fetch` directly.
- The full contract is `docs/API.md`. Need a new endpoint or field? Ask the backend owner first, then both sides change together, including `@shared/api/types.ts`.

## 4. Privacy rules (non-negotiable)
- **Synthetic data only**, in code, screenshots and the demo.
- Private data on the phone goes through `@shared/storage/secure` (encrypted with her PIN). Never `localStorage` or plain IndexedDB for anything about her.
- Before the PIN: nothing may say Mela, survivor, healing, violence or counselling. App name, icon, tab title and notifications stay neutral (“Notes”).
- No analytics, no third-party scripts, no external fonts or CDNs: everything is bundled (privacy and offline).
- The server never logs bodies, tokens or IP addresses.
- No video anywhere (team decision, 2 Dec). Sessions are chat or audio.
- AI never handles a crisis. The crisis screen always shows human contacts.

## 5. Look and accessibility
- Use the CSS variables in `shared/styles/global.css` (deck palette: plum, cream, lavender, sage, peach) and the components in `@shared/ui/ui` (Screen, Button, Card).
- Every button needs visible text or an `aria-label` (the voice and TalkBack features depend on it). Touch targets at least 48 px.
- Calm wording: say "survivor", never "victim". No images of violence.
- When your screen is real, delete the `<Placeholder>`.
