import { GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { toUserProfile, type UserRecord } from "../domain/user-records.js";
import { docClient } from "../lib/dynamodb.js";

const USERS_TABLE = process.env.USERS_TABLE;

const ensureEnv = (value: string | undefined, name: string) => {
  if (!value) {
    throw new Error(`${name} environment variable is required`);
  }
  return value;
};

export class UserService {
  async getProfile(userId: string) {
    const result = await docClient.send(
      new GetCommand({
        TableName: ensureEnv(USERS_TABLE, "USERS_TABLE"),
        Key: { userId },
      }),
    );

    if (!result.Item) {
      return null;
    }

    return toUserProfile(result.Item as UserRecord);
  }

  async updateProfile(userId: string, payload: { username?: string }) {
    if (payload.username !== undefined && payload.username.trim() === "") {
      return { status: "ValidationError" as const };
    }

    const now = Math.floor(Date.now() / 1000);

    if (payload.username === undefined) {
      const existing = await this.getProfile(userId);
      if (!existing) {
        return { status: "UserNotFound" as const };
      }
      return { status: "Ok" as const, user: existing };
    }

    try {
      const updated = await docClient.send(
        new UpdateCommand({
          TableName: ensureEnv(USERS_TABLE, "USERS_TABLE"),
          Key: { userId },
          UpdateExpression: "SET #username = :username, updatedAt = :updatedAt",
          ExpressionAttributeNames: {
            "#username": "username",
          },
          ExpressionAttributeValues: {
            ":username": payload.username,
            ":updatedAt": now,
          },
          ConditionExpression: "attribute_exists(userId)",
          ReturnValues: "ALL_NEW",
        }),
      );

      const user = updated.Attributes as { userId: string; username: string };
      if (!user) {
        return { status: "UserNotFound" as const };
      }
      return {
        status: "Ok" as const,
        user: { id: user.userId, username: user.username },
      };
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === "ConditionalCheckFailedException"
      ) {
        return { status: "UserNotFound" as const };
      }
      throw error;
    }
  }
}
