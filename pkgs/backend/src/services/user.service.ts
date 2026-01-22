import { createUserRecord, toUserProfile } from "../domain/user-records.js";

const DEMO_USER_RECORD = createUserRecord({
  userId: "user-demo-001",
  username: "demo",
  passwordHash: "hashed-password",
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_100,
});

export class UserService {
  private readonly users = new Map<string, typeof DEMO_USER_RECORD>([
    [DEMO_USER_RECORD.userId, DEMO_USER_RECORD],
  ]);

  getProfile(userId: string) {
    const record = this.users.get(userId);
    if (!record) {
      return null;
    }

    return toUserProfile(record);
  }

  updateProfile(userId: string, payload: { username?: string }) {
    if (payload.username !== undefined && payload.username.trim() === "") {
      return { status: "ValidationError" as const };
    }

    const record = this.users.get(userId);
    if (!record) {
      return { status: "UserNotFound" as const };
    }

    const updated = {
      ...record,
      username: payload.username ?? record.username,
      updatedAt: record.updatedAt + 1,
    };
    this.users.set(userId, updated);

    return { status: "Ok" as const, user: toUserProfile(updated) };
  }
}
