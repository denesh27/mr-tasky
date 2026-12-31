(function () {
  try {
    var storedTheme = window.localStorage.getItem("mrtasky_theme");
    var prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme =
      storedTheme === "dark" || storedTheme === "light"
        ? storedTheme
        : prefersDark
          ? "dark"
          : "light";
    var root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.dataset.theme = theme;
    root.style.colorScheme = theme;

    var storedLang = window.localStorage.getItem("mrtasky_lang");
    if (storedLang === "ms") root.lang = "ms";
    else if (storedLang === "zh") root.lang = "zh-Hans";
    else root.lang = "en";
  } catch (_e) {
    // Ignore storage access errors in restricted environments
  }
})();
