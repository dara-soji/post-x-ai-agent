# PostPilot X

PostPilot X is an AI-powered social media manager focused on X / Twitter for V1. It helps a creator capture raw ideas and media, organise them into purpose-led campaigns, generate X-ready posts and threads, review and score drafts, schedule approved content, and publish through a server-side worker.

The codebase is intentionally modular so LinkedIn, Instagram, TikTok, Threads, and Facebook can be added behind the same platform, storage, AI provider, and scheduling boundaries.

## Stack

- Next.js App Router with TypeScript
- Tailwind CSS with a compact custom component system
- PostgreSQL with Prisma
- Auth.js v5 Credentials auth for the local MVP
- Argon2id password hashing
- BullMQ + Redis for delayed publishing jobs
- Local filesystem uploads under `storage/uploads`
- OpenAI, Anthropic/Claude, mock, and experimental Codex OAuth AI provider modes
- X OAuth 2.0 Authorization Code + PKCE and X API v2 posting adapter

## Official Docs Checked

- X: [Create or Edit Post](https://docs.x.com/x-api/posts/create-post), [Manage Posts quickstart](https://docs.x.com/x-api/posts/manage-tweets/quickstart), [OAuth mapping](https://docs.x.com/fundamentals/authentication/guides/v2-authentication-mapping), [Media upload](https://docs.x.com/x-api/media/upload-media), [Chunked media upload](https://docs.x.com/x-api/media/quickstart/media-upload-chunked), [Rate limits](https://docs.x.com/x-api/fundamentals/rate-limits), [Ads scheduled tweets](https://docs.x.com/x-ads-api/creatives)
- OpenAI: [Responses API reference](https://developers.openai.com/api/reference/resources/responses/methods/create), [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [Models](https://developers.openai.com/api/docs/models), [Codex authentication](https://developers.openai.com/codex/auth)
- Anthropic: [Messages API](https://docs.anthropic.com/en/api/messages), [Claude docs](https://docs.anthropic.com/)
- BullMQ: [Delayed jobs](https://docs.bullmq.io/guide/jobs/delayed), [Retries](https://docs.bullmq.io/guide/retrying-failing-jobs), [Job schedulers](https://docs.bullmq.io/guide/jobs/repeatable)
- Security and framework: [Next.js environment variables](https://nextjs.org/docs/app/guides/environment-variables), [Next.js data security](https://nextjs.org/docs/app/guides/data-security), [Auth.js session strategies](https://authjs.dev/concepts/session-strategies), [OWASP Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html), [OWASP Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

## Important Product Decisions

- X scheduling is app-side. Normal X API v2 post creation uses `POST /2/tweets`; the public self-serve endpoint does not expose a general `scheduled_at` field. X scheduled tweet functionality is documented in the Ads API area, so PostPilot X stores schedules in PostgreSQL and BullMQ publishes when due.
- Text posting is implemented. Image upload has a clean adapter path and API method, but production media support depends on account tier and verified credentials. Video upload is documented and intentionally disabled until the account's upload flow is verified.
- OpenAI uses the Responses API and JSON schema structured outputs, defaulting to `gpt-5.5` unless `OPENAI_MODEL` is set.
- Anthropic uses the Messages API, defaulting to `claude-opus-4-8` unless `ANTHROPIC_MODEL` is set.
- Codex / ChatGPT OAuth is an experimental provider shell only. It does not call browser cookies, scraped ChatGPT tokens, private endpoints, or undocumented APIs.
- Auth uses Credentials + JWT sessions for this local MVP because Auth.js Credentials flows require JWT session strategy. App data is still user-scoped in PostgreSQL, and Auth.js database models are present for future OAuth providers.

## Prerequisites

- Node.js 22+
- npm
- Docker Desktop or another PostgreSQL and Redis source

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create environment file:

```bash
cp .env.example .env.local
```

3. Generate local secrets and place them in `.env.local`:

```bash
openssl rand -base64 32
openssl rand -base64 32
```

Use one value for `AUTH_SECRET` and one for `APP_ENCRYPTION_KEY`.

4. Start PostgreSQL and Redis:

```bash
docker compose up -d
```

5. Generate Prisma client and run migrations:

```bash
npm run db:generate
npm run db:migrate
```

6. Seed a demo user:

```bash
npm run seed
```

Demo login:

- Email: `demo@postpilot.local`
- Password: `postpilot`

7. Start the app and publishing worker:

```bash
npm run dev
```

This starts both Next.js and the BullMQ worker. If you only want the web app without scheduled publishing, use:

```bash
npm run dev:web
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

```env
DATABASE_URL=
AUTH_SECRET=
AUTH_URL=
APP_ENCRYPTION_KEY=
REDIS_URL=

AI_PROVIDER=mock
OPENAI_API_KEY=
OPENAI_MODEL=gpt-5.5
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-opus-4-8

X_CLIENT_ID=
X_CLIENT_SECRET=
X_CALLBACK_URL=
X_WEBHOOK_URL=
X_CONSUMER_SECRET=
X_OAUTH_SCOPES="tweet.read tweet.write users.read offline.access"
X_MOCK_POSTING=true
X_MAX_POST_CHARS=280
```

No browser-exposed `NEXT_PUBLIC_` key is used for AI or X credentials.

## X Development Setup

1. Create an app in the X developer portal.
2. Configure OAuth 2.0 Authorization Code with PKCE.
3. Use a callback URL matching `X_CALLBACK_URL`, for example:

```text
http://localhost:3000/api/integrations/x/callback
```

If X rejects `localhost` in the authorization screen, use one HTTPS tunnel origin for the whole OAuth flow:

```env
AUTH_URL="https://your-ngrok-host.ngrok-free.dev"
X_CALLBACK_URL="https://your-ngrok-host.ngrok-free.dev/api/integrations/x/callback"
X_WEBHOOK_URL="https://your-ngrok-host.ngrok-free.dev/api/integrations/x/webhook"
```

Then open the app from the ngrok URL before clicking Connect X. Do not start OAuth from `localhost` if the callback is on ngrok, because the OAuth state cookies are host-specific.

4. In User authentication settings, use:

```text
App permissions: Read and write
Type of App: Web App, Automated App or Bot
Website URL: http://localhost:3000
```

5. Configure scopes:

```text
tweet.read tweet.write users.read offline.access
```

Keep `tweet.write` if you want the app to publish posts. Keep `offline.access` if you want scheduled posts to publish after the short-lived X access token expires.

6. Set `X_MOCK_POSTING=false` only when credentials and account access are ready.

## Testing Without External APIs

- Leave `AI_PROVIDER=mock` or save the Mock provider in AI Provider Settings.
- Leave `X_MOCK_POSTING=true` to simulate posting and produce mock X URLs.
- Use the UI flow: register/sign in, save brand voice, create an input, generate drafts, score, approve, schedule, then let the worker publish when due.
- In development, `npm run dev` starts both the app and worker. Scheduled posts will not publish from `npm run dev:web` unless `npm run worker` is running in another terminal.

## Scripts

```bash
npm run dev
npm run dev:web
npm run worker
npm run db:generate
npm run db:migrate
npm run seed
npm run lint
npm run typecheck
npm test
npm run build
```

## App Pages

- Dashboard
- Input Inbox
- New Input
- Multi-post composition workspace
- Drafts
- Draft and thread editor
- Campaigns and campaign schedule board
- Scheduled Posts
- Posted Posts
- Trends
- Brand Voice Settings
- Integrations
- AI Provider Settings
- Logs / Job History

## Key API Routes

- `/api/content-inputs`
- `/api/media`
- `/api/ai/generate`
- `/api/ai/thread`
- `/api/ai/rewrite`
- `/api/ai/score`
- `/api/compositions/:id`
- `/api/compositions/:id/blocks`
- `/api/compositions/:id/transform`
- `/api/compositions/:id/save`
- `/api/drafts/:id`
- `/api/drafts/:id/approve`
- `/api/drafts/:id/thread`
- `/api/scheduled-posts`
- `/api/scheduled-posts/:id/cancel`
- `/api/scheduled-posts/:id/move`
- `/api/scheduled-posts/:id/retry`
- `/api/campaigns`
- `/api/campaigns/:id`
- `/api/campaigns/:id/activate`
- `/api/campaigns/:id/pause`
- `/api/campaigns/:id/archive`
- `/api/campaigns/:id/board`
- `/api/publish-now`
- `/api/calendar`
- `/api/trends`
- `/api/trends/generate`
- `/api/integrations/x/connect`
- `/api/integrations/x/callback`
- `/api/integrations/x/disconnect`
- `/api/integrations/x/status`
- `/api/ai-providers`
- `/api/brand-profile`
- `/api/logs`

