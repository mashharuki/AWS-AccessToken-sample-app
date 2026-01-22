export type UserRecord = {
  userId: string;
  username: string;
  passwordHash: string;
  createdAt: number;
  updatedAt: number;
};

export type UserProfile = {
  id: string;
  username: string;
};

type UserRecordInput = {
  userId: string;
  username: string;
  passwordHash: string;
  createdAt: number;
  updatedAt: number;
};

const assertNonEmpty = (value: string, name: string) => {
  if (!value) {
    throw new Error(`${name} is required`);
  }
};

const assertPositive = (value: number, name: string) => {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be positive`);
  }
};

export const createUserRecord = (input: UserRecordInput): UserRecord => {
  assertNonEmpty(input.userId, "userId");
  assertNonEmpty(input.username, "username");
  assertNonEmpty(input.passwordHash, "passwordHash");
  assertPositive(input.createdAt, "createdAt");
  assertPositive(input.updatedAt, "updatedAt");

  return {
    userId: input.userId,
    username: input.username,
    passwordHash: input.passwordHash,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  };
};

export const ensureUserRecord = (
  record: UserRecord | null | undefined,
): UserRecord => {
  if (!record) {
    throw new Error("User not found");
  }

  return record;
};

export const toUserProfile = (record: UserRecord): UserProfile => ({
  id: record.userId,
  username: record.username,
});
