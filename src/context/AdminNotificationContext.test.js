import React, { StrictMode } from "react";
import { act, render, screen } from "@testing-library/react";
import { AdminNotificationProvider, useAdminNotifications } from "./AdminNotificationContext";
import API from "../api/axios";
import { getAdminSocket } from "../services/adminSocket";

let mockUser;
jest.mock("./AuthContext", () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock("../api/axios", () => ({ get: jest.fn() }));
jest.mock("../services/adminSocket", () => ({ getAdminSocket: jest.fn() }));
const initial = { success: true, summary: { total: 3, unread: 2, enabled: true }, notifications: [] };
let socket;
const Consumer = () => {
  const { unreadCount, recentNotifications } = useAdminNotifications();
  return <div>{unreadCount} unread, {recentNotifications.length} recent</div>;
};
const view = () => <StrictMode><AdminNotificationProvider><Consumer /></AdminNotificationProvider></StrictMode>;
const flush = async () => { await act(async () => {}); };
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockUser = { _id: "admin1", role: "super-admin" };
  localStorage.setItem("adminToken", "token1");
  const handlers = new Map();
  socket = {
    connected: true,
    on: jest.fn((event, handler) => { if (!handlers.has(event)) handlers.set(event, new Set()); handlers.get(event).add(handler); }),
    off: jest.fn((event, handler) => handlers.get(event)?.delete(handler)),
    fire: (event, payload) => handlers.get(event)?.forEach((handler) => handler(payload)),
    timeout: jest.fn(() => ({ emit: socket.emit })),
    emit: jest.fn((_event, _params, ack) => ack(null, initial)),
  };
  getAdminSocket.mockReturnValue(socket);
  API.get.mockResolvedValue({ data: initial });
});
afterEach(() => { jest.useRealTimers(); localStorage.clear(); });

test("uses one socket snapshot under StrictMode, with no REST reads on user-object or route-like rerenders", async () => {
  const rendered = render(view());
  await flush();
  expect(socket.emit).toHaveBeenCalledTimes(1);
  expect(API.get).not.toHaveBeenCalled();
  mockUser = { ...mockUser, name: "Updated profile" };
  rendered.rerender(view());
  await flush();
  expect(socket.emit).toHaveBeenCalledTimes(1);
  expect(screen.getByText("2 unread, 0 recent")).toBeTruthy();
  act(() => jest.advanceTimersByTime(180000));
  expect(API.get).not.toHaveBeenCalled();
});

test("updates from socket events once, excludes other admins and never refetches after a normal event", async () => {
  render(view()); await flush();
  const payload = { notifications: [
    { _id: "new1", user: "admin1", read: false, message: "New shipment" },
    { _id: "other", user: "admin2", read: false },
  ] };
  act(() => { socket.fire("horse_shipt:admin_notification", payload); socket.fire("horse_shipt:admin_notification", payload); });
  expect(screen.getByText("3 unread, 1 recent")).toBeTruthy();
  expect(API.get).not.toHaveBeenCalled();
  expect(socket.emit).toHaveBeenCalledTimes(1);
});

test("polls only while disconnected and stops on reconnect", async () => {
  render(view()); await flush();
  act(() => { socket.connected = false; socket.fire("disconnect"); jest.advanceTimersByTime(1500); });
  await flush();
  expect(API.get).toHaveBeenCalledTimes(1);
  expect(API.get).toHaveBeenCalledWith("/admin/notifications/snapshot", { timeout: 10000 });
  act(() => jest.advanceTimersByTime(60000)); await flush();
  expect(API.get).toHaveBeenCalledTimes(2);
  act(() => { socket.connected = true; socket.fire("connect"); }); await flush();
  act(() => jest.advanceTimersByTime(180000)); await flush();
  expect(API.get).toHaveBeenCalledTimes(2);
});

test("does not overlap slow fallback requests or restore an old session after logout", async () => {
  socket.connected = false;
  let finish;
  API.get.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  const rendered = render(view());
  act(() => jest.advanceTimersByTime(1500));
  act(() => jest.advanceTimersByTime(180000));
  expect(API.get).toHaveBeenCalledTimes(1);
  mockUser = null; localStorage.clear();
  rendered.rerender(view());
  await act(async () => finish({ data: initial }));
  expect(screen.getByText("0 unread, 0 recent")).toBeTruthy();
});
