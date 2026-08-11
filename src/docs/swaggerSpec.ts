export const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'NexusFlow: Advanced Team & Task Management System API',
    version: '5.0.0',
    description:
      'NexusFlow is an advanced team & task management system for managing deliverables on medium-to-large cross-disciplinary teams (Product Management, UI/UX, Frontend, and Backend), while providing controlled and secure data visibility for Client Guests. It handles complex business logic such as State-Based & Attribute-Based Permissions (RBAC + ABAC), Inter-Task Dependency Chains, Optimistic Concurrency Control to prevent data conflicts, and Multi-Tenant Data Masking. Built with Bun, Hono & Prisma ORM v7.',
  },
  servers: [
    {
      url: '/',
      description: 'Current Active Server (Local / Vercel Production)',
    },
    {
      url: 'http://localhost:5000',
      description: 'Local Development Server (Port 5000)',
    },
  ],
  tags: [
    /* ========================================================================
       # TABEL / DOMAIN TAGS
       ======================================================================== */
    {
      name: 'Auth',
      description: 'Authentication, User Registration, Session Profile & JWT Management',
    },
    {
      name: 'User',
      description: 'User Directory Management (All Users, Internal Team, Client Members)',
    },
    {
      name: 'Project',
      description: 'Project Management, Member Synchronization & Automatic Progress Tracking',
    },
    {
      name: 'Task',
      description: 'Task Operations, Concurrency Control, Dependencies & Cloudinary File Attachments',
    },
    {
      name: 'Audit',
      description: 'Immutable Task Audit Trail History & 24-Hour Daily Standup Summary',
    },

    /* ========================================================================
       # ROLE ACCESS TAGS
       ======================================================================== */
    {
      name: 'PM',
      description: 'Endpoints restricted exclusively to Project Manager (PM) role',
    },
    {
      name: 'INTERNAL',
      description: 'Endpoints accessible to Internal Team members',
    },
    {
      name: 'INTERNAL - DEPARTMENTS',
      description: 'Task update operations restricted by Department match (PRODUCT, UIUX, FRONTEND, BACKEND)',
    },
    {
      name: 'CLIENT',
      description: 'Endpoints accessible to Client Guest users (Data Masking applied)',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token in the format: Bearer <token>',
      },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid', example: 'd3b07384-d113-4608-a579-0599a0937a09' },
          username: { type: 'string', example: 'john_doe' },
          email: { type: 'string', format: 'email', example: 'john@nodewave.id' },
          name: { type: 'string', example: 'John Doe' },
          role: { type: 'string', enum: ['PM', 'INTERNAL', 'CLIENT'], example: 'INTERNAL' },
          department: {
            type: 'string',
            enum: ['PRODUCT', 'UIUX', 'FRONTEND', 'BACKEND', 'CLIENT_GUEST'],
            example: 'BACKEND',
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      UserResponse: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          username: { type: 'string', example: 'john_doe' },
          name: { type: 'string', example: 'John Doe' },
          role: { type: 'string', enum: ['PM', 'INTERNAL', 'CLIENT'] },
          department: {
            type: 'string',
            enum: ['PRODUCT', 'UIUX', 'FRONTEND', 'BACKEND', 'CLIENT_GUEST'],
          },
        },
      },
      Project: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          slug: { type: 'string', example: 'nodewave-core-api' },
          title: { type: 'string', example: 'Nodewave Core API' },
          description: { type: 'string', nullable: true, example: 'Backend deliverable task management system' },
          createdById: { type: 'string', format: 'uuid' },
          progressPercentage: { type: 'number', example: 75 },
          totalMembers: { type: 'integer', example: 5 },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Task: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          slug: { type: 'string', example: 'setup-database-schema' },
          title: { type: 'string', example: 'Setup Database Schema' },
          description: { type: 'string', nullable: true, example: 'Configure Prisma models and migrations' },
          department: {
            type: 'string',
            enum: ['PRODUCT', 'UIUX', 'FRONTEND', 'BACKEND', 'CLIENT_GUEST'],
            example: 'BACKEND',
          },
          status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DO'], example: 'TODO' },
          isClientVisible: { type: 'boolean', example: false },
          version: { type: 'integer', example: 1 },
          projectId: { type: 'string', format: 'uuid' },
          assigneeId: { type: 'string', format: 'uuid', nullable: true },
          attachmentUrl: { type: 'string', nullable: true, example: 'https://res.cloudinary.com/.../image.jpg' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      TaskAuditLog: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          taskId: { type: 'string', format: 'uuid' },
          projectId: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          action: { type: 'string', example: 'UPDATE_STATUS' },
          changedColumn: { type: 'string', example: 'status' },
          oldValue: { type: 'string', nullable: true, example: 'TODO' },
          newValue: { type: 'string', nullable: true, example: 'IN_PROGRESS' },
          createdAt: { type: 'string', format: 'date-time' },
          user: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string', example: 'John Doe' },
              username: { type: 'string', example: 'john_doe' },
              department: { type: 'string', example: 'BACKEND' },
            },
          },
        },
      },
      SuccessEnvelope: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'success' },
          message: { type: 'string', example: 'Operation completed successfully' },
          data: { type: 'object' },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'BAD_REQUEST' },
          message: { type: 'string', example: 'Invalid request parameters' },
          details: { type: 'object', nullable: true },
        },
      },
      TaskBlockedErrorResponse: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'TASK_BLOCKED' },
          message: {
            type: 'string',
            example: 'Cannot update task: Prerequisite task(s) are not yet DONE.',
          },
          blockedBy: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                title: { type: 'string', example: 'Design Database Schema' },
                status: { type: 'string', example: 'IN_PROGRESS' },
              },
            },
          },
        },
      },
      ConcurrencyConflictResponse: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'CONCURRENCY_CONFLICT' },
          message: {
            type: 'string',
            example: 'Data conflict: Task has been modified by another user. Please refresh.',
          },
          details: {
            type: 'object',
            properties: {
              currentVersion: { type: 'integer', example: 2 },
              providedVersion: { type: 'integer', example: 1 },
            },
          },
        },
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Health Check',
        description: 'Verify service operational status and server time',
        security: [],
        responses: {
          200: {
            description: 'API Service Healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    timestamp: { type: 'string', format: 'date-time' },
                    service: { type: 'string', example: 'Deliverable & Task Management API' },
                  },
                },
              },
            },
          },
        },
      },
    },

    /* ========================================================================
       MODULE & TABEL: Auth
       ======================================================================== */
    '/api/v1/auth/register': {
      post: {
        tags: ['Auth', 'PM'],
        summary: 'Register User Account (PM Only)',
        description: 'Create a new user account specifying role (PM, INTERNAL, CLIENT) and department',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'email', 'password', 'name', 'role', 'department'],
                properties: {
                  username: { type: 'string', example: 'john_doe' },
                  email: { type: 'string', format: 'email', example: 'engineer@nodewave.id' },
                  password: { type: 'string', example: 'Password123!' },
                  name: { type: 'string', example: 'John Doe' },
                  role: { type: 'string', enum: ['PM', 'INTERNAL', 'CLIENT'], example: 'INTERNAL' },
                  department: {
                    type: 'string',
                    enum: ['PRODUCT', 'UIUX', 'FRONTEND', 'BACKEND', 'CLIENT_GUEST'],
                    example: 'BACKEND',
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'User registered successfully' },
          400: {
            description: 'Duplicate email/username or validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'User Login',
        description: 'Authenticate using username, email, or identifier along with password to receive JWT accessToken',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'pm@nodewave.id', description: 'User email' },
                  username: { type: 'string', example: 'pm_user', description: 'User username' },
                  identifier: { type: 'string', example: 'pm@nodewave.id', description: 'Username or Email identifier' },
                  password: { type: 'string', example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login successful, returns JWT token' },
          401: {
            description: 'Invalid credentials',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/v1/auth/me': {
      get: {
        tags: ['Auth', 'PM', 'INTERNAL', 'CLIENT'],
        summary: 'Get Current Profile',
        description: 'Retrieve current profile details of authenticated user',
        responses: {
          200: { description: 'Current user profile details' },
          401: { description: 'Unauthorized' },
        },
      },
    },

    /* ========================================================================
       MODULE & TABEL: User Directory
       ======================================================================== */
    '/api/users': {
      get: {
        tags: ['User', 'PM'],
        summary: 'Get All Users (PM Only)',
        description: 'Retrieve list of active users with optional role and department filters',
        parameters: [
          {
            name: 'role',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['PM', 'INTERNAL', 'CLIENT'] },
          },
          {
            name: 'department',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['PRODUCT', 'UIUX', 'FRONTEND', 'BACKEND', 'CLIENT_GUEST'] },
          },
        ],
        responses: {
          200: {
            description: 'List of user objects',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'success' },
                    data: { type: 'array', items: { $ref: '#/components/schemas/UserResponse' } },
                  },
                },
              },
            },
          },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden — PM role required' },
        },
      },
    },
    '/api/users/internal': {
      get: {
        tags: ['User', 'PM'],
        summary: 'Get Internal Users (PM Only)',
        description: 'Retrieve list of users with role INTERNAL',
        responses: {
          200: { description: 'Array of internal user objects' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden — PM role required' },
        },
      },
    },
    '/api/users/client': {
      get: {
        tags: ['User', 'PM'],
        summary: 'Get Client Users (PM Only)',
        description: 'Retrieve list of users with role CLIENT',
        responses: {
          200: { description: 'Array of client user objects' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden — PM role required' },
        },
      },
    },

    /* ========================================================================
       MODULE & TABEL: Project
       ======================================================================== */
    '/api/projects': {
      post: {
        tags: ['Project', 'PM'],
        summary: 'Create Project (PM Only)',
        description: 'Create a new project with unique slug and assign team members (InternalMember & ClientMember)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title'],
                properties: {
                  title: { type: 'string', example: 'Nodewave Core API System' },
                  description: { type: 'string', example: 'Deliverable task board backend API' },
                  internalMemberIds: {
                    type: 'array',
                    items: { type: 'string', format: 'uuid' },
                  },
                  clientMemberIds: {
                    type: 'array',
                    items: { type: 'string', format: 'uuid' },
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Project created successfully' },
          403: { description: 'Forbidden — PM role required' },
        },
      },
      get: {
        tags: ['Project', 'PM', 'INTERNAL', 'CLIENT'],
        summary: 'List Projects (ABAC Isolation)',
        description: 'List projects with ABAC role isolation (PM: all projects, INTERNAL/CLIENT: assigned projects only) including calculated totalMembers and progressPercentage',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'rows', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'orderKey', in: 'query', schema: { type: 'string', default: 'createdAt' } },
          { name: 'orderRule', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
        ],
        responses: {
          200: { description: 'Paginated project list envelope' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/api/projects/{id}': {
      get: {
        tags: ['Project', 'PM', 'INTERNAL', 'CLIENT'],
        summary: 'Get Project Details',
        description: 'Retrieve full project details by ID or Slug (checks membership access)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Project UUID ID or Slug string' },
        ],
        responses: {
          200: { description: 'Project details retrieved successfully' },
          403: { description: 'Forbidden — User does not belong to project' },
          404: { description: 'Project not found' },
        },
      },
      patch: {
        tags: ['Project', 'PM'],
        summary: 'Update Project & Sync Team (PM Only)',
        description: 'Update project title/description (re-slugifying if title changes) and sync internal & client member lists',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  internalMemberIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
                  clientMemberIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Project updated successfully' },
          403: { description: 'Forbidden — PM role required' },
          404: { description: 'Project not found' },
        },
      },
      delete: {
        tags: ['Project', 'PM'],
        summary: 'Soft Delete Project (PM Only)',
        description: 'Soft delete project record setting deletedAt timestamp (PM Only)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Project soft-deleted successfully' },
          403: { description: 'Forbidden — PM role required' },
          404: { description: 'Project not found' },
        },
      },
    },

    /* ========================================================================
       MODULE & TABEL: Task
       ======================================================================== */
    '/api/projects/{projectId}/tasks': {
      post: {
        tags: ['Task', 'PM'],
        summary: 'Create Task in Project (PM Only)',
        description: 'Create a new task in project with initial status (TODO/BLOCKED), version=1, prerequisite dependencies, and TaskAuditLog entry',
        parameters: [
          { name: 'projectId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'department'],
                properties: {
                  title: { type: 'string', example: 'Setup Database Migrations' },
                  description: { type: 'string', example: 'Configure Prisma schema & migrations' },
                  department: { type: 'string', enum: ['PRODUCT', 'UIUX', 'FRONTEND', 'BACKEND', 'CLIENT_GUEST'], example: 'BACKEND' },
                  assigneeId: { type: 'string', format: 'uuid', nullable: true },
                  isClientVisible: { type: 'boolean', default: false },
                  prerequisiteTaskIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Task created successfully' },
          403: { description: 'Forbidden — PM role required' },
          404: { description: 'Project not found' },
        },
      },
      get: {
        tags: ['Task', 'PM', 'INTERNAL', 'CLIENT'],
        summary: 'List Tasks in Project (Data Masking)',
        description: 'List project tasks. PM & INTERNAL receive full tasks with dynamic isBlocked status & audit logs. CLIENT receives clientVisible tasks only with MANDATORY DATA MASKING (no assignee, no department, no audit logs).',
        parameters: [
          { name: 'projectId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Project tasks retrieved successfully' },
          403: { description: 'Forbidden — User does not belong to project' },
          404: { description: 'Project not found' },
        },
      },
    },
    '/api/tasks/{id}': {
      patch: {
        tags: ['Task', 'PM', 'INTERNAL', 'INTERNAL - DEPARTMENTS'],
        summary: 'Update Task (Concurrency, Department Check, File Upload)',
        description: 'Update task with Optimistic Concurrency Control (requires version). Enforces Department Match Check for INTERNAL users (user.department === task.department). Supports multipart/form-data file upload to Cloudinary folder interview-nodewave.',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Task UUID ID or Slug string' },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['version'],
                properties: {
                  version: { type: 'integer', description: 'Current version for optimistic concurrency check', example: 1 },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  department: { type: 'string', enum: ['PRODUCT', 'UIUX', 'FRONTEND', 'BACKEND', 'CLIENT_GUEST'] },
                  status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DO'] },
                  isClientVisible: { type: 'boolean' },
                  assigneeId: { type: 'string', format: 'uuid', nullable: true },
                  attachmentUrl: { type: 'string', nullable: true },
                  prerequisiteTaskIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
                },
              },
            },
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  version: { type: 'integer', example: 1 },
                  status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DO'] },
                  file: { type: 'string', format: 'binary', description: 'Physical file uploaded to Cloudinary folder interview-nodewave' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Task updated successfully' },
          403: { description: 'Forbidden — CLIENT user or department mismatch for INTERNAL' },
          409: { description: 'Concurrency conflict — version mismatch', content: { 'application/json': { schema: { $ref: '#/components/schemas/ConcurrencyConflictResponse' } } } },
          422: { description: 'Task blocked — prerequisite tasks incomplete', content: { 'application/json': { schema: { $ref: '#/components/schemas/TaskBlockedErrorResponse' } } } },
          404: { description: 'Task not found' },
        },
      },
      delete: {
        tags: ['Task', 'PM'],
        summary: 'Soft Delete Task (PM Only)',
        description: 'Soft delete task record setting deletedAt timestamp and writing TaskAuditLog entry',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Task soft-deleted successfully' },
          403: { description: 'Forbidden — PM role required' },
          404: { description: 'Task not found' },
        },
      },
    },
    '/api/tasks/{id}/dependencies': {
      post: {
        tags: ['Task', 'PM'],
        summary: 'Link Task Dependency (PM Only)',
        description: 'Link prerequisite task dependency to target task',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['prerequisiteId'],
                properties: {
                  prerequisiteId: { type: 'string', format: 'uuid' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Dependency linked successfully' },
          400: { description: 'Bad request or cyclic dependency' },
          403: { description: 'Forbidden — PM role required' },
        },
      },
    },
    '/api/tasks/{id}/dependencies/{dependencyId}': {
      delete: {
        tags: ['Task', 'PM'],
        summary: 'Unlink Task Dependency (PM Only)',
        description: 'Remove prerequisite dependency link',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'dependencyId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Dependency unlinked successfully' },
          403: { description: 'Forbidden — PM role required' },
        },
      },
    },

    /* ========================================================================
       MODULE & TABEL: Audit Logs & Standup Summary
       ======================================================================== */
    '/api/projects/{projectId}/audit-logs': {
      get: {
        tags: ['Audit', 'PM'],
        summary: 'Get Audit Log History (PM Only)',
        description: 'Retrieve paginated immutable audit log history for project ordered by createdAt DESC with user details via ezfilter contract',
        parameters: [
          { name: 'projectId', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'rows', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'orderKey', in: 'query', schema: { type: 'string', default: 'createdAt' } },
          { name: 'orderRule', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
          { name: 'filters', in: 'query', schema: { type: 'string' }, description: 'JSON string of exact match filters' },
          { name: 'searchFilters', in: 'query', schema: { type: 'string' }, description: 'JSON string of partial search filters' },
        ],
        responses: {
          200: {
            description: 'Paginated audit log entries envelope',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Audit logs retrieved successfully' },
                    data: {
                      type: 'object',
                      properties: {
                        data: { type: 'array', items: { $ref: '#/components/schemas/TaskAuditLog' } },
                        meta: {
                          type: 'object',
                          properties: {
                            page: { type: 'integer', example: 1 },
                            rows: { type: 'integer', example: 10 },
                            totalRows: { type: 'integer', example: 1 },
                            totalPages: { type: 'integer', example: 1 },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          403: { description: 'Forbidden — PM role required (INTERNAL & CLIENT forbidden)' },
          404: { description: 'Project not found' },
        },
      },
    },
    '/api/projects/{projectId}/standup-summary': {
      get: {
        tags: ['Audit', 'PM', 'INTERNAL'],
        summary: 'Get Daily Standup Summary (PM & INTERNAL)',
        description: 'Summarize 24-hour TaskAuditLog entries into completedYesterday & blockedToday grouped by department',
        parameters: [
          { name: 'projectId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Daily standup summary JSON payload' },
          403: { description: 'Forbidden — CLIENT users forbidden' },
          404: { description: 'Project not found' },
        },
      },
    },
  },
};
