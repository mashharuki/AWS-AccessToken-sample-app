import { Hono } from "hono";
import { beforeAll, describe, expect, it } from "vitest";
import { errorHandler } from "../middleware/error-handler.js";
import { authRoutes } from "../routes/auth.routes.js";
import { userRoutes } from "../routes/user.routes.js";

describe("User API integration", () => {
  let app: Hono;

  const login = async () => {
    const res = await app.request("/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: "demo",
        password: "password",
      }),
    });

    const body = await res.json();
    return {
      status: res.status,
      accessToken: body.accessToken as string,
      csrfToken: body.csrfToken as string | undefined,
    };
  };

  beforeAll(() => {
    process.env.JWT_SECRET =
      "test-secret-key-minimum-32-characters-long-for-security";

    app = new Hono();
    app.onError(errorHandler);
    app.route("/auth", authRoutes);
    app.route("/users", userRoutes);
  });

  it("should allow authorized user to fetch profile", async () => {
    const { status, accessToken } = await login();
    expect(status).toBe(200);

    const res = await app.request("/users/me", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      id: "user-demo-001",
      username: "demo",
    });
  });

  it("should reject user profile request without authorization", async () => {
    const res = await app.request("/users/me");
    expect(res.status).toBe(401);
  });

  it("should reject user profile request with invalid token", async () => {
    const res = await app.request("/users/me", {
      headers: {
        Authorization: "Bearer invalid-token",
      },
    });
    expect(res.status).toBe(401);
  });

  it("should update user profile when csrf token is valid", async () => {
    const { status, accessToken, csrfToken } = await login();
    expect(status).toBe(200);

    const res = await app.request("/users/me", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "x-csrf-token": csrfToken ?? "",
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

  it("should reject update when csrf token is missing", async () => {
    const { status, accessToken } = await login();
    expect(status).toBe(200);

    const res = await app.request("/users/me", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: "demo-updated",
      }),
    });

    expect(res.status).toBe(403);
  });
});
