import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { type CsrfTokenRecord, isExpired } from "../domain/token-records.js";
import { docClient } from "../lib/dynamodb.js";

const CSRF_TOKENS_TABLE = process.env.CSRF_TOKENS_TABLE;

const ensureEnv = (value: string | undefined, name: string) => {
  if (!value) {
    throw new Error(`${name} environment variable is required`);
  }
  return value;
};

export class CsrfService {
  async validateToken(
    sessionId: string,
    token: string | undefined,
  ): Promise<boolean> {
    if (!token) {
      return false;
    }

    const result = await docClient.send(
      new GetCommand({
        TableName: ensureEnv(CSRF_TOKENS_TABLE, "CSRF_TOKENS_TABLE"),
        Key: {
          csrfTokenId: token,
          sessionId,
        },
      }),
    );

    const record = result.Item as CsrfTokenRecord | undefined;
    if (!record) {
      return false;
    }

    return !isExpired(record, Math.floor(Date.now() / 1000));
  }
}
