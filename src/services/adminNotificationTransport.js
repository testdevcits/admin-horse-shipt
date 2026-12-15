// HTTP is a transport fallback, not a second request after a socket response.
export const readAdminNotifications = async (socket, event, params, fallback) => {
  if (!socket?.connected) return fallback();
  let payload;
  try {
    payload = await new Promise((resolve, reject) => {
      socket.timeout(4000).emit(event, params, (error, response) => {
        if (error || !response) reject(error || new Error("No socket response"));
        else resolve(response);
      });
    });
  } catch {
    return fallback();
  }
  if (payload.success === false) {
    const error = new Error(payload.message || "Unable to load notifications");
    error.response = { status: payload.status || 500, data: payload };
    throw error;
  }
  return payload;
};
