import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";

jest.mock("axios", () => ({ interceptors: { response: { use: jest.fn(), eject: jest.fn() } } }));

jest.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ user: { role: "super-admin" }, token: null }),
}));
jest.mock("../../context/ThemeContext", () => ({
  useTheme: () => ({ darkMode: false, toggleTheme: jest.fn() }),
}));

const renderSidebar = (path, overrides = {}) => render(
  <MemoryRouter initialEntries={[path]}>
    <AdminSidebar sidebarOpen setSidebarOpen={jest.fn()} mobileOpen={false}
      setMobileOpen={jest.fn()} isDesktop {...overrides} />
  </MemoryRouter>
);

test("opens Legal on direct entry and keeps the active page visible when another section opens", () => {
  renderSidebar("/terms-conditions");
  expect(screen.getByRole("button", { name: "Legal" }).getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByRole("link", { name: "Terms & Conditions" }).getAttribute("aria-current")).toBe("page");
  fireEvent.click(screen.getByRole("button", { name: "Platform" }));
  expect(screen.getByRole("link", { name: "Terms & Conditions" })).toBeTruthy();
  fireEvent.click(screen.getByRole("link", { name: "Platform Settings" }));
  expect(screen.getByRole("button", { name: "Platform" }).getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByRole("link", { name: "Platform Settings" }).getAttribute("aria-current")).toBe("page");
});

test("matches nested detail routes without matching unrelated path prefixes", () => {
  renderSidebar("/shippers/123");
  expect(screen.getByRole("button", { name: "Shippers" }).getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByRole("button", { name: "Customers" }).getAttribute("aria-expanded")).toBe("false");
});

test("shows the active section in mobile navigation even when desktop sidebar is collapsed", () => {
  renderSidebar("/privacy-policy", { sidebarOpen: false, isDesktop: false, mobileOpen: true });
  expect(screen.getByRole("link", { name: "Privacy Policy" }).getAttribute("aria-current")).toBe("page");
});
