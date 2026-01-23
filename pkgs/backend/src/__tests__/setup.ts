import {
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import bcrypt from "bcryptjs";
import { beforeEach, vi } from "vitest";

const USERS_TABLE = "UsersTable";
const SESSIONS_TABLE = "SessionsTable";
const REFRESH_TOKENS_TABLE = "RefreshTokensTable";
const CSRF_TOKENS_TABLE = "CsrfTokensTable";

process.env.JWT_SECRET =
  process.env.JWT_SECRET ??
  "test-secret-key-minimum-32-characters-long-for-security";
process.env.USERS_TABLE = USERS_TABLE;
process.env.SESSIONS_TABLE = SESSIONS_TABLE;
process.env.REFRESH_TOKENS_TABLE = REFRESH_TOKENS_TABLE;
process.env.CSRF_TOKENS_TABLE = CSRF_TOKENS_TABLE;

const tableStore = new Map<string, Map<string, Record<string, unknown>>>();

const keyOf = (key: Record<string, unknown>) =>
  Object.keys(key)
    .sort()
    .map((k) => `${k}=${String(key[k])}`)
    .join("#");

const keyByTable = (tableName: string, item: Record<string, unknown>) => {
  switch (tableName) {
    case USERS_TABLE:
      return keyOf({ userId: item.userId });
    case SESSIONS_TABLE:
      return keyOf({ sessionId: item.sessionId, userId: item.userId });
    case REFRESH_TOKENS_TABLE:
      return keyOf({ tokenId: item.tokenId, userId: item.userId });
    case CSRF_TOKENS_TABLE:
      return keyOf({
        csrfTokenId: item.csrfTokenId,
        sessionId: item.sessionId,
      });
    default:
      return keyOf(item);
  }
};

const ensureTable = (name: string) => {
  if (!tableStore.has(name)) {
    tableStore.set(name, new Map());
  }
  return tableStore.get(name)!;
};

const send = async (command: unknown) => {
  if (command instanceof QueryCommand) {
    const { TableName, IndexName, ExpressionAttributeValues } =
      command.input ?? {};
    const table = ensureTable(TableName as string);
    if (IndexName === "username-index") {
      const username = (ExpressionAttributeValues as Record<string, string>)[
        ":username"
      ];
      const items = Array.from(table.values()).filter(
        (item) => item.username === username,
      );
      return { Items: items };
    }
    return { Items: [] };
  }

  if (command instanceof GetCommand) {
    const { TableName, Key } = command.input ?? {};
    const tableName = TableName as string;
    const table = ensureTable(tableName);
    const item = table.get(
      keyByTable(tableName, Key as Record<string, unknown>),
    );
    return { Item: item };
  }

  if (command instanceof PutCommand) {
    const { TableName, Item, ConditionExpression } = command.input ?? {};
    const tableName = TableName as string;
    const table = ensureTable(tableName);
    const key = keyByTable(tableName, Item as Record<string, unknown>);
    if (
      ConditionExpression?.includes("attribute_not_exists") &&
      table.has(key)
    ) {
      const error = new Error("ConditionalCheckFailedException");
      error.name = "ConditionalCheckFailedException";
      throw error;
    }
    table.set(key, Item as Record<string, unknown>);
    return {};
  }

  if (command instanceof UpdateCommand) {
    const {
      TableName,
      Key,
      UpdateExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
      ConditionExpression,
      ReturnValues,
    } = command.input ?? {};
    const tableName = TableName as string;
    const table = ensureTable(tableName);
    const key = keyByTable(tableName, Key as Record<string, unknown>);
    const existing = table.get(key);
    if (ConditionExpression?.includes("attribute_exists") && !existing) {
      const error = new Error("ConditionalCheckFailedException");
      error.name = "ConditionalCheckFailedException";
      throw error;
    }
    const target = { ...(existing ?? {}), ...(Key as Record<string, unknown>) };
    if (UpdateExpression?.startsWith("SET ")) {
      const updates = UpdateExpression.replace("SET ", "").split(",");
      updates.forEach((segment) => {
        const [rawLeft, rawRight] = segment.split("=").map((s) => s.trim());
        const left =
          ExpressionAttributeNames?.[rawLeft as string] ?? rawLeft ?? "";
        const value = (ExpressionAttributeValues as Record<string, unknown>)[
          rawRight as string
        ];
        if (left) {
          target[left] = value;
        }
      });
    }
    table.set(key, target);
    return ReturnValues ? { Attributes: target } : {};
  }

  return {};
};

vi.mock("../lib/dynamodb.js", () => ({
  docClient: {
    send,
  },
}));

beforeEach(() => {
  tableStore.clear();

  const now = Math.floor(Date.now() / 1000);
  const users = ensureTable(USERS_TABLE);
  users.set(keyOf({ userId: "user-demo-001" }), {
    userId: "user-demo-001",
    username: "demo",
    passwordHash: bcrypt.hashSync("password", 10),
    createdAt: now,
    updatedAt: now,
  });

  const csrf = ensureTable(CSRF_TOKENS_TABLE);
  csrf.set(
    keyOf({ csrfTokenId: "csrf-demo-token", sessionId: "session-demo" }),
    {
      csrfTokenId: "csrf-demo-token",
      sessionId: "session-demo",
      issuedAt: now,
      expiresAt: now + 7 * 24 * 60 * 60,
    },
  );
});
