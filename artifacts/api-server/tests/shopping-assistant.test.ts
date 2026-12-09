import { test } from "node:test";
import assert from "node:assert/strict";
import { askShoppingAssistant, AssistantError } from "../src/lib/shopping-assistant";
import { products } from "@workspace/catalog";

const input = { language: "en" as const, productId: "iphone-16-pro", messages: [{ role: "user" as const, content: "What is the iPhone price?" }] };

test("ZORA catalog contains only Apple products with official product images", () => {
  assert.equal(new Set(products.map(product => product.id)).size, products.length);
  for (const product of products) {
    assert.ok(product.groups?.includes("Apple Products"), product.id);
    const imageHost = new URL(product.image).hostname;
    assert.ok(imageHost === "www.apple.com" || imageHost === "cdsassets.apple.com" || imageHost === "store.storeimages.cdn-apple.com", product.id);
    assert.ok(product.sourceUrl, product.id);
    assert.equal(product.imageFit, "contain");
  }
  for (const id of ["apple-watch-series-12", "apple-watch-ultra-4", "apple-watch-se-3", "airpods-5", "airpods-5-wireless", "airpods-pro-3", "airpods-max-2"]) {
    assert.ok(products.some(product => product.id === id && product.estimatedPrice), id);
  }
  assert.doesNotMatch(JSON.stringify(products), /Samsung|Sony|Anker|pexels\.com/);
});

