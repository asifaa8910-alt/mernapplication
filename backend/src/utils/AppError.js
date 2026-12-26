export class AppError extends Error {
  constructor(message, statusCode = 400, errors = []) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.status = statusCode;
    this.errors = errors;
  }
}

export const formatDoctorTitle = (name = "") => {
  const trimmed = String(name).trim();
  if (!trimmed) return "Doctor";
  return /^dr\.?\s/i.test(trimmed) ? trimmed : `Dr. ${trimmed}`;
};
