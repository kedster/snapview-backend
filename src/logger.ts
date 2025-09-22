/**
 * Structured logging utility for SnapView Backend
 * Provides consistent logging with correlation IDs and structured data
 */

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error'
}

export interface LogContext {
  correlationId?: string;
  userId?: string;
  operation?: string;
  metadata?: Record<string, any>;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

export class Logger {
  private static instance: Logger;
  
  private constructor() {}
  
  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  /**
   * Generate a correlation ID for tracking requests
   */
  generateCorrelationId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Log a structured message
   */
  private log(level: LogLevel, message: string, context?: LogContext, error?: Error): void {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
    };

    if (context) {
      logEntry.context = context;
    }

    if (error) {
      logEntry.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    // In Cloudflare Workers, console.log outputs to the logs
    console.log(JSON.stringify(logEntry));
  }

  debug(message: string, context?: LogContext): void {
    this.log(LogLevel.DEBUG, message, context);
  }

  info(message: string, context?: LogContext): void {
    this.log(LogLevel.INFO, message, context);
  }

  warn(message: string, context?: LogContext, error?: Error): void {
    this.log(LogLevel.WARN, message, context, error);
  }

  error(message: string, context?: LogContext, error?: Error): void {
    this.log(LogLevel.ERROR, message, context, error);
  }

  /**
   * Log database operation start
   */
  logDatabaseOperation(operation: string, query: string, params?: any[], context?: LogContext): void {
    this.info(`Database operation started: ${operation}`, {
      ...context,
      operation,
      metadata: {
        query,
        params: params || [],
        type: 'database_operation_start'
      }
    });
  }

  /**
   * Log database operation success
   */
  logDatabaseSuccess(operation: string, context?: LogContext, metadata?: Record<string, any>): void {
    this.info(`Database operation completed successfully: ${operation}`, {
      ...context,
      operation,
      metadata: {
        ...metadata,
        type: 'database_operation_success'
      }
    });
  }

  /**
   * Log database operation error
   */
  logDatabaseError(operation: string, error: Error, context?: LogContext): void {
    this.error(`Database operation failed: ${operation}`, {
      ...context,
      operation,
      metadata: {
        type: 'database_operation_error'
      }
    }, error);
  }

  /**
   * Log request start
   */
  logRequestStart(method: string, path: string, context?: LogContext): void {
    this.info(`Request started: ${method} ${path}`, {
      ...context,
      metadata: {
        method,
        path,
        type: 'request_start'
      }
    });
  }

  /**
   * Log request completion
   */
  logRequestComplete(method: string, path: string, status: number, context?: LogContext): void {
    this.info(`Request completed: ${method} ${path} -> ${status}`, {
      ...context,
      metadata: {
        method,
        path,
        status,
        type: 'request_complete'
      }
    });
  }

  /**
   * Log validation error
   */
  logValidationError(field: string, value: any, reason: string, context?: LogContext): void {
    this.warn(`Validation error: ${field} - ${reason}`, {
      ...context,
      metadata: {
        field,
        value,
        reason,
        type: 'validation_error'
      }
    });
  }
}

// Export singleton instance
export const logger = Logger.getInstance();