// Types for the comments API
export interface Comment {
  id: number;
  author: string;
  content: string;
}

export interface CreateCommentRequest {
  author: string;
  content: string;
}

export interface UpdateCommentRequest {
  author?: string;
  content?: string;
}

export interface ApiError {
  error: string;
  message?: string;
  correlationId?: string;
  details?: {
    operation?: string;
    timestamp?: string;
    context?: Record<string, any>;
  };
}