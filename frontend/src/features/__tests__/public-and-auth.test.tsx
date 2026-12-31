import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../../context/ToastContext";
import { LoginPage } from "../auth/LoginPage";
import { BookServiceModal } from "../directory/BookServiceModal";
import { ServicesExplorerPage } from "../directory/ServicesExplorerPage";
import { api } from "../../lib/api";

vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: 1, name: "Aisyah", email: "demo.client@mrtasky.my", role: "user", verification_status: "unverified" },
    loading: false,
    demoLoginEnabled: true,
    login: vi.fn(),
    register: vi.fn(),
    demoLogin: vi.fn().mockResolvedValue({ role: "user" }),
    logout: vi.fn(),
    refreshUser: vi.fn(),
    setUserDirect: vi.fn(),
  }),
}));

vi.mock("../directory/ServicesMap", () => ({
  ServicesMap: ({ center }: { center: [number, number] }) => (
    <div data-testid="mock-services-map">
      MapCenter:{center[0].toFixed(2)},{center[1].toFixed(2)}
    </div>
  ),
}));

describe("Task 6: Public Explorer, Booking Slot Availability & Auth Pages", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("falls back immediately to Klang Valley map center when browser geolocation is denied", async () => {
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (_ok: unknown, err: (e: { code: number }) => void) =>
          err({ code: 1 }),
      },
      configurable: true,
    });

    vi.spyOn(api, "get").mockImplementation((url: string) => {
      if (url.startsWith("/api/category")) {
        return Promise.resolve({ data: [] });
      }
      return Promise.resolve({
        data: { items: [], total: 0, page: 1, limit: 12, totalPages: 1 },
      });
    });

    render(
      <MemoryRouter initialEntries={["/services"]}>
        <ToastProvider>
          <ServicesExplorerPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    const map = await screen.findByTestId("mock-services-map");
    expect(map).toHaveTextContent("MapCenter:3.14,101.69");
  });

  it("disables already-booked slots with explanatory text in BookServiceModal", async () => {
    vi.spyOn(api, "get").mockResolvedValueOnce({
      data: {
        date: "2027-06-18",
        is_available: true,
        slots: [
          { slot: "09:00 - 11:00", available: false, reason: "Already booked" },
          { slot: "11:00 - 13:00", available: true },
          { slot: "14:00 - 16:00", available: true },
          { slot: "16:00 - 18:00", available: true },
        ],
      },
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <BookServiceModal
            isOpen={true}
            onClose={vi.fn()}
            provider={{
              profile_id: 1,
              user_id: 2,
              name: "Hafiz Plumbing",
              verification_status: "approved",
              phone_number: "012-918 4420",
              location: "Subang Jaya",
              profile_image: null,
              category_ids: ["CAT-040"],
              categories: [],
              service_rates: [{ name: "Sink Unclogging", price: 95 }],
              starting_price: 95,
              latitude: 3.07,
              longitude: 101.58,
              distance_km: null,
              bio: "",
              years_experience: 9,
              service_radius_km: 30,
              is_available: true,
              response_time_mins: 15,
              completed_jobs_count: 10,
              avg_rating: 4.9,
              review_count: 5,
              is_favorited: false,
            }}
          />
        </ToastProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/already booked/i)).toBeInTheDocument();
    });
    const takenBtn = screen.getByRole("button", { name: /09:00 - 11:00/i });
    expect(takenBtn).toBeDisabled();
  });

  it("shows an actionable retry alert when BookServiceModal availability fetch fails", async () => {
    vi.spyOn(api, "get").mockRejectedValueOnce(new Error("Network down"));

    render(
      <MemoryRouter>
        <ToastProvider>
          <BookServiceModal
            isOpen={true}
            onClose={vi.fn()}
            provider={{
              profile_id: 1,
              user_id: 2,
              name: "Hafiz Plumbing",
              verification_status: "approved",
              phone_number: "012-918 4420",
              location: "Subang Jaya",
              profile_image: null,
              category_ids: ["CAT-040"],
              categories: [],
              service_rates: [{ name: "Sink Unclogging", price: 95 }],
              starting_price: 95,
              latitude: 3.07,
              longitude: 101.58,
              distance_km: null,
              bio: "",
              years_experience: 9,
              service_radius_km: 30,
              is_available: true,
              response_time_mins: 15,
              completed_jobs_count: 10,
              avg_rating: 4.9,
              review_count: 5,
              is_favorited: false,
            }}
          />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/could not load time slots/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /retry/i }),
    ).toBeInTheDocument();
  });

  it("renders 1-click Demo Login role buttons and shows actionable email validation on LoginPage", async () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <LoginPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: /demo client/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /demo provider/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /demo admin/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "not-an-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(
      await screen.findByText(/enter a valid email address/i),
    ).toBeInTheDocument();
  });
});
