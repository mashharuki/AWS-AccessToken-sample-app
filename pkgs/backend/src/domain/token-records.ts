export type SessionRecord = {
  sessionId: string;
  userId: string;
  issuedAt: number;
  expiresAt: number;
  revokedAt?: number;
};

export type RefreshTokenRecord = {
  tokenId: string;
  userId: string;
  issuedAt: number;
  expiresAt: number;
  revokedAt?: number;
};

export type CsrfTokenRecord = {
  csrfTokenId: string;
  sessionId: string;
  issuedAt: number;
  expiresAt: number;
};

type SessionRecordInput = {
  sessionId: string;
  userId: string;
  issuedAt: number;
  ttlSeconds: number;
};

type RefreshTokenRecordInput = {
  tokenId: string;
  userId: string;
  issuedAt: number;
  ttlSeconds: number;
};

type CsrfTokenRecordInput = {
  csrfTokenId: string;
  sessionId: string;
  issuedAt: number;
  ttlSeconds: number;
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

const computeExpiresAt = (issuedAt: number, ttlSeconds: number) => {
  assertPositive(issuedAt, "issuedAt");
  assertPositive(ttlSeconds, "ttlSeconds");
  return issuedAt + ttlSeconds;
};

export const createSessionRecord = (
  input: SessionRecordInput,
): SessionRecord => {
  assertNonEmpty(input.sessionId, "sessionId");
  assertNonEmpty(input.userId, "userId");

  return {
    sessionId: input.sessionId,
    userId: input.userId,
    issuedAt: input.issuedAt,
    expiresAt: computeExpiresAt(input.issuedAt, input.ttlSeconds),
  };
};

export const createRefreshTokenRecord = (
  input: RefreshTokenRecordInput,
): RefreshTokenRecord => {
  assertNonEmpty(input.tokenId, "tokenId");
  assertNonEmpty(input.userId, "userId");

  return {
    tokenId: input.tokenId,
    userId: input.userId,
    issuedAt: input.issuedAt,
    expiresAt: computeExpiresAt(input.issuedAt, input.ttlSeconds),
  };
};

export const createCsrfTokenRecord = (
  input: CsrfTokenRecordInput,
): CsrfTokenRecord => {
  assertNonEmpty(input.csrfTokenId, "csrfTokenId");
  assertNonEmpty(input.sessionId, "sessionId");

  return {
    csrfTokenId: input.csrfTokenId,
    sessionId: input.sessionId,
    issuedAt: input.issuedAt,
    expiresAt: computeExpiresAt(input.issuedAt, input.ttlSeconds),
  };
};

export const revokeSessionRecord = (
  record: SessionRecord,
  revokedAt: number,
): SessionRecord => {
  assertPositive(revokedAt, "revokedAt");
  return { ...record, revokedAt };
};

export const revokeRefreshTokenRecord = (
  record: RefreshTokenRecord,
  revokedAt: number,
): RefreshTokenRecord => {
  assertPositive(revokedAt, "revokedAt");
  return { ...record, revokedAt };
};

export const isExpired = (
  record: { expiresAt: number; revokedAt?: number },
  nowEpochSeconds: number,
): boolean => {
  if (record.revokedAt !== undefined) {
    return true;
  }

  return nowEpochSeconds >= record.expiresAt;
};
