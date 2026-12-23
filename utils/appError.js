export class AppError extends Error {
  constructor(status, title, message, extras = {}) {
    super(message);
    this.status = status;
    this.title = title;
    this.details = extras.details;
    this.allow = extras.allow;
  }
}
