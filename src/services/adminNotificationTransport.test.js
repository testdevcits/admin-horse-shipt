import { readAdminNotifications } from "./adminNotificationTransport";

test("falls back once on a socket timeout", async () => {
  const fallback = jest.fn(async () => ({ success: true }));
  const socket = { connected: true, timeout: () => ({ emit: (_event, _params, ack) => ack(new Error("timeout")) }) };
  await readAdminNotifications(socket, "snapshot", {}, fallback);
  expect(fallback).toHaveBeenCalledTimes(1);
});
test("does not retry permission failures over HTTP", async () => {
  const fallback = jest.fn();
  const socket = { connected: true, timeout: () => ({ emit: (_event, _params, ack) => ack(null, { success: false, status: 403 }) }) };
  await expect(readAdminNotifications(socket, "snapshot", {}, fallback)).rejects.toMatchObject({ response: { status: 403 } });
  expect(fallback).not.toHaveBeenCalled();
});
