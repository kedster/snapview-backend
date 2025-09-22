import { Comment, CreateCommentRequest, UpdateCommentRequest } from './types';
import { jsonResponse, errorResponse, parseJsonBody } from './utils';

export class CommentsController {
  constructor(private db: D1Database) {}

  // GET /api/comments - List all comments
  async getAllComments(): Promise<Response> {
    try {
      const stmt = this.db.prepare('SELECT * FROM comments ORDER BY id DESC');
      const { results } = await stmt.all<Comment>();
      return jsonResponse(results);
    } catch (error) {
      return errorResponse('DATABASE_ERROR', 'Failed to fetch comments', 500);
    }
  }

  // GET /api/comments/:id - Get specific comment
  async getComment(id: string): Promise<Response> {
    const commentId = parseInt(id);
    if (isNaN(commentId)) {
      return errorResponse('INVALID_ID', 'Comment ID must be a number', 400);
    }

    try {
      const stmt = this.db.prepare('SELECT * FROM comments WHERE id = ?').bind(commentId);
      const result = await stmt.first<Comment>();
      
      if (!result) {
        return errorResponse('NOT_FOUND', 'Comment not found', 404);
      }
      
      return jsonResponse(result);
    } catch (error) {
      return errorResponse('DATABASE_ERROR', 'Failed to fetch comment', 500);
    }
  }

  // POST /api/comments - Create new comment
  async createComment(request: Request): Promise<Response> {
    const body = await parseJsonBody<CreateCommentRequest>(request);
    
    if (!body) {
      return errorResponse('INVALID_JSON', 'Invalid JSON in request body', 400);
    }

    if (!body.author?.trim() || !body.content?.trim()) {
      return errorResponse('MISSING_FIELDS', 'Both author and content are required', 400);
    }

    try {
      const stmt = this.db.prepare('INSERT INTO comments (author, content) VALUES (?, ?) RETURNING *')
        .bind(body.author.trim(), body.content.trim());
      const result = await stmt.first<Comment>();
      
      if (!result) {
        return errorResponse('CREATE_FAILED', 'Failed to create comment', 500);
      }
      
      return jsonResponse(result, 201);
    } catch (error) {
      return errorResponse('DATABASE_ERROR', 'Failed to create comment', 500);
    }
  }

  // PUT /api/comments/:id - Update existing comment
  async updateComment(id: string, request: Request): Promise<Response> {
    const commentId = parseInt(id);
    if (isNaN(commentId)) {
      return errorResponse('INVALID_ID', 'Comment ID must be a number', 400);
    }

    const body = await parseJsonBody<UpdateCommentRequest>(request);
    
    if (!body) {
      return errorResponse('INVALID_JSON', 'Invalid JSON in request body', 400);
    }

    if (!body.author?.trim() && !body.content?.trim()) {
      return errorResponse('NO_UPDATES', 'At least one field (author or content) must be provided', 400);
    }

    // First check if comment exists
    try {
      const existsStmt = this.db.prepare('SELECT id FROM comments WHERE id = ?').bind(commentId);
      const exists = await existsStmt.first();
      
      if (!exists) {
        return errorResponse('NOT_FOUND', 'Comment not found', 404);
      }

      // Build dynamic update query
      const updates: string[] = [];
      const values: any[] = [];
      
      if (body.author?.trim()) {
        updates.push('author = ?');
        values.push(body.author.trim());
      }
      
      if (body.content?.trim()) {
        updates.push('content = ?');
        values.push(body.content.trim());
      }
      
      values.push(commentId);
      
      const updateStmt = this.db.prepare(`UPDATE comments SET ${updates.join(', ')} WHERE id = ? RETURNING *`)
        .bind(...values);
      const result = await updateStmt.first<Comment>();
      
      if (!result) {
        return errorResponse('UPDATE_FAILED', 'Failed to update comment', 500);
      }
      
      return jsonResponse(result);
    } catch (error) {
      return errorResponse('DATABASE_ERROR', 'Failed to update comment', 500);
    }
  }

  // DELETE /api/comments/:id - Delete comment
  async deleteComment(id: string): Promise<Response> {
    const commentId = parseInt(id);
    if (isNaN(commentId)) {
      return errorResponse('INVALID_ID', 'Comment ID must be a number', 400);
    }

    try {
      // First check if comment exists and get it
      const selectStmt = this.db.prepare('SELECT * FROM comments WHERE id = ?').bind(commentId);
      const comment = await selectStmt.first<Comment>();
      
      if (!comment) {
        return errorResponse('NOT_FOUND', 'Comment not found', 404);
      }

      // Delete the comment
      const deleteStmt = this.db.prepare('DELETE FROM comments WHERE id = ?').bind(commentId);
      await deleteStmt.run();
      
      return jsonResponse({ message: 'Comment deleted successfully', deleted: comment });
    } catch (error) {
      return errorResponse('DATABASE_ERROR', 'Failed to delete comment', 500);
    }
  }
}