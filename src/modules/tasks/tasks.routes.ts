import { Hono } from "hono";
import { TasksService } from "./tasks.service.js";
import {
  createTaskSchema,
  updateTaskSchema,
  addDependencySchema,
} from "./tasks.schema.js";
import { sendSuccess } from "../../utils/response.js";
import { authMiddleware } from "../../middlewares/auth.js";
import { requirePM } from "../../middlewares/rbac.js";
import { BadRequestError } from "../../utils/errors.js";
import { uploadToCloudinary } from "../../utils/cloudinary.js";
import { parseEzFilterQuery } from "../../utils/ezfilter.js";

const taskRoutes = new Hono();

taskRoutes.post("/", authMiddleware, requirePM, async (c) => {
  const user = c.get("user");
  const body = await c.req.json();
  const input = createTaskSchema.parse(body);

  const task = await TasksService.createTask(input, user.id);
  return sendSuccess(c, task, "Task created successfully", 201);
});

taskRoutes.get("/", authMiddleware, async (c) => {
  const user = c.get("user");
  const ezParams = parseEzFilterQuery(c);

  const result = await TasksService.listTasks(user, ezParams);
  return c.json(result, 200);
});

taskRoutes.patch("/:id", authMiddleware, async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  if (!id) {
    throw new BadRequestError("Task ID is required");
  }

  const contentType = c.req.header("content-type") || "";
  let input: any;

  if (contentType.includes("multipart/form-data")) {
    const body = await c.req.parseBody();
    const file = body["file"];

    let attachmentUrl: string | undefined = undefined;
    if (file && file instanceof File) {
      const arrayBuffer = await file.arrayBuffer();
      const fileBuffer = Buffer.from(arrayBuffer);
      const uploadRes = await uploadToCloudinary(
        fileBuffer,
        "interview-nodewave",
      );
      attachmentUrl = uploadRes.fileUrl;
    } else if (typeof body["attachmentUrl"] === "string") {
      attachmentUrl = body["attachmentUrl"];
    }

    input = updateTaskSchema.parse({
      version: body["version"] ? Number(body["version"]) : undefined,
      title: body["title"],
      description: body["description"],
      department: body["department"],
      status: body["status"],
      isClientVisible:
        body["isClientVisible"] !== undefined
          ? body["isClientVisible"] === "true" // NOTE : KALO ERROR CEK INI
          : undefined,
      assigneeId: body["assigneeId"],
      attachmentUrl,
    });
  } else {
    const body = await c.req.json();
    input = updateTaskSchema.parse(body);
  }

  const result = await TasksService.updateTask(id, input, user);
  return sendSuccess(c, result, "Task updated successfully", 200);
});

taskRoutes.delete("/:id", authMiddleware, requirePM, async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  if (!id) {
    throw new BadRequestError("Task ID is required");
  }

  const result = await TasksService.deleteTask(id, user.id);
  return sendSuccess(c, result, "Task deleted successfully", 200);
});

taskRoutes.post("/:id/dependencies", authMiddleware, requirePM, async (c) => {
  const id = c.req.param("id");
  if (!id) {
    throw new BadRequestError("Task ID is required");
  }

  const body = await c.req.json();
  const input = addDependencySchema.parse(body);

  const result = await TasksService.addDependency(id, input.prerequisiteId);
  return sendSuccess(c, result, "Task dependency linked successfully", 201);
});

taskRoutes.delete(
  "/:id/dependencies/:dependencyId",
  authMiddleware,
  requirePM,
  async (c) => {
    const id = c.req.param("id");
    const dependencyId = c.req.param("dependencyId");

    if (!id || !dependencyId) {
      throw new BadRequestError("Task ID and Dependency ID are required");
    }

    const result = await TasksService.removeDependency(id, dependencyId);
    return sendSuccess(c, result, "Task dependency unlinked successfully", 200);
  },
);

export { taskRoutes };
