import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ToastProvider } from "../../context/ToastContext";
import { BookingDetailPage } from "../bookings/BookingDetailPage";
import { ProviderDashboardPage } from "../provider/ProviderDashboardPage";
import { api } from "../../lib/api";

const mockAuth = {
  user: {
    id: 10,
    name: "Aisyah Rahman",
    email: "demo.client@mrtasky.my",
    role: "user" as "user" | "provider",
    verification_status: "unverified" as const,
  },
  loading: false,
  demoLoginEnabled: true,
  login: vi.fn(),
  register: vi.fn(),
  demoLogin: vi.fn(),
  logout: vi.fn(),
  refreshUser: vi.fn(),
  setUserDirect: vi.fn(),
};

vi.mock("../../context/AuthContext", () => ({
  useAuth: () => mockAuth,
}));

describe("Task 7: Booking Detail Review Gate & Provider Verification Gate", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows Leave a Verified Review CTA when booking is completed and unreviewed, plus message thread", async () => {
    mockAuth.user = {
      id: 10,
      name: "Aisyah Rahman",
      email: "demo.client@mrtasky.my",
      role: "user",
      verification_status: "unverified",
    };

    vi.spyOn(api, "get").mockResolvedValueOnce({
      data: {
        booking_id: 99,
        booking_code: "TSK-2026-9999",
        client_id: 10,
        provider_id: 20,
        provider_profile_id: 2,
        category_id: "CAT-040",
        category_name: "Plumbing",
        service_name: "Concealed Leak Repair",
        quoted_price: 180,
        scheduled_date: "2026-12-20",
        scheduled_slot: "09:00 - 11:00",
        service_address: "Unit 14-05, USJ 11, Subang Jaya",
        notes: "Check kitchen sink hose",
        status: "completed",
        cancellation_reason: null,
        created_at: "2026-12-19T08:00:00Z",
        updated_at: "2026-12-20T11:00:00Z",
        client_name: "Aisyah Rahman",
        client_phone: "012-345 6789",
        provider_name: "Hafiz Plumbing",
        provider_phone: "012-918 4420",
        provider_location: "Subang Jaya",
        provider_image: null,
        messages: [
          {
            message_id: 1,
            booking_id: 99,
            sender_id: 20,
            sender_name: "Hafiz Plumbing",
            sender_role: "provider",
            body: "Arriving in 10 minutes with spare valve.",
            created_at: "2026-12-20T08:50:00Z",
          },
        ],
        review: null,
      },
    });

    render(
      <MemoryRouter initialEntries={["/bookings/99"]}>
        <ToastProvider>
          <Routes>
            <Route path="/bookings/:bookingId" element={<BookingDetailPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/arriving in 10 minutes with spare valve/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /leave a verified review/i }),
    ).toBeInTheDocument();
  });

  it("renders VerificationGate with admin feedback remarks when provider application is rejected", async () => {
    mockAuth.user = {
      id: 20,
      name: "Rejected Pro",
      email: "rej@example.com",
      role: "provider",
      verification_status: "unverified",
    };

    vi.spyOn(api, "get").mockResolvedValueOnce({
      data: {
        verification_status: "rejected",
        admin_remarks: "MyKad back photo was blurry. Please upload a clearer scan.",
      },
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <ProviderDashboardPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/application needs updates/i)).toBeInTheDocument();
    });
    expect(
      screen.getByText(/mykad back photo was blurry/i),
    ).toBeInTheDocument();
  });
});
