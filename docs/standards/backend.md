# Backend Architecture Documentation

## Overview
This document provides a comprehensive analysis of the Digital Wardrobe API backend codebase, covering folder structure, design patterns, component architecture, tech stack, and core standards.

## Folder Structure

```
api/
├── .env.example                    # Environment variables template
├── .eslintrc.js                     # ESLint configuration
├── .prettierrc                      # Prettier configuration
├── nest-cli.json                    # Nest CLI configuration
├── package.json                     # Project configuration and dependencies
├── tsconfig.json                    # TypeScript configuration
├── tsconfig.build.json              # Build-specific TypeScript configuration
├── jest.config.js                   # Testing configuration
├── README.md                        # Project documentation
├── TEST_COVERAGE_REPORT.md          # Test coverage reports
├── src/
│   ├── main.ts                      # Nest application bootstrap (entry point)
│   ├── app.module.ts                # Root application module
│   ├── core/                        # Core utilities and shared components
│   │   ├── base/
│   │   │   ├── base.repository.ts   # Abstract base repository (wraps Mongoose Model)
│   │   │   └── base.service.ts      # Abstract base service class
│   │   ├── config/
│   │   │   ├── configuration.ts     # Typed app configuration (env → config object)
│   │   │   └── validation.schema.ts # Joi/class-validator schema for env vars
│   │   ├── database/
│   │   │   └── database.module.ts   # MongooseModule.forRootAsync setup
│   │   ├── exceptions/
│   │   │   ├── http-exception.filter.ts  # Global exception filter (RFC 9457 shape)
│   │   │   └── custom-exceptions.ts      # Domain-specific exception classes
│   │   ├── interceptors/
│   │   │   ├── response.interceptor.ts   # Wraps success responses (`data`/`meta`)
│   │   │   └── logging.interceptor.ts    # Request/response logging
│   │   ├── middleware/
│   │   │   └── request-id.middleware.ts  # Request ID generation/propagation
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts         # Global authentication guard
│   │   │   └── roles.guard.ts            # Role-based access control
│   │   ├── decorators/
│   │   │   ├── current-user.decorator.ts # Extracts authenticated user from request
│   │   │   └── public.decorator.ts       # Marks a route as unauthenticated
│   │   ├── pipes/
│   │   │   └── parse-object-id.pipe.ts   # Validates/transforms MongoDB ObjectId params
│   │   └── logger/
│   │       └── logger.module.ts          # Structured logging (nestjs-pino/Winston)
│   ├── modules/                     # Feature modules
│   │   ├── auth/                    # Authentication module
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.controller.ts   # Route handlers
│   │   │   ├── auth.service.ts      # Business logic layer
│   │   │   ├── strategies/          # Passport strategies (jwt, jwt-refresh, local)
│   │   │   └── dto/                 # Data Transfer Objects
│   │   ├── users/                   # Users module (similar structure)
│   │   ├── profiles/                # Wardrobe profiles module
│   │   ├── clothing-items/          # Clothing items module
│   │   ├── outfits/                 # Outfits module
│   │   ├── search/                  # Cross-collection search module
│   │   └── uploads/                 # Cloudflare R2 presigned upload module
│   │       └── (each feature module additionally contains)
│   │           ├── schemas/<name>.schema.ts   # Mongoose schema + Document type
│   │           ├── dto/create-<name>.dto.ts   # Request/response DTOs
│   │           ├── dto/update-<name>.dto.ts
│   │           └── <name>.repository.ts       # Data access layer extending BaseRepository
│   └── scripts/                     # Utility scripts
│       ├── generate-module.ts       # Module generation script
│       └── seed.ts                  # Database seeding utility
└── test/                            # Test suite
    ├── jest-e2e.json                # E2E test configuration
    ├── app.e2e-spec.ts              # End-to-end API tests
    └── modules/                     # Module-specific unit tests (co-located *.spec.ts is also acceptable)
```

## Design Patterns

### 1. Repository Pattern
- **Implementation**: `BaseRepository<T>` abstract/generic class wrapping an injected Mongoose `Model<T>`, with concrete repositories per module
- **Purpose**: Encapsulates data access logic, provides clean separation between business logic and data persistence
- **Key Features**:
  - CRUD operations (Create, Read, Update, Delete) via Mongoose queries
  - Pagination support (`skip`/`limit`, or cursor-based for large collections)
  - Soft delete functionality (`deletedAt` filter applied by default)
  - Population of referenced documents (`populate()`) kept inside the repository layer

