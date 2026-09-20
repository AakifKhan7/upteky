class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (error, req, res, next) => {
  const statusCode = error.name === "MulterError" ? 400 : error.statusCode || 500;

  if (!error.isOperational) {
    console.error("Unhandled error:", error);
  }

  const response = { message: error.message || "Something went wrong" };
  if (process.env.NODE_ENV === "development") {
    response.stack = error.stack;
  }

  res.status(statusCode).json(response);
};

export { AppError, errorHandler };
