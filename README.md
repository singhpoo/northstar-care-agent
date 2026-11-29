# Northstar Care

A small customer service agent built with the OpenAI Agents SDK and connected to [Signal](https://signal-observability.vercel.app/). It looks up orders, checks returns, prepares refund drafts for human approval, and creates local handoff tickets.

The shop, orders, customer prompts, and tickets are fictional test data. Normal runs use the actual OpenAI API. Captured model outputs, elapsed times, token usage, tool results, and failures come from execution; no cost is guessed from tokens. No money is moved and no messages are sent to an external support team.

## Run

Use Node 22 or later. Provide `OPENAI_API_KEY` in the server process environment; the key is never sent to the browser or committed. `OPENAI_MODEL` is optional and defaults to `gpt-6-luna`.

```sh
npm ci
npm start
```

Open [Northstar Care](http://127.0.0.1:4174/). Try `Where is my order NS-1001?` or select an order prompt. Conversations retain context for up to ten turns. The developer panel shows the captured outcome, execution result, timing, tokens, and tool steps. Download captured runs at any time.

```sh
npm run chat -- --message 'Please refund my beanie from order NS-1004. It does not fit.'
npm run scenarios -- --version v1
npm run scenarios -- --version v2
```

Each scenario command runs six actual API conversations and checks the required tool calls and outcomes. It exits nonzero on a behavioral or API failure. The `lookup-outage` case deliberately injects one order-service timeout. Version v1 escalates it; v2 retries this read-only lookup once. These are candidate behaviors until the live scenario checks pass.

## Connect to Signal

Start Signal locally from its [repository](https://github.com/singhpoo/signal-observability) with `npm run dev`, then use **Open in Signal** in this app. Alternatively, open Signal → **Data sources** and preview:

```text
http://127.0.0.1:4174/api/signal
```

Signal previews the agent identity, environment, capture count, and setup failures before you connect. **Connect and keep fresh** reads new runs while Signal is open, applies the browser’s collection policies, and deduplicates supplied run IDs. No API key belongs in the feed URL. The feed allows the local Signal origin and the published Signal origin. If your browser restricts a hosted page’s access to localhost, use local Signal or download the capture and import the file.

Ask Signal:

- “Why is Northstar Care failing?”
- “How many customer requests did Northstar Care resolve?”
- “Show escalated conversations”
- “Which tools failed?”
- “Compare agent versions”

Execution success is separate from customer outcome. A completed execution can still need a human or refund approval. Informational answers are agent-reported; handoffs, missing-order results, and refund drafts are grounded in application events. None is a customer satisfaction score.

## Verification status

On November 29, 2026, the existing API key returned HTTP 429 with **no credits remaining**, including when checked with `gpt-6-luna`. Two genuine failed executions are retained in [captures/access-check.json](captures/access-check.json) and were connected to Signal through the browser. Their customer outcomes and token usage remain unknown. Successful live model/tool scenarios have not been verified yet; fund the API project before running the scenario commands.

`npm test` covers refund policy enforcement, no-money-moved guarantees, recorder behavior, the actual SDK loop with explicitly synthetic model fixtures, retry visibility, outcome validation, the local server, CORS, and request validation. Synthetic test-model runs use temporary logs and never enter the real capture feed. `npm run check` validates module syntax. `/health` checks server readiness and credential presence; it does not establish API billing or model availability.

## Data and boundaries

- Completed runs append to ignored `logs/runs.jsonl`; the latest 2,000 are exposed by the local feed. Requests are serialized. The server listens only on loopback and is intended for local development.
- Session state and test tickets are local and temporary. This is not connected to a real order, payment, or CRM system.
- Refund drafts require human review; out-of-policy drafts are rejected in code. A claimed handoff or approval without a supporting application event fails outcome validation.
- Provider response storage is disabled. Default SDK trace export is disabled; the application-owned Signal recorder captures the supplied conversation and measured execution steps.
- Tests can inject a `Model` implementation through `runSupport`’s developer-only `modelAdapter` option. Such runs are explicitly marked synthetic. The HTTP app never exposes that option or falls back to a synthetic model.

SDK references: [quickstart](https://openai.github.io/openai-agents-js/guides/quickstart/), [tools](https://openai.github.io/openai-agents-js/guides/tools/), [results](https://openai.github.io/openai-agents-js/guides/results/).