### 2. Service Layer Pattern
- **Implementation**: `BaseService` abstract class with business logic implementations
- **Purpose**: Contains business logic, orchestrates repository calls, handles complex operations
- **Key Features**:
  - Constructor-based dependency injection of repositories
  - Multi-document transaction management via Mongoose sessions (`startSession()`) where atomicity is required
  - Business rule validation
  - Cross-cutting concerns (logging, error handling)

### 3. Dependency Injection
- **Implementation**: Nest's built-in IoC container (`@Injectable()`, module `providers`/`exports`)
- **Purpose**: Loose coupling between components, easier testing and maintainability
- **Usage**: Services inject repositories, controllers inject services — all wired through each feature's `*.module.ts`

### 4. Data Transfer Object (DTO) Pattern
- **Implementation**: TypeScript classes decorated with `class-validator` and `class-transformer`, documented via `@nestjs/swagger`
- **Purpose**: Type safety, validation, serialization/deserialization
- **Key Features**:
  - Input validation via a global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`)
  - Field serialization (`ObjectId` → string, date formatting) via `class-transformer` `@Expose()`/`@Transform()`
  - Separate `Create*Dto`, `Update*Dto` (usually `PartialType(Create*Dto)`), and response DTOs per resource

### 5. Layered Architecture
```
Controller Layer (API) → Service Layer (Business Logic) → Repository Layer (Data Access) → Schema/Model Layer (MongoDB)
```

## Component Architecture

### Module Structure
Each feature module follows a consistent structure:

- **`schemas/<name>.schema.ts`**: Mongoose schema classes (`@Schema()`/`@Prop()`) with references, validators, and indexes
- **`dto/`**: DTO classes for API contracts
- **`<name>.repository.ts`**: Data access operations extending `BaseRepository`
- **`<name>.service.ts`**: Business logic extending `BaseService`
- **`<name>.controller.ts`**: Route definitions with guards and dependency injection
- **`<name>.module.ts`**: Wires controller, service, repository, and `MongooseModule.forFeature([...])` together

### Core Components

#### Database Layer
- **Mongoose ODM**: Schema definition and document modeling for MongoDB
- **MongoDB**: Primary database (Atlas in production, local/replica-set container in development)
- **Schema-level Validation**: Mongoose validators plus, where needed, MongoDB JSON Schema collection validators
- **Connection Management**: Single `MongooseModule.forRootAsync` connection configured from environment, with connection pooling handled by the driver

#### Authentication & Security
- **JWT Tokens**: Access (short-lived) and refresh (long-lived, rotated) token implementation via `@nestjs/jwt` + Passport strategies
- **Password Hashing**: bcrypt for secure password storage
- **Session Management**: Stateless access tokens; refresh tokens stored as httpOnly secure cookies (optionally tracked in a `refresh_tokens` collection for revocation)
- **Ownership Guards**: Custom guards (e.g. profile-ownership) enforce per-resource data isolation beyond simple authentication
- **CORS**: Cross-origin resource sharing configuration via `app.enableCors()`

#### API Framework
- **NestJS**: Opinionated, modular Node.js framework built on Express (or Fastify adapter)
- **Node.js**: JavaScript/TypeScript runtime
- **class-validator / class-transformer**: Data validation and serialization
- **OpenAPI/Swagger**: Automatic API documentation via `@nestjs/swagger`

#### Background Processing
- **`@nestjs/schedule`**: Cron-style scheduled tasks within the Nest process
- **BullMQ (Redis-backed)**: Queue-based async job processing for heavier or retryable work (e.g. image cleanup)
- **Async/await throughout**: Non-blocking I/O by default on the Node.js event loop

## Tech Stack

### Core Technologies
- **Language**: TypeScript 5.x
- **Runtime**: Node.js 20 LTS
- **Web Framework**: NestJS 10.x
- **Database**: MongoDB 7.x/8.x
- **ODM**: Mongoose 8.x (via `@nestjs/mongoose`)
- **Object Storage**: Cloudflare R2 (S3-compatible, accessed via AWS SDK v3)

### Security & Authentication
- **JWT**: `@nestjs/jwt` + `passport-jwt`
- **Password Hashing**: `bcrypt`
- **Auth Strategy**: `@nestjs/passport` with local + JWT (access/refresh) strategies

### Data Validation & Serialization
- **class-validator**: Decorator-based DTO validation
- **class-transformer**: Object transformation/serialization
- **@nestjs/config**: Environment configuration management with schema validation

### Development & Testing
- **Testing Framework**: Jest
- **E2E/HTTP Testing**: Supertest (via `@nestjs/testing`)
- **Mocking**: Jest built-in mocks / `jest-mock-extended`

### Code Quality
- **Linter**: ESLint with `@typescript-eslint`
- **Formatter**: Prettier
- **Type Checking**: `tsc --noEmit` in CI

### Background Tasks
- **Scheduler**: `@nestjs/schedule`
- **Queues**: BullMQ + Redis (where async/retryable processing is required)

### Configuration
- **Environment Management**: `@nestjs/config` with `.env` files
- **Schema Validation**: Joi (or class-validator-based config class) for required env vars

## Core Standards

### API Response Standards
The API follows RFC 9457 (Problem Details) for error responses and custom standards for success responses.

#### Success Responses
- **Single Resource**: Returned wrapped in a `data` object
- **Collections**: Wrapped in `data` array with `meta` pagination object
- **Creation**: Returns created resource with 201 status
- **Updates**: 204 No Content for successful updates (or 200 with the updated resource when the client needs it back)
- **Deletions**: 204 No Content for successful deletions

#### Error Responses
- **Format**: RFC 9457 Problem Details JSON
- **Fields**: `type`, `title`, `status`, `detail`, `instance`
- **Custom Fields**: `errors` array for validation details, `requestId` for tracing

See [API Standards](./api.md) for full response examples.

### Code Standards
- **Linting**: ESLint with `@typescript-eslint/recommended` and Nest-specific rules
- **Formatting**: Prettier (single quotes, trailing commas, 100 character print width)
- **Type Hints**: `strict: true` in `tsconfig.json`; avoid `any`
- **Barrel Files**: Used sparingly per module (`index.ts`) to keep public exports explicit

### Database Standards
- **Primary Keys**: MongoDB `ObjectId` (`_id`) by default, serialized as a string `id` in API responses via `class-transformer`
- **References**: Related documents referenced via `Types.ObjectId` + `ref`, populated on read; denormalize sparingly for read-heavy paths
- **Soft Deletes**: `deletedAt` timestamp field instead of hard deletion, excluded by default via repository-level query filters
- **Timestamps**: Mongoose `{ timestamps: true }` schema option for automatic `createdAt`/`updatedAt`
- **Indexing**: Strategic single-field and compound indexes on frequently queried fields (e.g. `{ profileId: 1, category: 1 }`); text indexes for search fields
- **Schema Evolution**: MongoDB is schemaless, so structural changes ship as backward-compatible code changes; use `migrate-mongo` only for one-off data migrations or index changes, not for structural DDL
- **Data Integrity**: Enforced at the application layer (Mongoose validators, DTO validation) since MongoDB does not provide foreign-key constraints

### Logging Standards
- **Structured Logging**: JSON-formatted logs (via `nestjs-pino` or Winston) with consistent fields across modules
- **Log Levels**: `debug`, `log`/`info`, `warn`, `error` appropriately used
- **Request Tracing**: Request ID generated in middleware and propagated through async context (e.g. `AsyncLocalStorage`/`nestjs-cls`) for correlation across a request's log lines
- **Security Logging**: Authentication events and failures logged

### Security Standards
- **Password Requirements**: Minimum 8 characters, bcrypt hashing (cost factor ≥ 12)
- **Token Expiration**: Access tokens (~15 minutes), refresh tokens (7–30 days, rotated on use)
- **CORS Configuration**: Environment-specific origin restrictions
- **Input Validation**: Global `ValidationPipe` applied to all inbound DTOs
- **NoSQL Injection Prevention**: Reject raw/user-controlled query operators (e.g. `$where`, unescaped `$regex`); validate and type-cast all query inputs via DTOs before they reach Mongoose
- **Rate Limiting**: `@nestjs/throttler` on sensitive endpoints (auth, uploads)

## Development Workflow

### Module Generation
- **Nest CLI**: `nest g resource <name>` scaffolds controller, service, module, and DTO boilerplate
- **Custom Script**: `scripts/generate-module.ts` layers the project's Repository/Service conventions on top of the CLI scaffold for consistency

### Testing Strategy
- **Unit Tests**: Service and repository logic tested in isolation with mocked dependencies (Jest)
- **Integration/E2E Tests**: Full HTTP request/response cycle tested via Supertest against an in-memory MongoDB instance (`mongodb-memory-server`)
- **Coverage**: Jest coverage reporting, tracked in `TEST_COVERAGE_REPORT.md`
- **Fixtures**: Shared test data/factories and a reusable `TestingModule` setup

### Deployment
- **Environment Configuration**: Environment-specific `.env` files, validated at boot by `@nestjs/config`
- **Index/Data Migrations**: `migrate-mongo` scripts run as an explicit deploy step, not automatically on every boot
- **Health Checks**: `@nestjs/terminus` endpoints for liveness/readiness (including MongoDB connectivity)
- **Graceful Shutdown**: `app.enableShutdownHooks()` for proper cleanup of DB connections and in-flight jobs on termination
