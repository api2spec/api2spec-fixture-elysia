# api2spec-fixture-elysia

An Elysia (TypeScript/Bun) API fixture for testing api2spec.

## Prerequisites

- [Bun](https://bun.sh/) runtime

## Installation

```bash
bun install
```

## Running the Server

### Development (with hot reload)

```bash
bun run dev
```

### Production

```bash
bun run start
```

The server will start on http://localhost:8080.

## Available Endpoints

### Health

- `GET /health` - Health check
- `GET /health/ready` - Readiness check

### Users

- `GET /users` - List all users
- `GET /users/:id` - Get a user by ID
- `POST /users` - Create a new user
- `PUT /users/:id` - Update a user
- `DELETE /users/:id` - Delete a user
- `GET /users/:userId/posts` - Get posts by user

### Posts

- `GET /posts` - List all posts
- `GET /posts/:id` - Get a post by ID
- `POST /posts` - Create a new post
