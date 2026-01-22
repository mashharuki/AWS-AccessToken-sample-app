import type { MiddlewareHandler } from "hono";
import { AuthorizerService } from "../services/authorizer.service.js";
import type { ErrorResponse } from "../types/api.types.js";
import type { Variables } from "../types/hono.types.js";

let authorizerService: AuthorizerService | null = null;

const getAuthorizerService = () => {
  if (!authorizerService) {
    authorizerService = new AuthorizerService();
  }
  return authorizerService;
};

export const authMiddleware: MiddlewareHandler<{
  Variables: Variables;
}> = async (c, next) => {
  const authHeader = c.req.header("authorization");

  if (!authHeader) {
    const response: ErrorResponse = {
      error: "Authorization header is required",
    };
    return c.json(response, 401);
  }

  const [scheme, token] = authHeader.split(" ");
  if (scheme !== "Bearer" || !token) {
    const response: ErrorResponse = {
      error: "Invalid authorization header",
    };
    return c.json(response, 401);
  }

  const result = await getAuthorizerService().validateAccessToken({
    token,
  });
  if (result.status === "Allow") {
    c.set("user", result.payload);
    await next();
    return;
  }

  const response: ErrorResponse = {
    error:
      result.reason === "TokenExpired"
        ? "Access token has expired"
        : "Invalid access token",
  };
  return c.json(response, 401);
};
