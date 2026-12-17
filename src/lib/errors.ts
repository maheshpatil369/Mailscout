export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public details?: unknown) {
    super(message);
  }
}

export const Errors = {
  badRequest: (m = "Please check your input and try again.", d?: unknown) => new ApiError(400, m, "bad_request", d),
  unauthorized: (m = "Please log in to continue.") => new ApiError(401, m, "unauthorized"),
  forbidden: (m = "You don't have access to this.") => new ApiError(403, m, "forbidden"),
  notFound: (m = "Not found.") => new ApiError(404, m, "not_found"),
  payment: (m = "You're out of credits.") => new ApiError(402, m, "payment_required"),
  rateLimited: (m = "Too many requests. Please slow down and try again shortly.") => new ApiError(429, m, "rate_limited"),
};
