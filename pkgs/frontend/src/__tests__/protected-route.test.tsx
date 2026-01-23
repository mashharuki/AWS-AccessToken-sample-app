import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ProtectedRoute } from "../components/ProtectedRoute.tsx";
import { useAuth } from "../hooks/use-auth.ts";

vi.mock("../hooks/use-auth.ts", () => ({
  useAuth: vi.fn(),
}));

const renderWithRouter = (ui: React.ReactElement, initialPath = "/protected") =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>login page</div>} />
        <Route path="/protected" element={ui} />
      </Routes>
    </MemoryRouter>,
  );

describe("ProtectedRoute", () => {
  it("should render children when authenticated", () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      user: { id: "user-demo-001", username: "demo" },
      accessToken: "token",
      csrfToken: "csrf-token",
      login: vi.fn(),
      signup: vi.fn(async () => {}),
      logout: vi.fn(),
      refresh: vi.fn(),
    });

    renderWithRouter(
      <ProtectedRoute>
        <div>protected content</div>
      </ProtectedRoute>,
    );

    expect(screen.getByText("protected content")).toBeInTheDocument();
  });

  it("should redirect to login when unauthenticated", () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      user: null,
      accessToken: null,
      csrfToken: null,
      login: vi.fn(),
      signup: vi.fn(async () => {}),
      logout: vi.fn(),
      refresh: vi.fn(),
    });

    renderWithRouter(
      <ProtectedRoute>
        <div>protected content</div>
      </ProtectedRoute>,
    );

    expect(screen.getByText("login page")).toBeInTheDocument();
  });
});
