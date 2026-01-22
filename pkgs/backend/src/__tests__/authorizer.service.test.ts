import { describe, it, expect, beforeAll } from "vitest";
import { SignJWT } from "jose";
import { AuthorizerService } from "../services/authorizer.service.js";

describe("AuthorizerService", () => {
  const jwtSecret = "test-secret-key-minimum-32-characters-long-for-security";

  beforeAll(() => {
    process.env.JWT_SECRET = jwtSecret;
  });

  const createAccessToken = async ({
    expiresInSeconds,
  }: {
    expiresInSeconds: number;
  }) => {
    const now = Math.floor(Date.now() / 1000);
    const secret = new TextEncoder().encode(jwtSecret);

    return new SignJWT({
      sub: "user-demo-001",
      username: "demo",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(now)
      .setExpirationTime(now + expiresInSeconds)
      .sign(secret);
  };

  it("should allow valid access token and provide user context", async () => {
    const service = new AuthorizerService();
    const token = await createAccessToken({ expiresInSeconds: 60 });

    const result = await service.validateAccessToken({ token });

    expect(result.status).toBe("Allow");
    if (result.status === "Allow") {
      expect(result.principalId).toBe("user-demo-001");
      expect(result.context).toEqual({
        userId: "user-demo-001",
        username: "demo",
      });
      expect(result.payload).toMatchObject({
        sub: "user-demo-001",
        username: "demo",
      });
      expect(typeof result.payload.exp).toBe("number");
      expect(typeof result.payload.iat).toBe("number");
    }
  });

  it("should deny expired tokens", async () => {
    const service = new AuthorizerService();
    const token = await createAccessToken({ expiresInSeconds: -1 });

    const result = await service.validateAccessToken({ token });

    expect(result).toEqual({
      status: "Deny",
      reason: "TokenExpired",
    });
  });

  it("should deny invalid tokens", async () => {
    const service = new AuthorizerService();

    const result = await service.validateAccessToken({
      token: "invalid-token",
    });

    expect(result).toEqual({
      status: "Deny",
      reason: "TokenInvalid",
    });
  });
});
