import { GetCommand, PutCommand, QueryCommand, TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import bcrypt from "bcryptjs";
import { errors as joseErrors, jwtVerify, SignJWT } from "jose";
import { randomUUID } from "node:crypto";
import { createCsrfTokenRecord, createRefreshTokenRecord, createSessionRecord, isExpired, type RefreshTokenRecord, revokeRefreshTokenRecord } from "../domain/token-records.js";
import { createUserRecord } from "../domain/user-records.js";
import { docClient } from "../lib/dynamodb.js";
import {
  AuthenticationError,
  InvalidTokenError,
  type JWTPayload,
  type LoginResult,
  type RefreshResult,
  TokenExpiredError,
} from "../types/auth.types.js";

const USERS_TABLE = process.env.USERS_TABLE;
const USERS_USERNAME_INDEX = "username-index";
const SESSIONS_TABLE = process.env.SESSIONS_TABLE;
const REFRESH_TOKENS_TABLE = process.env.REFRESH_TOKENS_TABLE;
const CSRF_TOKENS_TABLE = process.env.CSRF_TOKENS_TABLE;

const ensureEnv = (value: string | undefined, name: string) => {
  if (!value) {
    throw new Error(`${name} environment variable is required`);
  }
  return value;
};

export class AuthService {
  private readonly secret: Uint8Array;
  private readonly ACCESS_TOKEN_EXPIRY = 15 * 60; // 15 minutes in seconds
  private readonly REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60; // 7 days in seconds

  /**
   * コンストラクター
   */
  constructor() {
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET environment variable is required");
    }

    if (jwtSecret.length < 32) {
      throw new Error("JWT_SECRET must be at least 32 characters long");
    }

    this.secret = new TextEncoder().encode(jwtSecret);

    ensureEnv(USERS_TABLE, "USERS_TABLE");
    ensureEnv(SESSIONS_TABLE, "SESSIONS_TABLE");
    ensureEnv(REFRESH_TOKENS_TABLE, "REFRESH_TOKENS_TABLE");
    ensureEnv(CSRF_TOKENS_TABLE, "CSRF_TOKENS_TABLE");
  }

  private async getUserByUsername(username: string) {
    const result = await docClient.send(
      new QueryCommand({
        TableName: ensureEnv(USERS_TABLE, "USERS_TABLE"),
        IndexName: USERS_USERNAME_INDEX,
        KeyConditionExpression: "#username = :username",
        ExpressionAttributeNames: {
          "#username": "username",
        },
        ExpressionAttributeValues: {
          ":username": username,
        },
        Limit: 1,
      }),
    );

    return result.Items?.[0] ?? null;
  }


  private async issueTokens(user: { userId: string; username: string }) {
    const now = Math.floor(Date.now() / 1000);
    const sessionId = randomUUID();
    const refreshTokenId = randomUUID();
    const csrfTokenId = randomUUID();

    const accessToken = await new SignJWT({
      sub: user.userId,
      username: user.username,
      sid: sessionId,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(now)
      .setExpirationTime(now + this.ACCESS_TOKEN_EXPIRY)
      .sign(this.secret);

    const refreshToken = await new SignJWT({
      sub: user.userId,
      username: user.username,
      sid: sessionId,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(now)
      .setExpirationTime(now + this.REFRESH_TOKEN_EXPIRY)
      .setJti(refreshTokenId)
      .sign(this.secret);

    const sessionRecord = createSessionRecord({
      sessionId,
      userId: user.userId,
      issuedAt: now,
      ttlSeconds: this.REFRESH_TOKEN_EXPIRY,
    });

    const refreshTokenRecord = createRefreshTokenRecord({
      tokenId: refreshTokenId,
      userId: user.userId,
      issuedAt: now,
      ttlSeconds: this.REFRESH_TOKEN_EXPIRY,
    });

    const csrfTokenRecord = createCsrfTokenRecord({
      csrfTokenId: csrfTokenId,
      sessionId,
      issuedAt: now,
      ttlSeconds: this.REFRESH_TOKEN_EXPIRY,
    });

    await docClient.send(
      new PutCommand({
        TableName: ensureEnv(SESSIONS_TABLE, "SESSIONS_TABLE"),
        Item: sessionRecord,
      }),
    );

    await docClient.send(
      new PutCommand({
        TableName: ensureEnv(REFRESH_TOKENS_TABLE, "REFRESH_TOKENS_TABLE"),
        Item: refreshTokenRecord,
      }),
    );

    await docClient.send(
      new PutCommand({
        TableName: ensureEnv(CSRF_TOKENS_TABLE, "CSRF_TOKENS_TABLE"),
        Item: csrfTokenRecord,
      }),
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: this.ACCESS_TOKEN_EXPIRY,
      user: {
        id: user.userId,
        username: user.username,
      },
      csrfToken: csrfTokenId,
    };
  }

  /**
   * login API
   * @param username
   * @param password
   * @returns
   */
  async login(username: string, password: string): Promise<LoginResult> {
    // Validate input
    if (!username || !password) {
      throw new AuthenticationError("Username and password are required");
    }

    const record = await this.getUserByUsername(username);
    if (!record) {
      throw new AuthenticationError("Invalid username or password");
    }

    const isValid = await bcrypt.compare(password, record.passwordHash);
    if (!isValid) {
      throw new AuthenticationError("Invalid username or password");
    }

    return this.issueTokens({ userId: record.userId, username: record.username });
  }

  async signup(username: string, password: string): Promise<LoginResult> {
    if (!username || !password) {
      throw new AuthenticationError("Username and password are required");
    }

    if (password.length < 8) {
      throw new AuthenticationError("Password must be at least 8 characters");
    }

    const now = Math.floor(Date.now() / 1000);
    const userId = randomUUID();
    const passwordHash = await bcrypt.hash(password, 10);

    const record = createUserRecord({
      userId,
      username,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    });

    // Username uniqueness constraint record
    // Using a special userId format to enforce uniqueness via primary key
    const usernameConstraintRecord = {
      userId: `USERNAME#${username}`,
      type: "unique_constraint",
      actualUserId: userId,
      createdAt: now,
    };

    try {
      // Use TransactWriteItems to atomically create both records
      // This prevents race conditions where two concurrent signups with the same username
      // could both pass a read check and create duplicate users
      await docClient.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              // Create the actual user record
              Put: {
                TableName: ensureEnv(USERS_TABLE, "USERS_TABLE"),
                Item: record,
                ConditionExpression: "attribute_not_exists(userId)",
              },
            },
            {
              // Create the username uniqueness constraint record
              Put: {
                TableName: ensureEnv(USERS_TABLE, "USERS_TABLE"),
                Item: usernameConstraintRecord,
                ConditionExpression: "attribute_not_exists(userId)",
              },
            },
          ],
        }),
      );
    } catch (error) {
      if (error instanceof Error && error.name === "TransactionCanceledException") {
        // Transaction was cancelled due to condition check failure
        // This means either the userId already exists (extremely unlikely with UUID)
        // or the username is already taken
        throw new AuthenticationError("Username already exists");
      }
      throw error;
    }

    return this.issueTokens({ userId, username });
  }

  /**
   * リフレッシュトークンから新しいアクセストークンを発行
   * @param refreshToken
   * @returns
   */
  async refresh(refreshToken: string): Promise<RefreshResult> {
    // Validate input
    if (!refreshToken) {
      throw new InvalidTokenError("Refresh token is required");
    }

    try {
      // Verify refresh token
      const { payload } = await jwtVerify(refreshToken, this.secret, {
        algorithms: ["HS256"],
      });

      const tokenId = payload.jti as string | undefined;
      if (!tokenId) {
        throw new InvalidTokenError("Invalid refresh token");
      }

      const recordResult = await docClient.send(
        new GetCommand({
          TableName: ensureEnv(REFRESH_TOKENS_TABLE, "REFRESH_TOKENS_TABLE"),
          Key: {
            tokenId,
            userId: payload.sub as string,
          },
        }),
      );

      const record = recordResult.Item as RefreshTokenRecord | undefined;
      if (!record) {
        throw new InvalidTokenError("Refresh token has been revoked");
      }

      if (isExpired(record, Math.floor(Date.now() / 1000))) {
        throw new TokenExpiredError("Refresh token has expired");
      }

      // Generate new access token
      const now = Math.floor(Date.now() / 1000);

      // 必要なデータを詰めてJWTを再発行
      const accessToken = await new SignJWT({
        sub: payload.sub as string,
        username: payload.username as string,
        sid: payload.sid as string,
      })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt(now)
        .setExpirationTime(now + this.ACCESS_TOKEN_EXPIRY)
        .sign(this.secret);

      console.log("accessToken:", accessToken);

      return {
        accessToken,
        expiresIn: this.ACCESS_TOKEN_EXPIRY,
      };
    } catch (error) {
      if (error instanceof joseErrors.JWTExpired) {
        throw new TokenExpiredError("Refresh token has expired");
      }
      throw new InvalidTokenError("Invalid refresh token");
    }
  }

  /**
   * Logout API
   * @param refreshToken
   */
  async logout(refreshToken: string): Promise<void> {
    if (!refreshToken) {
      throw new InvalidTokenError("Refresh token is required");
    }

    try {
      const { payload } = await jwtVerify(refreshToken, this.secret, {
        algorithms: ["HS256"],
      });

      const tokenId = payload.jti as string | undefined;
      if (!tokenId) {
        throw new InvalidTokenError("Invalid refresh token");
      }

      const now = Math.floor(Date.now() / 1000);
      const existingResult = await docClient.send(
        new GetCommand({
          TableName: ensureEnv(REFRESH_TOKENS_TABLE, "REFRESH_TOKENS_TABLE"),
          Key: {
            tokenId,
            userId: payload.sub as string,
          },
        }),
      );

      const existing = existingResult.Item as RefreshTokenRecord | undefined;
      if (!existing) {
        return;
      }

      const revoked = revokeRefreshTokenRecord(existing, now);
      await docClient.send(
        new PutCommand({
          TableName: ensureEnv(REFRESH_TOKENS_TABLE, "REFRESH_TOKENS_TABLE"),
          Item: revoked,
        }),
      );
    } catch (error) {
      if (error instanceof joseErrors.JWTExpired) {
        throw new TokenExpiredError("Refresh token has expired");
      }
      throw new InvalidTokenError("Invalid refresh token");
    }
  }

  async verifyAccessToken(token: string): Promise<JWTPayload> {
    // Validate input
    if (!token) {
      throw new InvalidTokenError("Access token is required");
    }

    try {
      const { payload } = await jwtVerify(token, this.secret, {
        algorithms: ["HS256"],
      });

      console.log("Verified access token payload:", payload);

      return {
        sub: payload.sub as string,
        username: payload.username as string,
        sid: payload.sid as string,
        exp: payload.exp as number,
        iat: payload.iat as number,
      };
    } catch (error) {
      if (error instanceof joseErrors.JWTExpired) {
        throw new TokenExpiredError("Access token has expired");
      }
      throw new InvalidTokenError("Invalid access token");
    }
  }
}
