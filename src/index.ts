import { renderHtml } from "./renderHtml";
import { CommentsController } from "./commentsController";
import { errorResponse } from "./utils";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // Handle CORS preflight requests
    if (method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'access-control-allow-headers': 'content-type',
        },
      });
    }

    // Initialize comments controller
    const commentsController = new CommentsController(env.DB);

    // API routes
    if (path.startsWith('/api/comments')) {
      const pathParts = path.split('/');
      
      if (path === '/api/comments') {
        // /api/comments routes
        switch (method) {
          case 'GET':
            return commentsController.getAllComments();
          case 'POST':
            return commentsController.createComment(request);
          default:
            return errorResponse('METHOD_NOT_ALLOWED', `Method ${method} not allowed`, 405);
        }
      } else if (pathParts.length === 4 && pathParts[3]) {
        // /api/comments/:id routes
        const commentId = pathParts[3];
        switch (method) {
          case 'GET':
            return commentsController.getComment(commentId);
          case 'PUT':
            return commentsController.updateComment(commentId, request);
          case 'DELETE':
            return commentsController.deleteComment(commentId);
          default:
            return errorResponse('METHOD_NOT_ALLOWED', `Method ${method} not allowed`, 405);
        }
      } else {
        return errorResponse('NOT_FOUND', 'API endpoint not found', 404);
      }
    }

    // Original HTML page route
    if (path === '/' && method === 'GET') {
      const stmt = env.DB.prepare("SELECT * FROM comments LIMIT 3");
      const { results } = await stmt.all();

      return new Response(renderHtml(JSON.stringify(results, null, 2)), {
        headers: {
          "content-type": "text/html",
        },
      });
    }

    // 404 for all other routes
    return errorResponse('NOT_FOUND', 'Route not found', 404);
  },
} satisfies ExportedHandler<Env>;
