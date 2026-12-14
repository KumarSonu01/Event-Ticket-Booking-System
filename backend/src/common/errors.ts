/** Error codes returned by the Stage Pass API. */
export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'DUPLICATE_EVENT_CODE'
  | 'INSUFFICIENT_SEATS'
  | 'EVENT_STARTED'
  | 'ALREADY_CANCELLED'
  | 'EVENT_HAS_BOOKINGS'
  | 'EVENT_ARCHIVED'
  | 'EVENT_NOT_PUBLISHED'
  | 'TOO_MANY_ATTEMPTS'
  | 'INVALID_TICKET_COUNT'
  | 'TOO_MANY_ATTEMPTS'
  | 'CSRF_FAILED'
  | 'INTERNAL_ERROR';

/** A field-level validation detail. */
export interface FieldDetail {
  field: string;
  message: string;
}

/** Standard API error carrying an HTTP status and a stable error code. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ApiErrorCode,
    message: string,
    public readonly details?: FieldDetail[],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static validation(message: string, details?: FieldDetail[]): ApiError {
    return new ApiError(400, 'VALIDATION_ERROR', message, details);
  }

  static unauthenticated(message = 'Authentication required.'): ApiError {
    return new ApiError(401, 'UNAUTHENTICATED', message);
  }

  static forbidden(message = 'You do not have permission to perform this action.'): ApiError {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Resource not found.'): ApiError {
    return new ApiError(404, 'NOT_FOUND', message);
  }
}
