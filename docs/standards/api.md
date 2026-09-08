Of course. Here is the summary of REST API JSON response structures, including pagination metadata for success status codes and standard error formatting, presented in Markdown.

## 🚀 REST API JSON Response Structure Summary

This summary outlines the standard JSON body structure for common HTTP status codes, prioritizing the inclusion of **pagination metadata** for successful array retrieval and using the **RFC 9457 Problem Details** standard for errors.

-----

## ✅ Success Responses (2xx)

Success responses that return a collection of resources (and thus require pagination) should use a wrapper object with `data` and `meta` fields.

### **200 OK (Paginated Array Response)**

| Field | Type | Description |
| :--- | :--- | :--- |
| **data** | Array | The array of resources returned for the current page. |
| **meta** | Object | An object containing overall metadata, primarily for pagination. |

**Example JSON Body (GET /users?page=2\&limit=25):**

```json
HTTP/1.1 200 OK
Content-Type: application/json

{
  "data": [
    { "id": <<uuid>>, "name": "User C" },
    { "id": <<uuid>>, "name": "User D" }
  ],
  "meta": {
    "pagination": {
      "totalItems": 150,
      "itemsPerPage": 25,
      "totalPages": 6,
      "currentPage": 2,
    }
  }
}
```


**Example JSON Body (GET /users/<id>):**

```json
HTTP/1.1 200 OK
Content-Type: application/json

{
  "data": {
    "id": <<uuid>>,
    "name": "User C"
  }
}
```


**Example JSON Body (POST /users):**

```json
HTTP/1.1 201 Created
Content-Type: application/json

{
  "data": {
    "id": <<uuid>>,
    "name": "User C"
  }
}
```

**Example JSON Body (PUT /users/<id>):**

```json
HTTP/1.1 204 No Content
Content-Type: application/json

```

### **Other Success Codes**

| Status Code | Action | Body Structure | Description |
| :---: | :--- | :--- | :--- |
| **200 OK** | Single GET/PUT/PATCH | The **Resource Object** itself. | Successful retrieval or general update. |
| **201 Created** | POST | The **newly created Resource Object**. | Successful creation of a new resource. |
| **204 No Content** | DELETE | **Empty Body** | Successful deletion or update with no content to return. |

-----

## ❌ Error Responses (4xx & 5xx)

All error responses should use the standard **RFC 9457 Problem Details** format to ensure consistency and machine-readability. The media type for this is typically `application/problem+json`.

### **400 Bad Request / 404 Not Found / 500 Internal Server Error**

| Field | Type | Description |
| :--- | :--- | :--- |
| **type** | String (URI) | A URI identifying the problem type (often a link to docs). |
| **title** | String | A short, human-readable summary of the problem. |
| **status** | Integer | The HTTP status code of the response (e.g., `400`). |
| **detail** | String | A specific, human-readable explanation of this particular occurrence. |
| **instance** | String (URI) | An optional URI identifying the specific occurrence (e.g., the requested path). |
| **[Custom Fields]** | Any | Use custom fields (e.g., `errors` or `traceId`) for specific context. |

**Example JSON Body (400 Bad Request):**

```json
HTTP/1.1 400 Bad Request
Content-Type: application/problem+json

{
  "title": "Validation Failed",
  "status": 400,
  "detail": "Input validation failed on the 'user' object.",
  "instance": "/v1/users",
  "errors": [
    {
      "field": "email",
      "message": "Email address is already in use."
    },
    {
      "field": "password",
      "message": "Password must contain a symbol and a number."
    }
  ]
}
```


**Example JSON Body (422 Unprocessable Entity):**

```json
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/problem+json

{
  "title": "Validation Failed",
  "status": 422,
  "detail": "Input validation failed on the 'user' object.",
  "instance": "/v1/users",
  "errors": [
    {
      "field": "email",
      "message": "Email address is already in use."
    },
    {
      "field": "password",
      "message": "Password must contain a symbol and a number."
    }
  ]
}
```


**Example JSON Body (404 Not Found):**

```json
HTTP/1.1 404 Not Found
Content-Type: application/problem+json

{
  "title": "Not Found",
  "status": 404,
  "detail": "The requested resource was not found.",
  "instance": "/v1/users"
}
```


**Example JSON Body (409 Conflict):**

```json
HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{
  "title": "Conflict",
  "status": 409,
  "detail": "The requested resource is in conflict with the current state.",
  "instance": "/v1/users"
}
```

**Example JSON Body (401 UnAuthenticated):**

```json
HTTP/1.1 401 UnAuthenticated
Content-Type: application/problem+json

{
  "type": "https://api.example.com/probs/unauthenticated",
  "title": "Unauthenticated",
  "status": 401,
  "detail": "Authentication credentials were not provided or are invalid."
}
```


**Example JSON Body (403 Forbidden):**

```json
HTTP/1.1 403 Forbidden
Content-Type: application/problem+json

{
  "title": "Forbidden",
  "status": 403,
  "detail": "You do not have permission to access this resource."
}
```


**Example JSON Body (500 Internal Server Error):**

```json
HTTP/1.1 500 Internal Server Error
Content-Type: application/problem+json

{
  "title": "Internal Server Error",
  "status": 500,
  "detail": "An unexpected server condition prevented the request from being fulfilled. Please contact support with the request ID.",
  "requestId": "uuid",
  "error_code": "error_code"
}
```
