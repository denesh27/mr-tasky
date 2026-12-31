import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AddressAutocomplete } from "../AddressAutocomplete";
import { api } from "../../../lib/api";

describe("AddressAutocomplete combobox", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches debounced address recommendations and selects via click or keyboard", async () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();

    vi.spyOn(api, "get").mockResolvedValueOnce({
      data: {
        suggestions: [
          {
            primary: "USJ 11",
            secondary: "Subang Jaya, Selangor, 47620",
            label: "USJ 11, Subang Jaya, Selangor, 47620",
            lat: 3.0461,
            lng: 101.5795,
          },
          {
            primary: "Jalan USJ 11/1",
            secondary: "Subang Jaya, Selangor, 47620",
            label: "Jalan USJ 11/1, Subang Jaya, Selangor, 47620",
            lat: 3.0472,
            lng: 101.5801,
          },
        ],
      },
    });

    const { rerender } = render(
      <AddressAutocomplete
        label="Service address"
        value=""
        onChange={onChange}
        onSelectSuggestion={onSelect}
      />,
    );

    const input = screen.getByRole("combobox", { name: /service address/i });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "USJ 11" } });
    rerender(
      <AddressAutocomplete
        label="Service address"
        value="USJ 11"
        onChange={onChange}
        onSelectSuggestion={onSelect}
      />,
    );

    const options = await screen.findAllByRole("option");
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveTextContent("USJ 11");
    expect(options[0]).toHaveTextContent("Subang Jaya, Selangor, 47620");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(
        "USJ 11, Subang Jaya, Selangor, 47620",
      );
      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({
          label: "USJ 11, Subang Jaya, Selangor, 47620",
          lat: 3.0461,
          lng: 101.5795,
        }),
      );
    });
  });

  it("auto-detects address when user clicks Locate me button", async () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();

    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (ok: (pos: { coords: { latitude: number; longitude: number } }) => void) =>
          ok({ coords: { latitude: 3.0738, longitude: 101.5883 } }),
      },
      configurable: true,
    });

    vi.spyOn(api, "get").mockResolvedValueOnce({
      data: {
        suggestion: {
          primary: "Jalan SS 15/4D",
          secondary: "SS 15, Subang Jaya, Selangor, 47500",
          label: "Jalan SS 15/4D, SS 15, Subang Jaya, Selangor, 47500",
          lat: 3.0738,
          lng: 101.5883,
        },
      },
    });

    render(
      <AddressAutocomplete
        label="Service address"
        value=""
        onChange={onChange}
        onSelectSuggestion={onSelect}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /detect current address/i }),
    );

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(
        "Jalan SS 15/4D, SS 15, Subang Jaya, Selangor, 47500",
      );
      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({ lat: 3.0738, lng: 101.5883 }),
      );
    });
  });
});
