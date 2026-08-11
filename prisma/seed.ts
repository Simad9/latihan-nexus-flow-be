import bcrypt from "bcryptjs";
import { prisma } from "../src/config/db";
import { Department, Role, TaskStatus } from "@prisma/client";

async function main() {
  console.log("🌱 Starting database seeding (Realistic Dummy Data)...");

  // Password for all seeded users: "Password123!"
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash("Password123!", salt);

  // --------------------------------------------------------------------------
  // 1. SEED USERS
  // --------------------------------------------------------------------------
  const pmUser = await prisma.user.upsert({
    where: { email: "pm@nodewave.id" },
    update: { password: hashedPassword },
    create: {
      username: "pm_admin",
      email: "pm@nodewave.id",
      password: hashedPassword,
      name: "Budi Santoso (Senior PM)",
      role: Role.PM,
      department: Department.PRODUCT,
    },
  });

  const productUser = await prisma.user.upsert({
    where: { email: "product@nodewave.id" },
    update: { password: hashedPassword },
    create: {
      username: "product_lead",
      email: "product@nodewave.id",
      password: hashedPassword,
      name: "Anisa Putri (Product Analyst)",
      role: Role.INTERNAL,
      department: Department.PRODUCT,
    },
  });

  const uiuxUser = await prisma.user.upsert({
    where: { email: "uiux@nodewave.id" },
    update: { password: hashedPassword },
    create: {
      username: "uiux_designer",
      email: "uiux@nodewave.id",
      password: hashedPassword,
      name: "Citra Dewi (UI/UX Lead)",
      role: Role.INTERNAL,
      department: Department.UIUX,
    },
  });

  const feUser = await prisma.user.upsert({
    where: { email: "frontend@nodewave.id" },
    update: { password: hashedPassword },
    create: {
      username: "fe_developer",
      email: "frontend@nodewave.id",
      password: hashedPassword,
      name: "Deni Wijaya (Frontend Engineer)",
      role: Role.INTERNAL,
      department: Department.FRONTEND,
    },
  });

  const beUser = await prisma.user.upsert({
    where: { email: "backend@nodewave.id" },
    update: { password: hashedPassword },
    create: {
      username: "be_developer",
      email: "backend@nodewave.id",
      password: hashedPassword,
      name: "Eko Prasetyo (Backend Engineer)",
      role: Role.INTERNAL,
      department: Department.BACKEND,
    },
  });

  const clientUser = await prisma.user.upsert({
    where: { email: "client@nodewave.id" },
    update: { password: hashedPassword },
    create: {
      username: "client_guest",
      email: "client@nodewave.id",
      password: hashedPassword,
      name: "Faris Pratama (Client Representative)",
      role: Role.CLIENT,
      department: Department.CLIENT_GUEST,
    },
  });

  console.log(
    "✅ Seeded Users: PM, Product, UI/UX, Frontend, Backend, and Client.",
  );

  // --------------------------------------------------------------------------
  // 2. SEED PROJECTS
  // --------------------------------------------------------------------------
  const project1 = await prisma.project.upsert({
    where: { slug: "nodewave-core-api-system" },
    update: {},
    create: {
      slug: "nodewave-core-api-system",
      title: "Nodewave Core API System",
      description:
        "Deliverable task management backend system with Bun, Hono, and Prisma ORM v7.",
      createdById: pmUser.id,
    },
  });

  const project2 = await prisma.project.upsert({
    where: { slug: "e-commerce-mobile-app" },
    update: {},
    create: {
      slug: "e-commerce-mobile-app",
      title: "E-Commerce Mobile App",
      description:
        "Cross-platform mobile application for online shopping experience.",
      createdById: pmUser.id,
    },
  });

  console.log(
    "✅ Seeded Projects: Nodewave Core API System & E-Commerce Mobile App.",
  );

  // --------------------------------------------------------------------------
  // 3. SEED PROJECT MEMBERS
  // --------------------------------------------------------------------------
  const internalUsers = [pmUser, productUser, uiuxUser, feUser, beUser];
  for (const user of internalUsers) {
    await prisma.internalMember.upsert({
      where: { projectId_userId: { projectId: project1.id, userId: user.id } },
      update: {},
      create: { projectId: project1.id, userId: user.id },
    });
    await prisma.internalMember.upsert({
      where: { projectId_userId: { projectId: project2.id, userId: user.id } },
      update: {},
      create: { projectId: project2.id, userId: user.id },
    });
  }

  await prisma.clientMember.upsert({
    where: {
      projectId_userId: { projectId: project1.id, userId: clientUser.id },
    },
    update: {},
    create: { projectId: project1.id, userId: clientUser.id },
  });

  await prisma.clientMember.upsert({
    where: {
      projectId_userId: { projectId: project2.id, userId: clientUser.id },
    },
    update: {},
    create: { projectId: project2.id, userId: clientUser.id },
  });

  console.log("✅ Seeded Internal & Client Project Members.");

  // --------------------------------------------------------------------------
  // 4. SEED TASKS FOR PROJECT 1
  // --------------------------------------------------------------------------
  const task1Prereq = await prisma.task.upsert({
    where: { slug: "database-schema-design" },
    update: {},
    create: {
      slug: "database-schema-design",
      title: "Database Schema & Prisma ORM Design",
      description: "Define models for User, Project, Task, and Audit Logs.",
      department: Department.BACKEND,
      status: TaskStatus.DO,
      isClientVisible: true,
      version: 1,
      projectId: project1.id,
      assigneeId: beUser.id,
      attachmentUrl: "https://placehold.co/600x400?text=Contoh+Attachment+File",
    },
  });

  const task2Prereq = await prisma.task.upsert({
    where: { slug: "figma-ui-design-slicing" },
    update: {},
    create: {
      slug: "figma-ui-design-slicing",
      title: "Figma UI Design & Wireframes",
      description:
        "Create high-fidelity wireframes for Taskboard and Dashboard.",
      department: Department.UIUX,
      status: TaskStatus.DO,
      isClientVisible: true,
      version: 1,
      projectId: project1.id,
      assigneeId: uiuxUser.id,
    },
  });

  const task3Dependent = await prisma.task.upsert({
    where: { slug: "rest-api-endpoint-implementation" },
    update: {},
    create: {
      slug: "rest-api-endpoint-implementation",
      title: "REST API Endpoint Implementation",
      description:
        "Build auth, project management, and task concurrency features.",
      department: Department.BACKEND,
      status: TaskStatus.IN_PROGRESS,
      isClientVisible: true,
      version: 2,
      projectId: project1.id,
      assigneeId: beUser.id,
    },
  });

  const task4Blocked = await prisma.task.upsert({
    where: { slug: "frontend-dashboard-integration" },
    update: {},
    create: {
      slug: "frontend-dashboard-integration",
      title: "Frontend Dashboard Component Integration",
      description:
        "Integrate API endpoints into React/Next.js dashboard components.",
      department: Department.FRONTEND,
      status: TaskStatus.BLOCKED,
      isClientVisible: true,
      version: 1,
      projectId: project1.id,
      assigneeId: feUser.id,
    },
  });

  // Task Dependencies: task3Dependent depends on task1Prereq; task4Blocked depends on task3Dependent
  await prisma.taskDependency.upsert({
    where: {
      taskId_prerequisiteId: {
        taskId: task3Dependent.id,
        prerequisiteId: task1Prereq.id,
      },
    },
    update: {},
    create: {
      taskId: task3Dependent.id,
      prerequisiteId: task1Prereq.id,
    },
  });

  await prisma.taskDependency.upsert({
    where: {
      taskId_prerequisiteId: {
        taskId: task4Blocked.id,
        prerequisiteId: task3Dependent.id,
      },
    },
    update: {},
    create: {
      taskId: task4Blocked.id,
      prerequisiteId: task3Dependent.id,
    },
  });

  console.log("✅ Seeded Tasks & Inter-Task Dependencies.");

  // --------------------------------------------------------------------------
  // 5. SEED TASK AUDIT LOGS
  // --------------------------------------------------------------------------
  const auditLogsData = [
    {
      taskId: task1Prereq.id,
      projectId: project1.id,
      userId: pmUser.id,
      action: "CREATE",
      changedColumn: "title",
      oldValue: null,
      newValue: "Database Schema & Prisma ORM Design",
    },
    {
      taskId: task1Prereq.id,
      projectId: project1.id,
      userId: beUser.id,
      action: "UPDATE_STATUS",
      changedColumn: "status",
      oldValue: "IN_PROGRESS",
      newValue: "DO",
    },
    {
      taskId: task3Dependent.id,
      projectId: project1.id,
      userId: beUser.id,
      action: "UPDATE_STATUS",
      changedColumn: "status",
      oldValue: "TODO",
      newValue: "IN_PROGRESS",
    },
    {
      taskId: task4Blocked.id,
      projectId: project1.id,
      userId: pmUser.id,
      action: "CREATE",
      changedColumn: "status",
      oldValue: null,
      newValue: "BLOCKED",
    },
  ];

  for (const log of auditLogsData) {
    await prisma.taskAuditLog.create({
      data: log,
    });
  }

  console.log("✅ Seeded Immutable Task Audit Trail Logs.");

  console.log("🎉 Database seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Error during database seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
