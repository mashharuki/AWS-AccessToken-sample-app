import { Hono } from "hono";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { CsrfService } from "../services/csrf.service.js";
import { UserService } from "../services/user.service.js";
import type {
  ErrorResponse,
  UpdateProfileRequest,
  UserProfileResponse,
} from "../types/api.types.js";
import type { Variables } from "../types/hono.types.js";

export const userRoutes = new Hono<{ Variables: Variables }>();

let userService: UserService | null = null;
let csrfService: CsrfService | null = null;
const getUserService = () => {
  if (!userService) {
    userService = new UserService();
  }
  return userService;
};
const getCsrfService = () => {
  if (!csrfService) {
    csrfService = new CsrfService();
  }
  return csrfService;
};

userRoutes.get("/me", authMiddleware, (c) => {
  const user = c.get("user");
  const profile = getUserService().getProfile(user.sub);

  if (!profile) {
    const response: ErrorResponse = {
      error: "User not found",
    };
    return c.json(response, 404);
  }

  const response: UserProfileResponse = profile;
  return c.json(response, 200);
});

userRoutes.patch("/me", authMiddleware, async (c) => {
  const user = c.get("user");
  const csrfToken = c.req.header("x-csrf-token");

  if (!getCsrfService().validateToken(user.sub, csrfToken)) {
    const response: ErrorResponse = {
      error: "Invalid CSRF token",
    };
    return c.json(response, 403);
  }

  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    const response: ErrorResponse = {
      error: "Invalid user update payload",
    };
    return c.json(response, 400);
  }

  const payload = body as UpdateProfileRequest;
  const result = getUserService().updateProfile(user.sub, payload);

  if (result.status === "ValidationError") {
    const response: ErrorResponse = {
      error: "Invalid user update payload",
    };
    return c.json(response, 400);
  }

  if (result.status === "UserNotFound") {
    const response: ErrorResponse = {
      error: "User not found",
    };
    return c.json(response, 404);
  }

  return c.json(result.user, 200);
});
