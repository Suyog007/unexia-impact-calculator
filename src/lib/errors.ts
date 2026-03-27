export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** True for 4xx errors (client mistakes, bad input, not found, etc.) */
  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }

  /** True for 5xx errors (server-side failures) */
  get isServerError(): boolean {
    return this.status >= 500;
  }
}
