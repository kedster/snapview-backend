# Testing Documentation

This project includes comprehensive unit tests for database interactions using Vitest.

## Running Tests

```bash
# Run tests once
npm test

# Run tests in watch mode
npm run test:watch
```

## Test Structure

### Comments Service Tests (`tests/comments.test.ts`)

The test suite covers all database operations for the comments functionality:

#### Database Operations Tested:
- **Insert**: Creating new comments with validation
- **Retrieve**: Getting all comments, limited comments, and comments by ID
- **Update**: Modifying existing comment data
- **Delete**: Removing comments from the database

#### Test Categories:

1. **Insert Operations**
   - Successfully inserting single comments
   - Handling multiple inserts with incremental IDs
   - Validating returned data structure

2. **Read Operations**
   - Retrieving empty result sets
   - Getting all comments
   - Getting limited number of comments
   - Finding comments by ID (both existing and non-existing)

3. **Update Operations**
   - Updating existing comments
   - Handling updates to non-existent comments
   - Verifying data persistence after updates

4. **Delete Operations**
   - Deleting existing comments
   - Handling deletion of non-existent comments
   - Verifying data removal from database

5. **Security Tests**
   - SQL injection protection with special characters
   - Handling quotes, semicolons, and SQL keywords in input data

6. **Edge Cases**
   - Empty string handling
   - Very long input data
   - Boundary conditions

## Mock Database

The tests use a comprehensive mock implementation of the D1Database interface that:
- Maintains in-memory data storage for test isolation
- Simulates real database behavior including ID generation
- Handles all SQL operations (SELECT, INSERT, UPDATE, DELETE)
- Provides proper error handling and edge case simulation

## Test Coverage

The test suite ensures robust validation of:
- SQL query correctness
- Data integrity
- Error handling
- Security considerations
- Performance edge cases

All database operations are thoroughly tested to ensure the codebase is robust and behaves as expected.