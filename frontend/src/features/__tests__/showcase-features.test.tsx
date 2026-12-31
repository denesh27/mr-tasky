import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { api } from "../../lib/api";
import { ServiceBundleEstimator } from "../marketing/ServiceBundleEstimator";
import { ProviderCompareModal } from "../directory/ProviderCompareModal";
import { BookingReceiptModal } from "../bookings/BookingReceiptModal";
import { IssueTriageModal } from "../triage/IssueTriageModal";

describe("Showcase Features (#2 Bundle Estimator, #3 Compare, #5 Receipt, #6 Triage)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("applies automatic 10% multi-unit discount in ServiceBundleEstimator at 3+ units", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ServiceBundleEstimator
          categories={[
            {
              categoryid: "CAT-060",
              categoryname: "HVAC Services",
              description: "Aircond wash",
              category_image: null,
              icon_name: "Wind",
              is_featured: true,
              verified_provider_count: 3,
            },
          ]}
        />
      </MemoryRouter>,
    );

    // Default: 2 aircond units + chemical overhaul = (95+55)*2 = RM 300 (no discount yet)
    expect(screen.getByText("RM 300")).toBeInTheDocument();

    // Increase to 3 units -> (95+55)*3 = 450, 10% off (-RM 45) -> RM 405
    await user.click(
      screen.getByRole("button", { name: /increase quantity/i }),
    );
    expect(screen.getByText("RM 405")).toBeInTheDocument();
    expect(
      screen.getByText(/10% multi-unit bundle discount applied/i),
    ).toBeInTheDocument();
  });

  it("highlights lowest price, top rated, and fastest reply in ProviderCompareModal", () => {
    render(
      <MemoryRouter>
        <ProviderCompareModal
          isOpen
          onClose={() => {}}
          onRemove={() => {}}
          providers={[
            {
              profile_id: 1,
              user_id: 10,
              name: "Hafiz Plumbing",
              phone_number: "0123456789",
              location: "Subang Jaya",
              profile_image: null,
              category_ids: ["CAT-040"],
              categories: [{ categoryid: "CAT-040", categoryname: "Plumbing", icon_name: "Droplets" }],
              service_rates: [{ name: "Sink Unclog", price: 95 }],
              latitude: 3.05,
              longitude: 101.58,
              bio: "",
              years_experience: 8,
              service_radius_km: 25,
              is_available: true,
              response_time_mins: 15,
              completed_jobs_count: 42,
              avg_rating: 5.0,
              review_count: 12,
              starting_price: 95,
              distance_km: 3.2,
              is_favorited: false,
              verification_status: "approved",
            },
            {
              profile_id: 2,
              user_id: 11,
              name: "Bangsar Pipe Pros",
              phone_number: "0129998888",
              location: "Bangsar",
              profile_image: null,
              category_ids: ["CAT-040"],
              categories: [{ categoryid: "CAT-040", categoryname: "Plumbing", icon_name: "Droplets" }],
              service_rates: [{ name: "Sink Unclog", price: 120 }],
              latitude: 3.12,
              longitude: 101.67,
              bio: "",
              years_experience: 5,
              service_radius_km: 20,
              is_available: true,
              response_time_mins: 30,
              completed_jobs_count: 18,
              avg_rating: 4.6,
              review_count: 8,
              starting_price: 120,
              distance_km: 7.5,
              is_favorited: false,
              verification_status: "approved",
            },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Lowest")).toBeInTheDocument();
    expect(screen.getByText("Top rated")).toBeInTheDocument();
    expect(screen.getByText("Fastest")).toBeInTheDocument();
  });

  it("renders official E-Receipt & 30-Day Warranty certificate and invokes window.print", async () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
    const user = userEvent.setup();

    render(
      <BookingReceiptModal
        isOpen
        onClose={() => {}}
        booking={{
          booking_id: 99,
          booking_code: "TSK-2026-990011",
          client_id: 1,
          provider_id: 2,
          provider_profile_id: 5,
          category_id: "CAT-040",
          category_name: "Plumbing",
          service_name: "Concealed Leak Repair",
          quoted_price: 180,
          scheduled_date: "2026-12-30",
          scheduled_slot: "10:00 - 12:00",
          service_address: "USJ 11, Subang Jaya",
          notes: null,
          status: "completed",
          cancellation_reason: null,
          created_at: "2026-12-29T08:00:00Z",
          updated_at: "2026-12-30T11:30:00Z",
          client_name: "Aisyah Rahman",
          client_phone: "012-1112222",
          provider_name: "Hafiz Plumbing",
          provider_phone: "012-9998888",
          provider_location: "Subang Jaya",
          provider_image: null,
          messages: [],
          review: null,
        }}
      />,
    );

    expect(screen.getByText("TSK-2026-990011")).toBeInTheDocument();
    expect(screen.getByText(/30-Day Workmanship Warranty/i)).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /verification qr for tsk-2026-990011/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /print \/ save pdf/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it("analyzes an issue in IssueTriageModal and displays RM range & matched provider", async () => {
    vi.spyOn(api, "post").mockResolvedValueOnce({
      data: {
        diagnosis_key: "hvac",
        urgency: "priority",
        estimated_min_rm: 95,
        estimated_max_rm: 240,
        photo_reviewed: false,
        category: {
          categoryid: "CAT-060",
          categoryname: "HVAC Services",
          description: "Aircond servicing",
          icon_name: "Wind",
        },
        matched_providers: [
          {
            profile_id: 7,
            name: "CoolBreeze Aircond PJ",
            location: "Petaling Jaya",
            profile_image: null,
            avg_rating: 4.9,
            review_count: 14,
            response_time_mins: 12,
            starting_price: 95,
          },
        ],
      },
    } as never);

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <IssueTriageModal isOpen onClose={() => {}} />
      </MemoryRouter>,
    );

    await user.click(
      screen.getByRole("button", { name: /aircond not cold & leaking water/i }),
    );

    await waitFor(() => {
      expect(screen.getByText("CoolBreeze Aircond PJ")).toBeInTheDocument();
    });
    expect(screen.getByText("RM 95 – RM 240")).toBeInTheDocument();
  });
});
