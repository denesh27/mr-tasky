import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { StarRating } from "../StarRating";
import { Avatar } from "../Avatar";
import { Modal } from "../Modal";
import { Button } from "../Button";

describe("Task 5: Accessible UI Primitives", () => {
  it("renders StarRating with valid ARIA role='img' and descriptive aria-label", () => {
    render(<StarRating rating={4.8} reviewCount={12} />);
    const ratingEl = screen.getByRole("img", {
      name: /rated 4\.8 out of 5 from 12 reviews/i,
    });
    expect(ratingEl).toBeInTheDocument();
  });

  it("falls back cleanly to styled initials when Avatar image fails to load", () => {
    render(
      <Avatar
        src="/uploads/missing-legacy-avatar.jpg"
        name="Hafiz Plumbing"
        size="md"
      />,
    );
    const img = screen.getByAltText("Hafiz Plumbing");
    fireEvent.error(img);
    expect(screen.queryByAltText("Hafiz Plumbing")).not.toBeInTheDocument();
    expect(screen.getByText("HP")).toBeInTheDocument();
  });

  it("renders Modal with dialog semantics and closes on Escape key", () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={onClose} title="Confirm Action">
        <p>Modal content</p>
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("exposes explanatory title when Button is disabled with a disabledReason", () => {
    render(
      <Button disabled disabledReason="Complete your booking to review">
        Leave Review
      </Button>,
    );
    const btn = screen.getByRole("button", { name: "Leave Review" });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("title", "Complete your booking to review");
  });
});
