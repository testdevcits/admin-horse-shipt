// Share only identical, currently running GETs. Never cache resolved admin data.
export const coalesceRequests = (client, getToken) => {
  const pending = new Map();
  const originalGet = client.get.bind(client);
  client.get = (url, config = {}) => {
    if (config.signal || config.cancelToken || config.dedupe === false) {
      return originalGet(url, config);
    }
    const key = JSON.stringify([getToken(), client.getUri({ ...config, url }), config.headers || {}, config.responseType, config.timeout, config.withCredentials]);
    if (pending.has(key)) return pending.get(key);
    const request = originalGet(url, config).finally(() => {
      if (pending.get(key) === request) pending.delete(key);
    });
    pending.set(key, request);
    return request;
  };
  return () => pending.clear();
};