test("shopping assistant uses free-only routing and validates provider output", async (suite) => {
  // This process uses a placeholder and a mocked network, never the real credential/provider.
  process.env.zora = "test-placeholder";
  const originalFetch = globalThis.fetch;
  try {
    await suite.test("sends trusted catalog and never requests paid routing", async () => {
      globalThis.fetch = async (_url, options) => {
        const body = JSON.parse(String(options?.body));
        assert.equal(body.model, "openrouter/free");
        assert.equal(body.models, undefined);
        assert.deepEqual(body.provider.max_price, { prompt: 0, completion: 0 });
        assert.deepEqual(body.reasoning, { effort: "none", exclude: true });
        assert.equal(body.max_tokens, 8192);
        assert.match(body.messages[0].content, /399.9/);
        assert.match(body.messages[0].content, /iphone-16-pro/);
        assert.match(body.messages[0].content, /iphone-18-pro-max/);
        assert.match(body.messages[0].content, /iphone-duo/);
        assert.match(body.messages[0].content, /Apple-products-only/);
        assert.match(body.messages[0].content, /brand-level iPhone-versus-Samsung/);
        assert.match(body.messages[0].content, /Samsung is not a ZORA product/);
        assert.match(body.messages[0].content, /specifications/);
        assert.match(body.messages[0].content, /Compare only items present in this catalog/);
        assert.match(body.messages[0].content, /apple-watch-ultra-4/);
        assert.match(body.messages[0].content, /airpods-max-2/);
        assert.doesNotMatch(body.messages[0].content, /sourceUrl|apple\.com\/v\/iphone/);
        assert.equal(body.messages.at(-1).content, input.messages[0].content);
        return Response.json({ choices: [{ message: { content: JSON.stringify({ reply: "399.900 KWD", productIds: ["iphone-16-pro", "invented-product", "iphone-16-pro"] }) } }] });
      };
      const answer = await askShoppingAssistant(input);
      assert.deepEqual(answer, { reply: "399.900 KWD", productIds: [] });
    });
    await suite.test("rejects malformed provider answers", async () => {
      globalThis.fetch = async () => Response.json({ choices: [{ message: { content: "<b>not JSON</b>" } }] });
      await assert.rejects(askShoppingAssistant(input), error => error instanceof AssistantError && error.status === 502);
    });
    await suite.test("retries once when a reasoning response uses all tokens without visible content", async () => {
      let calls = 0;
      globalThis.fetch = async () => {
        calls++;
        return calls === 1
          ? Response.json({ choices: [{ finish_reason: "length", message: { content: null, reasoning: "hidden" } }] })
          : Response.json({ choices: [{ message: { content: JSON.stringify({ reply: "The iPhone uses the listed A18 chip.", productIds: ["iphone-16"] }) } }] });
      };
      const result = await askShoppingAssistant(input);
      assert.equal(calls, 2);
      assert.equal(result.reply, "The iPhone uses the listed A18 chip.");
    });
    await suite.test("retries a transient server error once and accepts text blocks", async () => {
      let calls = 0;
      globalThis.fetch = async () => {
        calls++;
        return calls === 1
          ? new Response("", { status: 503 })
          : Response.json({ choices: [{ message: { content: [{ type: "text", text: JSON.stringify({ reply: "Compare the Apple products in the catalog.", productIds: ["iphone-duo"] }) }] } }] });
      };
      const result = await askShoppingAssistant(input);
      assert.equal(calls, 2);
      assert.equal(result.reply, "Compare the Apple products in the catalog.");
    });
    await suite.test("uses one free-only retry for a fenced JSON answer", async () => {
      let calls = 0;
      globalThis.fetch = async () => {
        calls++;
        return calls === 1
          ? Response.json({ choices: [{ message: { content: "No visible JSON object was returned." } }] })
          : Response.json({ choices: [{ message: { content: `\`\`\`json\n${JSON.stringify({ reply: "This compares Apple options only.", productIds: ["airpods-pro-3"] })}\n\`\`\`` } }] });
      };
      const result = await askShoppingAssistant(input);
      assert.equal(calls, 2);
      assert.deepEqual(result.productIds, []);
    });
    await suite.test("retries comparisons that omit a requested product and removes unrelated product links", async () => {
      const comparison = {
        language: "en" as const,
        messages: [{ role: "user" as const, content: "Compare iPhone Duo and iPhone 18 Pro" }],
      };
      let calls = 0;
      globalThis.fetch = async () => {
        calls++;
        const answer = calls < 3
          ? { reply: "iPhone Duo has a foldable display. Apple Watch Series 12 has health sensors.", productIds: ["iphone-duo", "apple-watch-series-12"] }
          : { reply: "iPhone Duo has a foldable display. iPhone 18 Pro has a 6.3-inch ProMotion display.", productIds: ["iphone-duo", "iphone-18-pro", "apple-watch-series-12"] };
        return Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] });
      };
      const result = await askShoppingAssistant(comparison);
      assert.equal(calls, 3, "an answer that skips a named comparison product gets bounded silent retries");
      assert.deepEqual(result.productIds, ["iphone-duo", "iphone-18-pro"]);
    });
    await suite.test("adds an estimate disclaimer when a free model omits it beside an estimated product price", async () => {
      globalThis.fetch = async () => Response.json({
        choices: [{ message: { content: JSON.stringify({ reply: "AirPods Pro 3 are priced at 77.592 KWD.", productIds: ["airpods-pro-3"] }) } }],
      });
      const result = await askShoppingAssistant({
        language: "en",
        messages: [{ role: "user", content: "What does AirPods Pro 3 cost?" }],
      });
      assert.match(result.reply, /starting prices are estimates, not confirmed Kuwait retail offers/);
      assert.deepEqual(result.productIds, ["airpods-pro-3"]);
    });
    await suite.test("allows the requested iPhone-versus-Samsung advice without treating Samsung as a store product", async () => {
      const comparison = {
        language: "ar" as const,
        messages: [{ role: "user" as const, content: "آيفون ضد سامسونج: شنو الأفضل؟" }],
      };
      globalThis.fetch = async (_url, options) => {
        const body = JSON.parse(String(options?.body));
        assert.match(body.messages[0].content, /no universal winner/);
        assert.match(body.messages[0].content, /Ask which Samsung model/);
        return Response.json({
          choices: [{
            message: {
              content: JSON.stringify({
                reply: "آيفون أنسب إذا تبي تكامل Apple وتجربة iOS، وسامسونج إذا تفضل Android وتخصيص أكبر. ماكو جهاز أفضل للجميع؛ إذا تحدد الموديلين أقارن المواصفات والسعر بدقة.",
                productIds: [],
              }),
            },
          }],
        });
      };
      const result = await askShoppingAssistant(comparison);
      assert.match(result.reply, /آيفون أنسب/);
      assert.match(result.reply, /سامسونج/);
      assert.deepEqual(result.productIds, []);
    });
    await suite.test("returns a rate-limit error with no retry or paid fallback", async () => {
      let calls = 0;
      globalThis.fetch = async () => { calls++; return new Response("provider quota details", { status: 429 }); };
      await assert.rejects(askShoppingAssistant(input), error => error instanceof AssistantError && error.status === 429);
      assert.equal(calls, 1);
    });
    await suite.test("hides credential errors and handles network failure", async () => {
      globalThis.fetch = async () => new Response("sensitive upstream details", { status: 401 });
      await assert.rejects(askShoppingAssistant(input), error => error instanceof AssistantError && error.message === "unavailable");
      globalThis.fetch = async () => { throw new Error("network"); };
      await assert.rejects(askShoppingAssistant(input), error => error instanceof AssistantError && error.status === 503);
    });
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.zora;
  }
});
