# Enhanced Error Handling and Logging

This document describes the enhanced error handling and structured logging system implemented in SnapView Backend.

## Overview

The SnapView Backend now includes comprehensive error handling and structured logging to improve debugging capabilities and production monitoring. All critical operations are logged with correlation IDs for request tracking, and errors include detailed context information.

## Structured Logging

### Logger Features

- **Correlation IDs**: Every request gets a unique correlation ID for tracking across logs
- **JSON Structure**: All logs are JSON-formatted for easy parsing and analysis
- **Multiple Log Levels**: DEBUG, INFO, WARN, ERROR
- **Contextual Metadata**: Rich context information for better debugging

### Log Levels

- `DEBUG`: Development debugging information (JSON parsing success, etc.)
- `INFO`: General operational information (request start/end, successful operations)
- `WARN`: Warning conditions (validation errors, not found errors)
- `ERROR`: Error conditions (database errors, system errors)

### Example Log Entry

```json
{
  "timestamp": "2025-09-22T22:48:39.018Z",
  "level": "info",
  "message": "Database operation completed successfully: getAllComments",
  "context": {
    "correlationId": "req_1758581318999_vap74tcfo",
    "operation": "getAllComments",
    "metadata": {
      "resultCount": 3,
      "type": "database_operation_success"
    }
  }
}
```

## Enhanced Error Responses

### Error Response Format

All API errors now include:

```json
{
  "error": "ERROR_CODE",
  "correlationId": "req_1758581342215_x1o58tlcr",
  "message": "Human readable error message",
  "details": {
    "operation": "getComment",
    "timestamp": "2025-09-22T22:49:02.221Z",
    "context": {
      "commentId": 999
    }
  }
}
```

### Error Categories

#### Validation Errors (400)
- `INVALID_ID`: Invalid comment ID format
- `INVALID_JSON`: Malformed JSON request body  
- `MISSING_FIELDS`: Required fields missing
- `NO_UPDATES`: No update fields provided

#### Client Errors (404, 405)
- `NOT_FOUND`: Resource not found
- `METHOD_NOT_ALLOWED`: HTTP method not supported

#### Server Errors (500)
- `DATABASE_ERROR`: Database operation failed
- `CREATE_FAILED`: Failed to create resource
- `UPDATE_FAILED`: Failed to update resource
- `INTERNAL_ERROR`: Unexpected system error

## Database Operation Logging

### Operation Lifecycle

Every database operation is logged through its complete lifecycle:

1. **Operation Start**: Logs the SQL query and parameters
2. **Operation Success**: Logs results and metadata
3. **Operation Error**: Logs full error details with stack trace

### Example Database Operation Logs

```json
// Operation Start
{
  "timestamp": "2025-09-22T22:49:25.139Z",
  "level": "info",
  "message": "Database operation started: createComment",
  "context": {
    "correlationId": "req_1758581365139_c6yfv10xp",
    "operation": "createComment",
    "metadata": {
      "query": "INSERT INTO comments (author, content) VALUES (?, ?) RETURNING *",
      "params": ["TestUser", "This is a test comment with enhanced logging"],
      "type": "database_operation_start"
    }
  }
}

// Operation Success
{
  "timestamp": "2025-09-22T22:49:25.146Z",
  "level": "info",
  "message": "Database operation completed successfully: createComment",
  "context": {
    "correlationId": "req_1758581365139_c6yfv10xp",
    "operation": "createComment",
    "metadata": {
      "commentId": 4,
      "author": "TestUser",
      "type": "database_operation_success"
    }
  }
}
```

## Request Lifecycle Logging

### Request Tracking

Every HTTP request is tracked from start to completion:

1. **Request Start**: Method, path, and correlation ID
2. **Request Complete**: Status code and timing information

### Example Request Logs

```json
// Request Start
{
  "timestamp": "2025-09-22T22:49:25.139Z",
  "level": "info", 
  "message": "Request started: POST /api/comments",
  "context": {
    "correlationId": "req_1758581365139_c6yfv10xp",
    "metadata": {
      "method": "POST",
      "path": "/api/comments",
      "type": "request_start"
    }
  }
}

// Request Complete
{
  "timestamp": "2025-09-22T22:49:25.146Z",
  "level": "info",
  "message": "Request completed: POST /api/comments -> 201",
  "context": {
    "correlationId": "req_1758581365139_c6yfv10xp",
    "metadata": {
      "method": "POST",
      "path": "/api/comments", 
      "status": 201,
      "type": "request_complete"
    }
  }
}
```

## Validation Error Logging

### Enhanced Validation

Validation errors now include:
- Field name that failed validation
- Provided value
- Specific reason for failure

### Example Validation Error

```json
{
  "timestamp": "2025-09-22T22:49:16.641Z",
  "level": "warn",
  "message": "Validation error: author - Author is required and cannot be empty",
  "context": {
    "correlationId": "req_1758581356640_rdpn606e6",
    "metadata": {
      "field": "author",
      "value": "",
      "reason": "Author is required and cannot be empty",
      "type": "validation_error"
    }
  }
}
```

## Production Debugging

### Using Correlation IDs

1. When an error occurs, note the `correlationId` from the error response
2. Search logs using the correlation ID to see the complete request flow
3. Trace through request start → database operations → errors → request end

### Log Analysis

Filter logs by:
- **Correlation ID**: Track specific requests
- **Operation**: Focus on specific database operations
- **Log Level**: Filter by severity (ERROR, WARN, etc.)
- **Type**: Filter by operation type (database_operation_error, validation_error, etc.)

## Monitoring and Alerting

### Key Metrics to Monitor

- Error rate by endpoint
- Database operation success/failure rates
- Response time patterns
- Validation error frequency

### Alert Conditions

Consider setting up alerts for:
- High error rates (>5% in 5 minutes)
- Database operation failures
- Repeated validation errors
- Unhandled errors (`INTERNAL_ERROR`)

## Integration with Cloudflare

In Cloudflare Workers, these structured logs are available through:
- Real-time logs via `wrangler tail`
- Cloudflare Dashboard logs
- Log forwarding to external systems (when configured)

Example command to view real-time logs:
```bash
npx wrangler tail --format=pretty
```