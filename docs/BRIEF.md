# Northstar Care and Signal

Confirmed: Signal is a static browser app with a central chat, imports, evidence panels, local alerts, workbooks, coverage, and collection policies. Its analyst is deterministic. Its live URL is https://signal-observability.vercel.app/ and source is https://github.com/singhpoo/signal-observability. The user authorized reusing the existing environment API key, building a customer service agent, onboarding it to Signal, pushing the app to GitHub, and improving Signal through hands-on use as a PM and developer.

Implementation choice: use the existing Node/ES-module convention and OpenAI Agents SDK. The application needs to own the tools, failure injection, and execution records so that Signal can observe actual application behavior. API keys stay in the process environment. Business records and scenario inputs are fictional test data; recorded model outputs, API token usage, durations, and tool calls are actual execution evidence.

Working questions to investigate in Signal: Can a new team connect its agent without understanding trace schemas? Can a PM distinguish a completed execution from a resolved customer request? Can a developer identify a failed tool and verify whether a subsequent version recovered? These are hypotheses to test through the UI, not claims about current usability.

Current direction: the user asked to run without an API key. Local rules and tools are now the default, with the same core shared by Node and the static browser edition. The optional SDK implementation is isolated behind an explicit engine choice. Successful local runs satisfy the keyless workflow; no model behavior is implied by them.
