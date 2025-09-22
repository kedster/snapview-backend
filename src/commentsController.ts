import { Comment, CreateCommentRequest, UpdateCommentRequest } from './types';
import { jsonResponse, errorResponse, parseJsonBody, databaseErrorResponse } from './utils';
import { logger, LogContext } from './logger';

export class CommentsController {
  constructor(private db: D1Database) {}

  // GET /api/comments - List all comments
  async getAllComments(context?: LogContext): Promise<Response> {
    const operation = 'getAllComments';
    const query = 'SELECT * FROM comments ORDER BY id DESC';
    
    logger.logDatabaseOperation(operation, query, [], context);
    
    try {
      const stmt = this.db.prepare(query);
      const { results } = await stmt.all<Comment>();
      
      logger.logDatabaseSuccess(operation, context, { 
        resultCount: results.length 
      });
      
      logger.info('Comments retrieved successfully', {
        ...context,
        operation,
        metadata: {
          count: results.length,
          type: 'operation_success'
        }
      });
      
      return jsonResponse(results);
    } catch (error) {
      return databaseErrorResponse(operation, error as Error, context, 'Failed to fetch comments');
    }
  }

  // GET /api/comments/:id - Get specific comment
  async getComment(id: string, context?: LogContext): Promise<Response> {
    const operation = 'getComment';
    
    const commentId = parseInt(id);
    if (isNaN(commentId)) {
      logger.logValidationError('id', id, 'Comment ID must be a valid number', context);
      return errorResponse('INVALID_ID', 'Comment ID must be a number', 400, context, { providedId: id });
    }

    const query = 'SELECT * FROM comments WHERE id = ?';
    const params = [commentId];
    
    logger.logDatabaseOperation(operation, query, params, context);

    try {
      const stmt = this.db.prepare(query).bind(commentId);
      const result = await stmt.first<Comment>();
      
      if (!result) {
        logger.warn('Comment not found', {
          ...context,
          operation,
          metadata: {
            commentId,
            type: 'not_found'
          }
        });
        return errorResponse('NOT_FOUND', 'Comment not found', 404, context, { commentId });
      }
      
      logger.logDatabaseSuccess(operation, context, { commentId });
      
      logger.info('Comment retrieved successfully', {
        ...context,
        operation,
        metadata: {
          commentId,
          type: 'operation_success'
        }
      });
      
      return jsonResponse(result);
    } catch (error) {
      return databaseErrorResponse(operation, error as Error, context, 'Failed to fetch comment');
    }
  }

  // POST /api/comments - Create new comment
  async createComment(request: Request, context?: LogContext): Promise<Response> {
    const operation = 'createComment';
    
    logger.info('Creating new comment', {
      ...context,
      operation,
      metadata: {
        type: 'operation_start'
      }
    });
    
    const body = await parseJsonBody<CreateCommentRequest>(request, context);
    
    if (!body) {
      return errorResponse('INVALID_JSON', 'Invalid JSON in request body', 400, context);
    }

    // Enhanced validation with detailed logging
    const validationErrors: string[] = [];
    
    if (!body.author?.trim()) {
      validationErrors.push('author');
      logger.logValidationError('author', body.author, 'Author is required and cannot be empty', context);
    }
    
    if (!body.content?.trim()) {
      validationErrors.push('content');
      logger.logValidationError('content', body.content, 'Content is required and cannot be empty', context);
    }
    
    if (validationErrors.length > 0) {
      return errorResponse(
        'MISSING_FIELDS', 
        'Both author and content are required', 
        400, 
        context,
        { missingFields: validationErrors }
      );
    }

    const query = 'INSERT INTO comments (author, content) VALUES (?, ?) RETURNING *';
    const params = [body.author.trim(), body.content.trim()];
    
    logger.logDatabaseOperation(operation, query, params, context);

    try {
      const stmt = this.db.prepare(query).bind(...params);
      const result = await stmt.first<Comment>();
      
      if (!result) {
        logger.error('Comment creation failed: No result returned from database', {
          ...context,
          operation,
          metadata: {
            type: 'create_failed_no_result'
          }
        });
        return errorResponse('CREATE_FAILED', 'Failed to create comment', 500, context);
      }
      
      logger.logDatabaseSuccess(operation, context, { 
        commentId: result.id,
        author: result.author
      });
      
      logger.info('Comment created successfully', {
        ...context,
        operation,
        metadata: {
          commentId: result.id,
          author: result.author,
          contentLength: result.content.length,
          type: 'operation_success'
        }
      });
      
      return jsonResponse(result, 201);
    } catch (error) {
      return databaseErrorResponse(operation, error as Error, context, 'Failed to create comment');
    }
  }

