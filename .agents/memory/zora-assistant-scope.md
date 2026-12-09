---
name: ZORA assistant scope
description: User requirements for the customer shopping assistant and its cost boundary
---

The ZORA customer assistant should answer questions about store products and suggest Apple purchases based on customer needs. The user chose OpenRouter and explicitly requested a free API. It may also give neutral, brand-level comparisons of Apple versus competitors such as Samsung, but must not claim competitors are sold by ZORA.

**Why:** The user asked for product guidance and shopping suggestions using OpenRouter without paid API usage, and later explicitly asked it to compare iPhone versus Samsung and say which is better.

**How to apply:** Keep purchase recommendations grounded in the Apple-only store catalog. Brand-level competitor advice may use general non-time-sensitive trade-offs, but ask for the Samsung model and never guess its current specifications or price. Use only free inference routing and never silently fall back to paid models. Free-provider availability and quotas are not unlimited; show an explicit unavailable/limit message instead of incurring charges.

Update the chat automatically after each question, rather than reloading the whole page.

**Why:** When asked to distinguish stopping refresh, automatic chat updates, and full-page refresh, the user explicitly chose automatic chat updates.

**How to apply:** Keep the conversation visible and append incoming replies in place. Do not interpret requests for chat refresh as permission to reload the storefront.

Currency explanations are an approved AI use alongside Apple product guidance. Ground them in real exchange API results, never fabricated rates or mock customer-facing replies.

**Why:** The user explicitly requested currency analysis through the existing OpenRouter integration while preserving ZORA's design.

**How to apply:** Keep the free-only constraint and server-side credentials for both AI uses. Explain source dates and reference-rate limitations.

Free OpenRouter routing can select reasoning models that return no visible answer when a small output limit is consumed by reasoning.

**Why:** Live currency-analysis checks received successful upstream responses with null message content under a short token allowance.

**How to apply:** OpenRouter counts hidden reasoning against `max_tokens`. Disable optional reasoning for short answers and allow enough output tokens; still reject empty or unverified output rather than substituting a fabricated answer. Count each bounded automatic retry against the shared free-tier request budget.
