import { beforeAll, describe, expect, it } from "vitest";
import { Hono } from "hono";
import { authRoutes } from "../routes/auth.routes.js";
import { errorHandler } from "../middleware/error-handler.js";

describe("Auth flow integration", () => {
  let app: Hono;

  beforeAll(() => {
    process.env.JWT_SECRET =
      "test-secret-key-minimum-32-characters-long-for-security";

    app = new Hono();
    app.onError(errorHandler);
    app.route("/auth", authRoutes);
  });

  it("should allow login then refresh access token", async () => {
    const loginRes = await app.request("/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: "demo",
        password: "password",
      }),
    });

    expect(loginRes.status).toBe(200);
    const loginBody = await loginRes.json();
    expect(loginBody).toHaveProperty("accessToken");
    expect(loginBody).toHaveProperty("expiresIn");

    const setCookie = loginRes.headers.get("set-cookie");
    expect(setCookie).toBeTruthy();

    const refreshToken = setCookie!.split(";")[0].split("=")[1];

    const refreshRes = await app.request("/auth/refresh", {
      method: "POST",
      headers: {
        Cookie: `refreshToken=${refreshToken}`,
      },
    });

    expect(refreshRes.status).toBe(200);
    const refreshBody = await refreshRes.json();
    expect(refreshBody).toHaveProperty("accessToken");
    expect(refreshBody).toHaveProperty("expiresIn");
  });

  it("should reject login with invalid credentials", async () => {
    const res = await app.request("/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: "demo",
        password: "wrong",
      }),
    });

    expect(res.status).toBe(401);
  });

  it("should reject refresh with invalid token", async () => {
    const res = await app.request("/auth/refresh", {
      method: "POST",
      headers: {
        Cookie: "refreshToken=invalid-token",
      },
    });

    expect(res.status).toBe(401);
  });
});