  // PUT /api/comments/:id - Update existing comment
  async updateComment(id: string, request: Request, context?: LogContext): Promise<Response> {
    const operation = 'updateComment';
    
    const commentId = parseInt(id);
    if (isNaN(commentId)) {
      logger.logValidationError('id', id, 'Comment ID must be a valid number', context);
      return errorResponse('INVALID_ID', 'Comment ID must be a number', 400, context, { providedId: id });
    }

    logger.info('Updating comment', {
      ...context,
      operation,
      metadata: {
        commentId,
        type: 'operation_start'
      }
    });

    const body = await parseJsonBody<UpdateCommentRequest>(request, context);
    
    if (!body) {
      return errorResponse('INVALID_JSON', 'Invalid JSON in request body', 400, context);
    }

    // Enhanced validation with detailed logging
    const hasAuthor = body.author?.trim();
    const hasContent = body.content?.trim();
    
    if (!hasAuthor && !hasContent) {
      logger.logValidationError(
        'updateFields', 
        body, 
        'At least one field (author or content) must be provided for update', 
        context
      );
      return errorResponse(
        'NO_UPDATES', 
        'At least one field (author or content) must be provided', 
        400, 
        context,
        { providedFields: Object.keys(body) }
      );
    }

    // First check if comment exists
    const existsQuery = 'SELECT id FROM comments WHERE id = ?';
    logger.logDatabaseOperation(`${operation}_check_exists`, existsQuery, [commentId], context);
    
    try {
      const existsStmt = this.db.prepare(existsQuery).bind(commentId);
      const exists = await existsStmt.first();
      
      if (!exists) {
        logger.warn('Comment not found for update', {
          ...context,
          operation,
          metadata: {
            commentId,
            type: 'not_found'
          }
        });
        return errorResponse('NOT_FOUND', 'Comment not found', 404, context, { commentId });
      }

      // Build dynamic update query
      const updates: string[] = [];
      const values: any[] = [];
      const updateFields: string[] = [];
      
      if (hasAuthor) {
        updates.push('author = ?');
        values.push(body.author!.trim());
        updateFields.push('author');
      }
      
      if (hasContent) {
        updates.push('content = ?');
        values.push(body.content!.trim());
        updateFields.push('content');
      }
      
      values.push(commentId);
      
      const updateQuery = `UPDATE comments SET ${updates.join(', ')} WHERE id = ? RETURNING *`;
      logger.logDatabaseOperation(operation, updateQuery, values, context);
      
      const updateStmt = this.db.prepare(updateQuery).bind(...values);
      const result = await updateStmt.first<Comment>();
      
      if (!result) {
        logger.error('Comment update failed: No result returned from database', {
          ...context,
          operation,
          metadata: {
            commentId,
            updateFields,
            type: 'update_failed_no_result'
          }
        });
        return errorResponse('UPDATE_FAILED', 'Failed to update comment', 500, context);
      }
      
      logger.logDatabaseSuccess(operation, context, { 
        commentId: result.id,
        updatedFields: updateFields
      });
      
      logger.info('Comment updated successfully', {
        ...context,
        operation,
        metadata: {
          commentId: result.id,
          updatedFields: updateFields,
          type: 'operation_success'
        }
      });
      
      return jsonResponse(result);
    } catch (error) {
      return databaseErrorResponse(operation, error as Error, context, 'Failed to update comment');
    }
  }

  // DELETE /api/comments/:id - Delete comment
  async deleteComment(id: string, context?: LogContext): Promise<Response> {
    const operation = 'deleteComment';
    
    const commentId = parseInt(id);
    if (isNaN(commentId)) {
      logger.logValidationError('id', id, 'Comment ID must be a valid number', context);
      return errorResponse('INVALID_ID', 'Comment ID must be a number', 400, context, { providedId: id });
    }

    logger.info('Deleting comment', {
      ...context,
      operation,
      metadata: {
        commentId,
        type: 'operation_start'
      }
    });

    try {
      // First check if comment exists and get it
      const selectQuery = 'SELECT * FROM comments WHERE id = ?';
      logger.logDatabaseOperation(`${operation}_select`, selectQuery, [commentId], context);
      
      const selectStmt = this.db.prepare(selectQuery).bind(commentId);
      const comment = await selectStmt.first<Comment>();
      
      if (!comment) {
        logger.warn('Comment not found for deletion', {
          ...context,
          operation,
          metadata: {
            commentId,
            type: 'not_found'
          }
        });
        return errorResponse('NOT_FOUND', 'Comment not found', 404, context, { commentId });
      }

      // Delete the comment
      const deleteQuery = 'DELETE FROM comments WHERE id = ?';
      logger.logDatabaseOperation(`${operation}_delete`, deleteQuery, [commentId], context);
      
      const deleteStmt = this.db.prepare(deleteQuery).bind(commentId);
      const deleteResult = await deleteStmt.run();
      
      logger.logDatabaseSuccess(operation, context, { 
        commentId,
        deletedComment: {
          id: comment.id,
          author: comment.author,
          contentLength: comment.content.length
        }
      });
      
      logger.info('Comment deleted successfully', {
        ...context,
        operation,
        metadata: {
          commentId,
          author: comment.author,
          type: 'operation_success'
        }
      });
      
      return jsonResponse({ 
        message: 'Comment deleted successfully', 
        deleted: comment 
      });
    } catch (error) {
      return databaseErrorResponse(operation, error as Error, context, 'Failed to delete comment');
    }
  }
}