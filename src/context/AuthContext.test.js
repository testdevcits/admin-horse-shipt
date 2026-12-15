import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Link } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import API from "../api/axios";
jest.mock("../api/axios", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() }, clearPendingAdminRequests: jest.fn() }));
jest.mock("../services/adminSocket", () => ({ disconnectAdminSocket: jest.fn() }));
const Consumer = () => { const { user } = useAuth(); return <><span>{user?.name}</span><Link to="/customers">Customers</Link></>; };
test("navigation does not refetch the admin profile", async () => {
  localStorage.setItem("adminToken", "session");
  API.get.mockResolvedValue({ data: { admin: { _id: "one", name: "Admin" } } });
  render(<MemoryRouter initialEntries={["/dashboard"]}><AuthProvider><Consumer /></AuthProvider></MemoryRouter>);
  await act(async () => {});
  expect(API.get).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("link", { name: "Customers" }));
  await act(async () => {});
  expect(API.get).toHaveBeenCalledTimes(1);
  localStorage.clear();
});
