import { ApiError } from './types';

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

// Helper function to create error responses
export function errorResponse(error: string, message?: string, status: number = 400): Response {
  const errorData: ApiError = { error };
  if (message) {
    errorData.message = message;
  }
  return jsonResponse(errorData, status);
}

// Helper function to parse JSON body safely
export async function parseJsonBody<T>(request: Request): Promise<T | null> {
  try {
    const contentType = request.headers.get('content-type');
    if (!contentType?.includes('application/json')) {
      return null;
    }
    return await request.json() as T;
  } catch {
    return null;
  }
}