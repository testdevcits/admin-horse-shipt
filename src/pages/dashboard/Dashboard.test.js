import React from "react";
import { render, screen } from "@testing-library/react";
import Dashboard from "./Dashboard";
import API from "../../api/axios";
const mockStripe = {
  balance: null, transferAvailability: null, transactions: [],
  fetchStripeBalance: jest.fn(() => new Promise(() => {})),
  fetchTransferAvailability: jest.fn(() => new Promise(() => {})),
  fetchStripeTransactions: jest.fn(() => new Promise(() => {})),
};
jest.mock("../../api/axios", () => ({ get: jest.fn() }));
jest.mock("../../context/StripeAdminContext", () => ({ useStripeAdmin: () => mockStripe }));
jest.mock("recharts", () => ({
  Area: () => null, AreaChart: () => null, CartesianGrid: () => null,
  Line: () => null, LineChart: () => null, ResponsiveContainer: () => null,
  Tooltip: () => null, XAxis: () => null, YAxis: () => null,
}));

beforeEach(() => {
  for (const key of ["fetchStripeBalance", "fetchTransferAvailability", "fetchStripeTransactions"]) {
    mockStripe[key].mockImplementation(() => new Promise(() => {}));
  }
});

test("renders the overview while Stripe requests are still pending", async () => {
  API.get.mockResolvedValue({ data: { success: true, data: { totals: {}, charts: {}, recent: {} } } });
  render(<Dashboard />);
  expect(await screen.findByText("Dashboard", { exact: true })).toBeTruthy();
  expect(screen.getByText("Loading payment summary...")).toBeTruthy();
  expect(mockStripe.fetchStripeBalance).toHaveBeenCalledTimes(1);
});
