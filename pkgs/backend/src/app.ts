import { Hono } from "hono";
import { cors } from "hono/cors";
import { errorHandler } from "./middleware/error-handler.js";
import { authRoutes } from "./routes/auth.routes.js";
import { protectedRoutes } from "./routes/protected.routes.js";
import { userRoutes } from "./routes/user.routes.js";

export const createApp = () => {
  const app = new Hono();

  // Global error handler
  app.onError(errorHandler);

  // CORS middleware
  app.use(
    "/*",
    cors({
      origin: "http://localhost:5173",
      credentials: true,
    }),
  );

  // Routes
  app.route("/auth", authRoutes);
  app.route("/api", protectedRoutes);
  app.route("/users", userRoutes);

  app.get("/", (c) => {
    return c.text("Hello Hono!");
  });

  return app;
};
