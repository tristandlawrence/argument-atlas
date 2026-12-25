# Argument Atlas (Debattic)

**Arguments worth having.**

Argument Atlas (working name: Debattic) is a platform that helps citizens understand what other citizens think. It structures arguments and debates so that public discourse is easier to navigate — surfacing what people find persuasive, and over time generating structured data that can supplement polling and policy analysis.

It's the technology project of the Engage for Australia movement, which aims to make public discourse more informed by facts and more relevant to community needs.

The design philosophy is closer to Wikipedia than a social network: the argument or debate is the unit, not the person or the post. Structure and quality matter more than recency or identity.

## Project structure

- `requirements.md` — full product requirements, brand tone, colour palette, and UI specification.
- `backend/` — the Express 5 + Prisma API. `npm run seed` loads the seed content; `npm run seed:check` validates it without touching the database.
- `frontend/` — the Next.js 16 application.

## Tech stack

- Next.js 16 (App Router) + React 19
- TypeScript, CSS Modules with design-token custom properties
- Prisma ORM with Postgres (`npm run local` starts one for you)
- Better Auth for authentication (email/password, seven sign-in providers, TOTP, passkeys)
- Standalone Express 5 API

## Getting started

You need [Node](https://nodejs.org) 22.12 or later, and nothing else. From the top folder:

```bash
npm run local
```

Then open http://localhost:3000. This installs what it needs, starts a Postgres database, loads the example debates the first time, and runs the API and the site. Rating, editing and accounts all work and are saved.

| Command | What it does |
|---|---|
| `npm run local` | Runs everything, for this computer only |
| `npm run local:phone` | The same, and shows a code to scan so a phone on the same Wi-Fi can open it |
| `npm run local:reset` | Deletes the local accounts, ratings and edits, and starts again from the examples |

- Your data is in `.local/`, which Git ignores. It is kept when you stop with Ctrl+C.
- New accounts work straight away, with no email to confirm. Password reset links appear in the terminal.
- Sign-in providers such as Google show a test version until you add credentials. See [Setting up sign-in providers](docs/sign-in-providers.md).
- With `local:phone`, anyone on the same Wi-Fi can open and edit your copy while it runs. Use it on a network you trust. Passkeys don't work on the phone, because browsers only allow them on `localhost` or over https.
- If port 3000 is taken, the next free one is used. The terminal shows the address.

### With your own Postgres

Set `DATABASE_URL`, `SHADOW_DATABASE_URL` and `BETTER_AUTH_SECRET` in `backend/.env`, then:

```bash
# API (http://localhost:4000)
cd backend
npm install
npx prisma db push
npm run seed        # replaces any claims and ratings with the seed content
npm run dev

# Web app (http://localhost:3000), in a second terminal
cd frontend
npm install
npm run dev
```

See `frontend/README.md` for Next.js-specific notes.

## License

GNU GPLv3 — see LICENSE.
