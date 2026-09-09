# API Response Standard

Generic REST response shapes: success envelopes with pagination metadata, and RFC 9457 Problem Details for errors. Applies regardless of the project's actual resources — examples below use a generic `users` resource; substitute the real one.

## Success Responses (2xx)

### 200 OK — paginated collection

Collections use a `data`/`meta` envelope.

**`GET /users?page=2&limit=25`**
```json
HTTP/1.1 200 OK
Content-Type: application/json

{
  "data": [
    { "id": "<uuid>", "name": "User C" },
    { "id": "<uuid>", "name": "User D" }
  ],
  "meta": {
    "pagination": {
      "totalItems": 150,
      "itemsPerPage": 25,
      "totalPages": 6,
      "currentPage": 2
    }
  }
}
```

### 200 OK — single resource

**`GET /users/:id`**
```json
HTTP/1.1 200 OK
Content-Type: application/json

{
  "data": { "id": "<uuid>", "name": "User C" }
}
```

### 201 Created

**`POST /users`**
```json
HTTP/1.1 201 Created
Content-Type: application/json

{
  "data": { "id": "<uuid>", "name": "User C" }
}
```

### 204 No Content

**`PUT /users/:id`** (or `DELETE /users/:id`) — empty body.

### Status code summary

| Status | Action | Body |
|:---:|---|---|
| 200 | Single GET/PUT/PATCH | The resource object |
| 201 | POST | The newly created resource object |
| 204 | DELETE, or update with nothing to return | Empty body |

## Error Responses (4xx & 5xx)

All errors use **RFC 9457 Problem Details**, media type `application/problem+json`.

| Field | Type | Description |
|---|---|---|
| `type` | string (URI) | Identifies the problem type — a docs link, or `about:blank` if none exists yet |
| `title` | string | Short, human-readable summary |
| `status` | integer | The HTTP status code |
| `detail` | string | Explanation specific to this occurrence |
| `instance` | string (URI) | Optional — identifies this specific occurrence (e.g. the request path) |
| *(custom fields)* | any | e.g. `errors` for validation details, `requestId` for tracing |

### 400 Bad Request / 422 Unprocessable Entity — validation failure

```json
HTTP/1.1 400 Bad Request
Content-Type: application/problem+json

{
  "title": "Validation Failed",
  "status": 400,
  "detail": "Input validation failed on the 'user' object.",
  "instance": "/users",
  "errors": [
    { "field": "email", "message": "Email address is already in use." },
    { "field": "password", "message": "Password must contain a symbol and a number." }
  ]
}
```

Use `422` instead of `400` when the request is well-formed JSON but semantically invalid (the project should pick one convention and apply it consistently — don't mix both for the same kind of failure).

### 401 Unauthenticated

```json
HTTP/1.1 401 Unauthorized
Content-Type: application/problem+json

{
  "type": "https://api.example.com/probs/unauthenticated",
  "title": "Unauthenticated",
  "status": 401,
  "detail": "Authentication credentials were not provided or are invalid."
}
```

Only applicable to projects with auth — see `docs/standards/backend.md`'s Auth section and `README.md`'s Tech Stack.

### 403 Forbidden

```json
HTTP/1.1 403 Forbidden
Content-Type: application/problem+json

{
  "title": "Forbidden",
  "status": 403,
  "detail": "You do not have permission to access this resource."
}
```

### 404 Not Found

```json
HTTP/1.1 404 Not Found
Content-Type: application/problem+json

{
  "title": "Not Found",
  "status": 404,
  "detail": "The requested resource was not found.",
  "instance": "/users/:id"
}
```

### 409 Conflict

```json
HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{
  "title": "Conflict",
  "status": 409,
  "detail": "The requested resource is in conflict with the current state."
}
```

### 500 Internal Server Error

```json
HTTP/1.1 500 Internal Server Error
Content-Type: application/problem+json

{
  "title": "Internal Server Error",
  "status": 500,
  "detail": "An unexpected server condition prevented the request from being fulfilled. Please contact support with the request ID.",
  "requestId": "<uuid>"
}
```

`requestId` should trace back to the request-ID middleware's log correlation (`docs/standards/backend.md`'s Logging section) — always include it on 5xx so a report can be matched to server logs.
