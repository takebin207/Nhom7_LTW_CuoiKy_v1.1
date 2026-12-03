// errors: { field: 'thong bao' } hoac mang loi tung dong
export type ErrorDetail = Record<string, string> | unknown[];

// Loi co ma trang thai, nem ra trong controller roi de errorHandler xu ly
class ApiError extends Error {
  status: number;
  errors?: ErrorDetail;

  constructor(status: number, message: string, errors?: ErrorDetail) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export default ApiError;
