import { createServer } from "node:http";
import { expect, test } from "@playwright/test";

const upstream = createServer(async (request, response) => {
  let body = "";
  for await (const chunk of request) body += String(chunk);

  response.setHeader("Content-Type", "application/json");
  response.setHeader("X-Request-Id", "transport-smoke");
  if (request.url === "/api/auth/transport") {
    response.setHeader("Set-Cookie", [
      "phase1c_transport=example; Path=/; HttpOnly; SameSite=Lax",
      "phase1c_transport_extra=second; Path=/; HttpOnly; SameSite=Lax",
    ]);
  }

  response.writeHead(202).end(JSON.stringify({
    method: request.method,
    path: request.url,
    origin: request.headers.origin,
    requestId: request.headers["x-request-id"],
    cookie: request.headers.cookie,
    body,
  }));
});

test.beforeAll(async () => {
  await new Promise<void>((resolve, reject) => {
    upstream.once("error", reject).listen(4101, "127.0.0.1", resolve);
  });
});

test.afterAll(async () => {
  if (upstream.listening) {
    await new Promise<void>((resolve, reject) => {
      upstream.close((error) => error ? reject(error) : resolve());
    });
  }
});

test("same-origin proxy forwards transport and keeps host-only cookies on the admin host", async ({ context, page }) => {
  await page.goto("/");
  const received = await page.evaluate(async () => {
    await fetch("/api/auth/transport");
    const response = await fetch("/api/v1/admin/transport?example=one", {
      method: "POST",
      headers: { "content-type": "application/json", "x-request-id": "browser-smoke" },
      body: JSON.stringify({ transport: true }),
    });

    return {
      status: response.status,
      requestId: response.headers.get("x-request-id"),
      body: await response.json(),
      visibleCookies: document.cookie,
      publicStatus: (await fetch("/api/v1/public/transport")).status,
    };
  });

  expect(received).toEqual({
    status: 202,
    requestId: "transport-smoke",
    body: {
      method: "POST",
      path: "/api/v1/admin/transport?example=one",
      origin: new URL(page.url()).origin,
      requestId: "browser-smoke",
      cookie: expect.stringContaining("phase1c_transport=example"),
      body: '{"transport":true}',
    },
    visibleCookies: "",
    publicStatus: 404,
  });
  expect(received.body.cookie).toContain("phase1c_transport_extra=second");
  expect(await context.cookies("http://shop.localhost:3000")).toEqual([]);
});
