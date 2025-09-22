import { renderHtml } from "./renderHtml";
import { CommentsController } from "./commentsController";
import { errorResponse, databaseErrorResponse } from "./utils";
import { logger } from "./logger";

export default {
  async fetch(request, env) {
    const correlationId = logger.generateCorrelationId();
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // Log request start
    logger.logRequestStart(method, path, { correlationId });

    // Handle CORS preflight requests
    if (method === 'OPTIONS') {
      logger.info('CORS preflight request handled', {
        correlationId,
        metadata: {
          type: 'cors_preflight'
        }
      });
      
      const response = new Response(null, {
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'access-control-allow-headers': 'content-type',
        },
      });
      
      logger.logRequestComplete(method, path, 200, { correlationId });
      return response;
    }

    try {
      // Initialize comments controller
      const commentsController = new CommentsController(env.DB);
      const context = { correlationId };

      // API routes
      if (path.startsWith('/api/comments')) {
        const pathParts = path.split('/');
        
        if (path === '/api/comments') {
          // /api/comments routes
          let response: Response;
          switch (method) {
            case 'GET':
              response = await commentsController.getAllComments(context);
              break;
            case 'POST':
              response = await commentsController.createComment(request, context);
              break;
            default:
              logger.warn(`Method not allowed: ${method} for ${path}`, {
                ...context,
                metadata: {
                  type: 'method_not_allowed'
                }
              });
              response = errorResponse('METHOD_NOT_ALLOWED', `Method ${method} not allowed`, 405, context);
          }
          
          logger.logRequestComplete(method, path, response.status, context);
          return response;
          
        } else if (pathParts.length === 4 && pathParts[3]) {
          // /api/comments/:id routes
          const commentId = pathParts[3];
          let response: Response;
          
          switch (method) {
            case 'GET':
              response = await commentsController.getComment(commentId, context);
              break;
            case 'PUT':
              response = await commentsController.updateComment(commentId, request, context);
              break;
            case 'DELETE':
              response = await commentsController.deleteComment(commentId, context);
              break;
            default:
              logger.warn(`Method not allowed: ${method} for ${path}`, {
                ...context,
                metadata: {
                  commentId,
                  type: 'method_not_allowed'
                }
              });
              response = errorResponse('METHOD_NOT_ALLOWED', `Method ${method} not allowed`, 405, context);
          }
          
          logger.logRequestComplete(method, path, response.status, context);
          return response;
          
        } else {
          logger.warn(`API endpoint not found: ${path}`, {
            ...context,
            metadata: {
              type: 'api_endpoint_not_found'
            }
          });
          const response = errorResponse('NOT_FOUND', 'API endpoint not found', 404, context);
          logger.logRequestComplete(method, path, response.status, context);
          return response;
        }
      }

      // Original HTML page route
      if (path === '/' && method === 'GET') {
        try {
          logger.logDatabaseOperation('homepage_comments', 'SELECT * FROM comments LIMIT 3', [], context);
          
          const stmt = env.DB.prepare("SELECT * FROM comments LIMIT 3");
          const { results } = await stmt.all();

          logger.logDatabaseSuccess('homepage_comments', context, { 
            resultCount: results.length 
          });

          logger.info('Homepage rendered successfully', {
            ...context,
            metadata: {
              commentCount: results.length,
              type: 'homepage_render'
            }
          });

          const response = new Response(renderHtml(JSON.stringify(results, null, 2)), {
            headers: {
              "content-type": "text/html",
            },
          });
          
          logger.logRequestComplete(method, path, 200, context);
          return response;
          
        } catch (error) {
          logger.error('Failed to render homepage', context, error as Error);
          const response = databaseErrorResponse('homepage_comments', error as Error, context, 'Failed to load homepage');
          logger.logRequestComplete(method, path, response.status, context);
          return response;
        }
      }

      // 404 for all other routes
      logger.warn(`Route not found: ${path}`, {
        ...context,
        metadata: {
          type: 'route_not_found'
        }
      });
      const response = errorResponse('NOT_FOUND', 'Route not found', 404, context);
      logger.logRequestComplete(method, path, response.status, context);
      return response;
      
    } catch (globalError) {
      // Global error handler
      logger.error('Unhandled error in request processing', { correlationId }, globalError as Error);
      
      const response = errorResponse(
        'INTERNAL_ERROR',
        'An unexpected error occurred while processing your request',
        500,
        { correlationId },
        {
          type: 'unhandled_error'
        }
      );
      
      logger.logRequestComplete(method, path, 500, { correlationId });
      return response;
    }
  },
} satisfies ExportedHandler<Env>;
