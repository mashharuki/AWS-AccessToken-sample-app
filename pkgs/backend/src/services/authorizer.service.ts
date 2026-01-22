import { AuthService } from "./auth.service.js";
import {
  InvalidTokenError,
  TokenExpiredError,
  type JWTPayload,
} from "../types/auth.types.js";

type AccessTokenInput = {
  token: string;
};

type UserContext = {
  userId: string;
  username: string;
};

type AuthorizerResult =
  | {
      status: "Allow";
      principalId: string;
      context: UserContext;
      payload: JWTPayload;
    }
  | { status: "Deny"; reason: "TokenExpired" | "TokenInvalid" };

export class AuthorizerService {
  private readonly authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  async validateAccessToken(
    input: AccessTokenInput,
  ): Promise<AuthorizerResult> {
    if (!input.token) {
      return { status: "Deny", reason: "TokenInvalid" };
    }

    try {
      const payload = await this.authService.verifyAccessToken(input.token);
      return {
        status: "Allow",
        principalId: payload.sub,
        context: {
          userId: payload.sub,
          username: payload.username,
        },
        payload,
      };
    } catch (error) {
      if (error instanceof TokenExpiredError) {
        return { status: "Deny", reason: "TokenExpired" };
      }
      if (error instanceof InvalidTokenError) {
        return { status: "Deny", reason: "TokenInvalid" };
      }
      return { status: "Deny", reason: "TokenInvalid" };
    }
  }
}
