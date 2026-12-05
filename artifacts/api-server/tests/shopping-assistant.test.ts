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
        assert.match(body.messages[0].content, /399.9/);
        assert.match(body.messages[0].content, /iphone-16-pro/);
        assert.match(body.messages[0].content, /iphone-18-pro-max/);
        assert.match(body.messages[0].content, /iphone-duo/);
        assert.match(body.messages[0].content, /Apple-products-only/);
        assert.match(body.messages[0].content, /apple-watch-ultra-4/);
        assert.match(body.messages[0].content, /airpods-max-2/);
        assert.doesNotMatch(body.messages[0].content, /sourceUrl|apple\.com\/v\/iphone/);
        assert.equal(body.messages.at(-1).content, input.messages[0].content);
        return Response.json({ choices: [{ message: { content: JSON.stringify({ reply: "399.900 KWD", productIds: ["iphone-16-pro", "invented-product", "iphone-16-pro"] }) } }] });
      };
      const answer = await askShoppingAssistant(input);
      assert.deepEqual(answer, { reply: "399.900 KWD", productIds: ["iphone-16-pro"] });
    });
    await suite.test("rejects malformed provider answers", async () => {
      globalThis.fetch = async () => Response.json({ choices: [{ message: { content: "<b>not JSON</b>" } }] });
      await assert.rejects(askShoppingAssistant(input), error => error instanceof AssistantError && error.status === 502);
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
