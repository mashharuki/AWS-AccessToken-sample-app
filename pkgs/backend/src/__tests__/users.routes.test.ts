import { Hono } from "hono";
import { SignJWT } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { userRoutes } from "../routes/user.routes.js";

describe("GET /users/me", () => {
  const jwtSecret = "test-secret-key-minimum-32-characters-long-for-security";

  beforeAll(() => {
    process.env.JWT_SECRET = jwtSecret;
  });

  const createAccessToken = async (
    userId: string,
    username: string,
    sessionId = "session-demo",
  ) => {
    const now = Math.floor(Date.now() / 1000);
    const secret = new TextEncoder().encode(jwtSecret);

    return new SignJWT({
      sub: userId,
      username,
      sid: sessionId,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(now)
      .setExpirationTime(now + 60)
      .sign(secret);
  };

  it("should return user profile for authorized request", async () => {
    const app = new Hono();
    app.route("/users", userRoutes);

    const token = await createAccessToken("user-demo-001", "demo");
    const res = await app.request("/users/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      id: "user-demo-001",
      username: "demo",
    });
    expect(body.passwordHash).toBeUndefined();
  });

  it("should return 404 when user is not found", async () => {
    const app = new Hono();
    app.route("/users", userRoutes);

    const token = await createAccessToken("user-unknown", "ghost");
    const res = await app.request("/users/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body).toEqual({ error: "User not found" });
  });

  it("should update user profile when csrf token is valid", async () => {
    const app = new Hono();
    app.route("/users", userRoutes);

    const token = await createAccessToken("user-demo-001", "demo");
    const res = await app.request("/users/me", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "x-csrf-token": "csrf-demo-token",
      },
      body: JSON.stringify({
        username: "demo-updated",
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      id: "user-demo-001",
      username: "demo-updated",
    });
  });

  it("should return 403 when csrf token is missing", async () => {
    const app = new Hono();
    app.route("/users", userRoutes);

    const token = await createAccessToken("user-demo-001", "demo");
    const res = await app.request("/users/me", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: "demo-updated",
      }),
    });

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body).toEqual({ error: "Invalid CSRF token" });
  });

  it("should return 403 when csrf token is invalid", async () => {
    const app = new Hono();
    app.route("/users", userRoutes);

    const token = await createAccessToken("user-demo-001", "demo");
    const res = await app.request("/users/me", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "x-csrf-token": "csrf-wrong-token",
      },
      body: JSON.stringify({
        username: "demo-updated",
      }),
    });

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body).toEqual({ error: "Invalid CSRF token" });
  });

  it("should return 400 when update payload is invalid", async () => {
    const app = new Hono();
    app.route("/users", userRoutes);

    const token = await createAccessToken("user-demo-001", "demo");
    const res = await app.request("/users/me", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "x-csrf-token": "csrf-demo-token",
      },
      body: JSON.stringify({
        username: "",
      }),
    });

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toEqual({ error: "Invalid user update payload" });
  });
});
