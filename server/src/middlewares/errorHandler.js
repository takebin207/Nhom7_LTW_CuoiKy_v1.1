export const notFound = (req, res) => {
  res.status(404).json({ message: `Không tìm thấy ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Lỗi server';
  let errors = err.errors;

  if (err.name === 'ValidationError') {
    // loi validate cua mongoose -> gom ve dang { field: message }
    status = 400;
    message = 'Dữ liệu không hợp lệ';
    errors = {};
    Object.keys(err.errors).forEach((key) => {
      errors[key] = err.errors[key].message;
    });
  } else if (err.name === 'CastError') {
    status = 404;
    message = 'Không tìm thấy dữ liệu';
    errors = undefined;
  } else if (err.code === 11000) {
    status = 409;
    message = `Dữ liệu bị trùng: ${Object.keys(err.keyValue).join(', ')}`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'JSON gửi lên không hợp lệ';
  }

  if (status === 500) console.error(err);

  res.status(status).json({ message, errors });
};
