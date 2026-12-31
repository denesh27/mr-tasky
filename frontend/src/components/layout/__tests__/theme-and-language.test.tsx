import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "../../../context/ThemeContext";
import { LanguageProvider } from "../../../context/LanguageContext";
import { ThemeToggle } from "../ThemeToggle";
import { LanguageSwitcher } from "../LanguageSwitcher";
import { HeroSection } from "../../../features/marketing/HeroSection";

const MOCK_CATEGORIES = [
  {
    categoryid: "CAT-040",
    categoryname: "Plumbing",
    description: "Pipe repairs and water heater installations",
    category_image: null,
    icon_name: "Droplets",
    is_featured: true,
    verified_provider_count: 4,
  },
  {
    categoryid: "CAT-060",
    categoryname: "HVAC Services",
    description: "Aircond wash and gas top-up",
    category_image: null,
    icon_name: "Wind",
    is_featured: true,
    verified_provider_count: 3,
  },
];

const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
};

describe("Theme Toggle (Expanding Animation) & 3-Language Switcher", () => {
  const originalStartViewTransition = document.startViewTransition;
  const originalAnimate = document.documentElement.animate;

  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryStorage());
    document.documentElement.classList.remove("dark");
    document.documentElement.dataset.theme = "light";
    document.documentElement.lang = "en";
  });

  afterEach(() => {
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      writable: true,
      value: originalStartViewTransition,
    });
    document.documentElement.animate = originalAnimate;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("switches between light and dark modes with an expanding circle clip-path animation from the toggle", async () => {
    const animateMock = vi.fn().mockReturnValue({ finished: Promise.resolve() });
    document.documentElement.animate = animateMock;

    const startViewTransitionMock = vi.fn((cb: () => void) => {
      cb();
      return {
        ready: Promise.resolve(),
        finished: Promise.resolve(),
        updateCallbackDone: Promise.resolve(),
        skipTransition: () => {},
        types: new Set<string>(),
      };
    });
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      writable: true,
      value: startViewTransitionMock,
    });

    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <LanguageProvider>
          <ThemeToggle />
        </LanguageProvider>
      </ThemeProvider>,
    );

    const toggleBtn = screen.getByRole("button", {
      name: /switch to dark mode/i,
    });
    vi.spyOn(toggleBtn, "getBoundingClientRect").mockReturnValue({
      x: 900,
      y: 24,
      width: 44,
      height: 44,
      top: 24,
      left: 900,
      bottom: 68,
      right: 944,
      toJSON: () => ({}),
    });

    await user.click(toggleBtn);

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("mrtasky_theme")).toBe("dark");
    expect(startViewTransitionMock).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(animateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          clipPath: [
            "circle(0px at 922px 46px)",
            expect.stringMatching(/^circle\(\d+(\.\d+)?px at 922px 46px\)$/),
          ],
        }),
        expect.objectContaining({
          pseudoElement: "::view-transition-new(root)",
        }),
      );
    });

    // Toggling back to light mode removes dark class and persists light
    const backToLightBtn = screen.getByRole("button", {
      name: /switch to light mode/i,
    });
    await user.click(backToLightBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem("mrtasky_theme")).toBe("light");
  });

  it("switches UI copy, html lang, and trade categories across English, Bahasa Melayu, and Simplified Chinese", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ThemeProvider>
          <LanguageProvider>
            <LanguageSwitcher />
            <HeroSection
              categories={MOCK_CATEGORIES}
              topProvider={null}
              stats={{
                totalCategories: 20,
                verifiedProviders: 14,
                completedBookings: 32,
                averageRating: 4.9,
              }}
            />
          </LanguageProvider>
        </ThemeProvider>
      </MemoryRouter>,
    );

    // Default: English
    expect(
      screen.getByText("Book vetted local pros for any home or auto job."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Plumbing" })).toBeInTheDocument();

    // Switch to Bahasa Melayu (BM)
    await user.click(screen.getByRole("button", { name: /change language/i }));
    await user.click(
      screen.getByRole("menuitemradio", { name: /bahasa melayu/i }),
    );

    expect(document.documentElement.lang).toBe("ms");
    expect(window.localStorage.getItem("mrtasky_lang")).toBe("ms");
    expect(
      screen.getByText(
        "Tempah pakar tempatan bertauliah untuk kerja rumah atau kereta.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Kerja Paip & Saliran" }),
    ).toBeInTheDocument();

    // Switch to Simplified Chinese (简体中文)
    await user.click(screen.getByRole("button", { name: /tukar bahasa/i }));
    await user.click(screen.getByRole("menuitemradio", { name: /简体中文/ }));

    expect(document.documentElement.lang).toBe("zh-Hans");
    expect(window.localStorage.getItem("mrtasky_lang")).toBe("zh");
    expect(
      screen.getByText("预订经过审核的本地家居与汽车服务专家。"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "水喉与管道维修" }),
    ).toBeInTheDocument();
  });
});
