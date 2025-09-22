import { ApiError } from './types';
import { logger, LogContext } from './logger';

// Helper function to create JSON responses
export function jsonResponse(data: any, status: number = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'access-control-allow-headers': 'content-type',
    },
  });
}

// Enhanced helper function to create error responses with detailed context
export function errorResponse(
  error: string, 
  message?: string, 
  status: number = 400, 
  context?: LogContext,
  details?: Record<string, any>
): Response {
  const correlationId = context?.correlationId || logger.generateCorrelationId();
  
  const errorData: ApiError = { 
    error,
    correlationId
  };
  
  if (message) {
    errorData.message = message;
  }

  if (details || context?.operation) {
    errorData.details = {
      operation: context?.operation,
      timestamp: new Date().toISOString(),
      context: details
    };
  }

  // Log the error response for tracking
  logger.error(`Error response: ${error}`, {
    ...context,
    correlationId,
    metadata: {
      status,
      message,
      details,
      type: 'error_response'
    }
  });

  return jsonResponse(errorData, status);
}

// Enhanced helper function to parse JSON body safely with better error details
export async function parseJsonBody<T>(request: Request, context?: LogContext): Promise<T | null> {
  try {
    const contentType = request.headers.get('content-type');
    if (!contentType?.includes('application/json')) {
      logger.logValidationError(
        'content-type',
        contentType,
        'Request must have application/json content-type header',
        context
      );
      return null;
    }
    
    const body = await request.json() as T;
    
    logger.debug('JSON body parsed successfully', {
      ...context,
      metadata: {
        type: 'json_parse_success'
      }
    });
    
    return body;
  } catch (parseError) {
    const error = parseError as Error;
    logger.error('Failed to parse JSON body', context, error);
    return null;
  }
}

// Helper function to create database error response with proper logging
export function databaseErrorResponse(
  operation: string,
  error: Error,
  context?: LogContext,
  customMessage?: string
): Response {
  logger.logDatabaseError(operation, error, context);
  
  const message = customMessage || `Database operation failed: ${operation}`;
  
  return errorResponse(
    'DATABASE_ERROR',
    message,
    500,
    context,
    {
      operation,
      errorType: error.name,
      errorMessage: error.message
    }
  );
}