import "dotenv/config";
import { AuthorizerService } from "./services/authorizer.service.js";

type AuthorizerEvent = {
  authorizationToken?: string;
  methodArn: string;
};

type PolicyDocument = {
  Version: "2012-10-17";
  Statement: Array<{
    Action: "execute-api:Invoke";
    Effect: "Allow" | "Deny";
    Resource: string;
  }>;
};

type AuthorizerResponse = {
  principalId: string;
  policyDocument: PolicyDocument;
  context?: Record<string, string>;
};

const authorizerService = new AuthorizerService();

/**
 * Lambda Authorizerのポリシードキュメントを構築する
 * @param principalId 
 * @param effect 
 * @param resource 
 * @param context 
 * @returns 
 */
const buildPolicy = (
  principalId: string,
  effect: "Allow" | "Deny",
  resource: string,
  context?: Record<string, string>,
): AuthorizerResponse => ({
  principalId,
  policyDocument: {
    Version: "2012-10-17",
    Statement: [
      {
        Action: "execute-api:Invoke",
        Effect: effect,
        Resource: resource,
      },
    ],
  },
  context,
});

/**
 * Authorizationヘッダーからトークンを抽出する
 * @param authorizationToken 
 * @returns 
 */
const extractToken = (authorizationToken?: string) => {
  if (!authorizationToken) {
    return "";
  }
  const trimmed = authorizationToken.trim();
  if (trimmed.toLowerCase().startsWith("bearer ")) {
    return trimmed.slice(7).trim();
  }
  return trimmed;
};

/**
 * Lambda Authorizer for API Gateway
 * @param event
 * @returns
 */
export const handler = async (
  event: AuthorizerEvent,
): Promise<AuthorizerResponse> => {
  // アクセストークンの取得
  const token = extractToken(event.authorizationToken);
  // アクセストークンの検証
  const result = await authorizerService.validateAccessToken({ token });

  if (result.status === "Allow") {
    // アクセストークンが有効な場合、許可ポリシーを返す
    // contextにユーザー情報を含める(ユーザーIDとユーザー名)
    return buildPolicy(result.principalId, "Allow", event.methodArn, {
      userId: result.context.userId,
      username: result.context.username,
    });
  }

  return buildPolicy("unauthorized", "Deny", event.methodArn);
};
