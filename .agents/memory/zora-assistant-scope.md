---
name: ZORA assistant scope
description: User requirements for the customer shopping assistant and its cost boundary
---

The ZORA customer assistant should answer questions about store products and suggest purchases based on customer needs. The user chose OpenRouter and explicitly requested a free API.

**Why:** The user asked for product guidance and shopping suggestions using OpenRouter without paid API usage.

**How to apply:** Keep recommendations grounded in the store catalog. Use only free inference routing and never silently fall back to paid models. Free-provider availability and quotas are not unlimited; show an explicit unavailable/limit message instead of incurring charges.

Update the chat automatically after each question, rather than reloading the whole page.

**Why:** When asked to distinguish stopping refresh, automatic chat updates, and full-page refresh, the user explicitly chose automatic chat updates.

**How to apply:** Keep the conversation visible and append incoming replies in place. Do not interpret requests for chat refresh as permission to reload the storefront.
