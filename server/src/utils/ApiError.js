// Loi co ma trang thai, nem ra trong controller roi de errorHandler xu ly
class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export default ApiError;
