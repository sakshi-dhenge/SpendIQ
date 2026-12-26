/** An error the app can show. The message must never contain what the user sent or what Sarvam replied. */
export class ApiError extends Error {
  readonly status: number;
  readonly retryable: boolean;
  readonly retryAfter?: number;

  constructor(status: number, message: string, options: { retryable: boolean; retryAfter?: number }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryable = options.retryable;
    this.retryAfter = options.retryAfter;
  }
}

export const nothingHeard = () => new ApiError(422, 'We didn’t hear anything. Try again, or type it.', { retryable: true });
