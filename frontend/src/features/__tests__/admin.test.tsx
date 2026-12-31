import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../../context/ToastContext";
import { AdminVerificationsPage } from "../admin/AdminVerificationsPage";
import { VerificationReviewModal } from "../admin/VerificationReviewModal";
import { NotFoundPage } from "../system/NotFoundPage";
import { SafeImage } from "../../components/ui/SafeImage";
import { api } from "../../lib/api";

describe("Task 8: Admin KYC Audit Console & 404 Page", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders status filter tabs on AdminVerificationsPage and opens review modal", async () => {
    vi.spyOn(api, "get").mockResolvedValue({
      data: [
        {
          verification_id: 42,
          user_id: 5,
          full_name: "Muhammad Farid Bin Azman",
          username: "Farid Handyman",
          email: "pending.handyman@mrtasky.my",
          id_front_path: "demo-id-front.png",
          id_back_path: "demo-id-back.png",
          id_selfie_path: "demo-id-selfie.png",
          experience_photos: ["/uploads/demo-portfolio-1.png"],
          status: "pending",
          admin_remarks: null,
          submitted_at: "2026-12-30T10:00:00Z",
          reviewed_at: null,
        },
      ],
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AdminVerificationsPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("tab", { name: /pending/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /approved/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /rejected/i })).toBeInTheDocument();

    const reviewBtn = await screen.findByRole("button", { name: /review/i });
    fireEvent.click(reviewBtn);

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /approve provider/i }),
    ).toBeInTheDocument();
  });

  it("renders historical approved KYC applications as read-only without Approve/Reject controls", async () => {
    vi.spyOn(api, "get").mockResolvedValue({ data: new Blob() });

    render(
      <MemoryRouter>
        <ToastProvider>
          <VerificationReviewModal
            request={{
              verification_id: 12,
              user_id: 4,
              full_name: "Hafiz Plumbing",
              username: "Hafiz",
              email: "demo.provider@mrtasky.my",
              id_front_path: "demo-id-front.png",
              id_back_path: null,
              id_selfie_path: null,
              experience_photos: [],
              status: "approved",
              admin_remarks: "Verified MyKad",
              submitted_at: "2026-12-20T09:00:00Z",
              reviewed_at: "2026-12-21T09:00:00Z",
            }}
            onClose={vi.fn()}
            onDecided={vi.fn()}
          />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole("button", { name: /approve provider/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/this application was already approved/i),
    ).toBeInTheDocument();
  });

  it("renders SafeImage fallback cleanly when image fails to load", () => {
    render(
      <SafeImage
        src="/uploads/missing-legacy-portfolio.jpg"
        alt="Missing work sample"
        fallbackLabel="Image unavailable"
      />,
    );
    const img = screen.getByAltText("Missing work sample");
    fireEvent.error(img);
    expect(screen.getByText("Image unavailable")).toBeInTheDocument();
  });

  it("renders a designed 404 page with navigation link back to home", () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /page not found/i,
    );
    expect(screen.getByRole("link", { name: /back to home/i })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
