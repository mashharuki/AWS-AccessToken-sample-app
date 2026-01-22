import { describe, it, expect } from "vitest";
import {
  createUserRecord,
  ensureUserRecord,
  toUserProfile,
} from "../domain/user-records.js";

describe("user records", () => {
  it("should create a user record with required fields", () => {
    const record = createUserRecord({
      userId: "user-001",
      username: "demo",
      passwordHash: "hashed-password",
      createdAt: 1_700_000_000,
      updatedAt: 1_700_000_100,
    });

    expect(record).toEqual({
      userId: "user-001",
      username: "demo",
      passwordHash: "hashed-password",
      createdAt: 1_700_000_000,
      updatedAt: 1_700_000_100,
    });
  });

  it("should expose only public fields in the profile", () => {
    const record = createUserRecord({
      userId: "user-002",
      username: "demo2",
      passwordHash: "hashed-password",
      createdAt: 1_700_000_000,
      updatedAt: 1_700_000_100,
    });

    expect(toUserProfile(record)).toEqual({
      id: "user-002",
      username: "demo2",
    });
  });

  it("should reject missing identifiers", () => {
    expect(() =>
      createUserRecord({
        userId: "",
        username: "demo",
        passwordHash: "hashed-password",
        createdAt: 1_700_000_000,
        updatedAt: 1_700_000_100,
      }),
    ).toThrow("userId is required");
  });

  it("should reject non-positive timestamps", () => {
    expect(() =>
      createUserRecord({
        userId: "user-003",
        username: "demo",
        passwordHash: "hashed-password",
        createdAt: 0,
        updatedAt: 1_700_000_100,
      }),
    ).toThrow("createdAt must be positive");
  });

  it("should throw when user record is missing", () => {
    expect(() => ensureUserRecord(null)).toThrow("User not found");
  });
});
