import { Hono } from "hono";
import { cors } from "hono/cors";
import { swaggerUI } from "@hono/swagger-ui";
import { globalErrorHandler } from "./middlewares/errorHandler.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { projectRoutes } from "./modules/projects/projects.routes.js";
import { taskRoutes } from "./modules/tasks/tasks.routes.js";
import { userRoutes } from "./modules/users/users.routes.js";
import { swaggerSpec } from "./docs/swaggerSpec.js";

const app = new Hono();

// Enable CORS for all origins and ports
app.use(
  "*",
  cors({
    origin: (origin) => origin || "*",
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "Content-Disposition",
      "Accept",
    ],
  }),
);

app.onError(globalErrorHandler);

// Root & Health Check Endpoints (Mendukung All Path Variations)
const healthHandler = (c: any) =>
  c.json({
    status: "ok",
    message: "Welcome to the Nexus Flow API! The server is running smoothly.",
    timestamp: new Date().toISOString(),
    service: "Nexus Flow API",
  });

app.get("/", healthHandler);
app.get("/api", healthHandler);
app.get("/health", healthHandler);
app.get("/api/health", healthHandler);
app.get("/api/v1/health", healthHandler);

// Swagger OpenAPI Documentation
app.get("/swagger.json", (c) => c.json(swaggerSpec));
app.get("/api/swagger.json", (c) => c.json(swaggerSpec));
app.get("/docs", swaggerUI({ url: "/swagger.json" }));
app.get("/api/docs", swaggerUI({ url: "/api/swagger.json" }));
app.get("/swagger", (c) => c.redirect("/docs"));
app.get("/api/swagger", (c) => c.redirect("/api/docs"));

// Dual/Triple Route Mounting untuk Menjamin Endpoint Selalu Terbaca di Vercel:
// 1. Direct Prefix (/auth, /projects, /tasks, /users)
app.route("/users", userRoutes);
app.route("/auth", authRoutes);
app.route("/projects", projectRoutes);
app.route("/tasks", taskRoutes);

// 2. Vercel API Prefix (/api/auth, /api/projects, /api/tasks, /api/users)
app.route("/api/users", userRoutes);
app.route("/api/auth", authRoutes);
app.route("/api/projects", projectRoutes);
app.route("/api/tasks", taskRoutes);

// 3. API V1 Prefix (/api/v1/auth, /api/v1/projects, /api/v1/tasks, /api/v1/users)
app.route("/api/v1/users", userRoutes);
app.route("/api/v1/auth", authRoutes);
app.route("/api/v1/projects", projectRoutes);
app.route("/api/v1/tasks", taskRoutes);

// Export instans app utama
export { app };
export default app;
