# Northstar Care

[Try Northstar Care](https://signal-observability.vercel.app/care) · [Open Signal](https://signal-observability.vercel.app/)

A keyless customer service agent with local order, return-policy, refund-draft, and handoff tools. It follows a bounded set of rules and keeps conversation context. It uses no language model and makes no model API calls.

The shop, orders, prompts, and tickets are fictional test data. Tool execution, decisions, timings, retries, and outcomes are captured from actual runs. Refunds are drafts for human review; no money moves and no external support message is sent.

## Run without a key

Use Node 22 or later. The default local runtime uses Node built-ins, so it needs no package installation or API credentials.

```sh
npm start
```

Open [Northstar Care](http://127.0.0.1:4174/). Try `Where is my order NS-1001?`, ask about a return, or select **Run 6 sample conversations**. The developer panel shows outcomes, measured timing, tools, and retries. API tokens and cost are marked not applicable.

```sh
npm run chat -- --message 'Please refund my beanie from order NS-1004. It does not fit.'
npm run scenarios -- --version v1
npm run scenarios -- --version v2
```

The scenario commands execute the actual local workflow. They check delivery answers, delayed-order handoffs, return exceptions, refund review, unknown orders, and a deliberately injected lookup timeout. Version v1 hands the timeout to a human; v2 retries the read-only lookup once. A handoff can be a successful execution while the customer request still needs review.

The workflow supports delivery, returns, refund drafts, general return policy, and human-review requests. Unrecognized questions receive a clarification prompt. Follow-ups such as an order number or “Can I return it?” use the captured conversation context.

## Use it in Signal

The browser edition is included in Signal at `/care/`. Locally, open [the browser agent](http://127.0.0.1:4173/care/) after starting Signal with `npm run dev`. The browser edition runs the same core workflow entirely in the page and stores its captures locally. Select **Open in Signal**, preview this browser’s captures, then connect. Future runs appear while the workspace is used. No collector or credential setup is needed.

The standalone Node app has a feed for developers:

```text
http://127.0.0.1:4174/api/signal
```

In Signal → **Data sources**, preview that URL and select **Connect and keep fresh**. Supplied run IDs prevent duplicate records. The selected connection and runtime keep browser, Node, and historical API captures distinct. Collection policies apply to new or updated captures.

Try these Signal questions:

- “How many customer requests did Northstar Care resolve?”
- “Show escalated conversations”
- “Which tools failed?”
- “Compare agent versions”
- “Why is cost missing?”

Reported customer outcomes stay separate from execution success and customer satisfaction. API usage is not applicable to this local runtime; no token count or API cost is invented.

## Verified execution evidence

[captures/local-scenarios.json](captures/local-scenarios.json) contains twelve actual local executions, run with `OPENAI_API_KEY` and `OPENAI_BASE_URL` removed from the process:

- Six scenarios per version, all required checks passed.
- Three answered conversations, five handoffs, two requests for information, and two refund drafts awaiting approval.
- Twenty-four tool attempts, including two deliberately injected failed attempts.
- The v2 timeout case recovered through a second lookup attempt; the v1 case created a handoff.
- No model calls. Timings are measured; API tokens and API cost do not apply.

The earlier [API access check](captures/access-check.json) remains as historical evidence. It is separate from the default local feed and is not a requirement for running this app.

## Browser export and checks

```sh
node scripts/export-static.mjs /path/to/signal/dist/care
```

The export copies the public assets and sets their browser base path to `/care/`. This keeps the agent’s scripts, styles, and Signal link working when a host serves the directory at `/care`. For a different mount point, pass its site path as the argument after the destination directory. Signal and the browser agent share captures on the same origin. The standalone Node app uses its HTTP feed.

For the full test suite, install its SDK test dependencies with `npm ci`, then run `npm test` and `npm run check`. Tests exercise the local workflows with network access forbidden, context retention, policy enforcement, recorder behavior, the local server, CORS, and request validation. Optional SDK-loop tests use explicitly synthetic model fixtures and temporary logs; they make no paid model calls.

`/health` reports server readiness and that the default runtime needs no API key. The server listens only on loopback. Captures append to ignored `logs/local-runs.jsonl`; its feed exposes the latest 2,000. Browser captures remain in that browser until exported or removed.

## Optional model-backed extension

An OpenAI Agents SDK implementation is retained in `agent.mjs`. It is loaded only when explicitly selected with `--engine openai` after installing dependencies and configuring a funded API key. The default local and browser workflows do not load or call it.

```sh
npm run chat -- --engine openai --message 'Where is my order NS-1001?'
```

Its logs use a separate file. No successful model-backed run is claimed; the earlier key returned an API credit-exhaustion error. This optional path is unnecessary for the keyless agent and Signal onboarding.
