import { describe, it, expect } from "vitest";
import {
  createSessionRecord,
  createRefreshTokenRecord,
  createCsrfTokenRecord,
  revokeSessionRecord,
  revokeRefreshTokenRecord,
  isExpired,
} from "../domain/token-records.js";

describe("token records", () => {
  it("should create a session record with computed expiry", () => {
    const issuedAt = 1_700_000_000;
    const ttlSeconds = 3_600;
    const record = createSessionRecord({
      sessionId: "session-001",
      userId: "user-001",
      issuedAt,
      ttlSeconds,
    });

    expect(record.expiresAt).toBe(issuedAt + ttlSeconds);
    expect(record.revokedAt).toBeUndefined();
  });

  it("should create a refresh token record with computed expiry", () => {
    const issuedAt = 1_700_000_000;
    const ttlSeconds = 7 * 24 * 60 * 60;
    const record = createRefreshTokenRecord({
      tokenId: "refresh-001",
      userId: "user-001",
      issuedAt,
      ttlSeconds,
    });

    expect(record.expiresAt).toBe(issuedAt + ttlSeconds);
    expect(record.revokedAt).toBeUndefined();
  });

  it("should create a csrf token record with computed expiry", () => {
    const issuedAt = 1_700_000_000;
    const ttlSeconds = 900;
    const record = createCsrfTokenRecord({
      csrfTokenId: "csrf-001",
      sessionId: "session-001",
      issuedAt,
      ttlSeconds,
    });

    expect(record.expiresAt).toBe(issuedAt + ttlSeconds);
  });

  it("should detect expired records", () => {
    const issuedAt = 1_700_000_000;
    const ttlSeconds = 60;
    const record = createSessionRecord({
      sessionId: "session-002",
      userId: "user-002",
      issuedAt,
      ttlSeconds,
    });

    expect(isExpired(record, issuedAt + 59)).toBe(false);
    expect(isExpired(record, issuedAt + 60)).toBe(true);
  });

  it("should mark session records as revoked", () => {
    const issuedAt = 1_700_000_000;
    const record = createSessionRecord({
      sessionId: "session-004",
      userId: "user-004",
      issuedAt,
      ttlSeconds: 3_600,
    });

    const revoked = revokeSessionRecord(record, issuedAt + 120);

    expect(revoked.revokedAt).toBe(issuedAt + 120);
    expect(isExpired(revoked, issuedAt + 120)).toBe(true);
  });

  it("should mark refresh tokens as revoked", () => {
    const issuedAt = 1_700_000_000;
    const record = createRefreshTokenRecord({
      tokenId: "refresh-002",
      userId: "user-005",
      issuedAt,
      ttlSeconds: 3_600,
    });

    const revoked = revokeRefreshTokenRecord(record, issuedAt + 300);

    expect(revoked.revokedAt).toBe(issuedAt + 300);
    expect(isExpired(revoked, issuedAt + 300)).toBe(true);
  });

  it("should reject non-positive revoke timestamps", () => {
    const issuedAt = 1_700_000_000;
    const record = createRefreshTokenRecord({
      tokenId: "refresh-003",
      userId: "user-006",
      issuedAt,
      ttlSeconds: 3_600,
    });

    expect(() => revokeRefreshTokenRecord(record, 0)).toThrow(
      "revokedAt must be positive",
    );
  });

  it("should reject invalid ttl values", () => {
    expect(() =>
      createSessionRecord({
        sessionId: "session-003",
        userId: "user-003",
        issuedAt: 1_700_000_000,
        ttlSeconds: 0,
      }),
    ).toThrow("ttlSeconds must be positive");
  });

  it("should reject missing identifiers", () => {
    expect(() =>
      createRefreshTokenRecord({
        tokenId: "",
        userId: "user-004",
        issuedAt: 1_700_000_000,
        ttlSeconds: 60,
      }),
    ).toThrow("tokenId is required");
  });
});
