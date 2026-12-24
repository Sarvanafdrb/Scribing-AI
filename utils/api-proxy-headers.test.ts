import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyClientIpForwardingHeaders,
  resolveClientIpFromHeaders,
} from "../lib/api-proxy-headers";

describe("api proxy client IP forwarding", () => {
  it("prefers Vercel forwarded-for over later proxy hops", () => {
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.10, 10.0.0.1",
      "x-vercel-forwarded-for": "203.0.113.10",
      "x-real-ip": "10.0.0.1",
    });

    assert.equal(resolveClientIpFromHeaders(headers), "203.0.113.10");
  });

  it("forwards the original X-Forwarded-For chain to Render", () => {
    const incoming = new Headers({
      "x-forwarded-for": "198.51.100.20, 10.1.1.1",
      "x-vercel-forwarded-for": "198.51.100.20",
    });
    const outgoing = new Headers();

    applyClientIpForwardingHeaders(outgoing, incoming);

    assert.equal(outgoing.get("x-forwarded-for"), "198.51.100.20, 10.1.1.1");
    assert.equal(outgoing.get("x-real-ip"), "198.51.100.20");
    assert.equal(outgoing.get("x-client-ip"), "198.51.100.20");
    assert.equal(outgoing.get("x-vercel-forwarded-for"), "198.51.100.20");
  });

  it("does not invent an IP when none is present", () => {
    const outgoing = new Headers();
    applyClientIpForwardingHeaders(outgoing, new Headers());
    assert.equal(outgoing.get("x-forwarded-for"), null);
    assert.equal(outgoing.get("x-real-ip"), null);
    assert.equal(outgoing.get("x-client-ip"), null);
  });

  it("ignores a browser-supplied X-Client-IP when Vercel provides the client address", () => {
    const headers = new Headers({
      "x-client-ip": "198.51.100.99",
      "x-vercel-forwarded-for": "203.0.113.25",
      "x-forwarded-for": "203.0.113.25, 10.0.0.1",
    });

    assert.equal(resolveClientIpFromHeaders(headers), "203.0.113.25");
  });
});
