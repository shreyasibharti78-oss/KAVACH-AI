export const sendSuccess = (res, data = {}, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const sendError = (res, message = 'Error', statusCode = 400, details = null) => {
  const payload = {
    success: false,
    message,
  };
  if (details) payload.details = details;
  return res.status(statusCode).json(payload);
};
