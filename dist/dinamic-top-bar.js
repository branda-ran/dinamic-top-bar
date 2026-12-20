/*!
 * Dinamic Top Bar
 * Hides the Home Assistant top bar and shows it again when you scroll up.
 * Settings: add the "Dinamic Top Bar" card to a dashboard (stored per device).
 */
(() => {
  if (window.__dinamicTopBar) return;
  window.__dinamicTopBar = true;

  const VERSION = "0.9.0";
  const KEY = "dinamic-top-bar";
  const EVT = "dinamic-top-bar-config";
  const STYLE_ID = "dinamic-top-bar-style";

  const DEFAULTS = {
    enabled: true,      // turn everything on/off
    breakpoint: 1400,   // px: below this width the bar auto-hides
    anywhere: false,    // true = show the bar on every upward scroll
    duration: 250,      // ms: bar animation
    color_delay: 250,   // ms: delay before colors switch off when hiding
    ios: "auto",        // auto | on | off: iOS safe-area compensation
  };

  const STYLE = `
    .header {
      transform: translateY(calc((1 - var(--top-bar-on, 0)) * -110%));
      transition: transform var(--top-bar-t, 0s) ease;
    }
    #view {
      margin-top: 0 !important;
      padding-top: calc(
        var(--top-bar-on, 0) * var(--top-bar-h, calc(56px + env(safe-area-inset-top, 0px)))
        + (1 - var(--top-bar-on, 0)) * var(--top-bar-ios, 0) * max(0px, env(safe-area-inset-top, 0px) - 20px)
      ) !important;
      transition: padding-top var(--top-bar-t, 0s) ease;
    }
  `;

  const load = () => {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    } catch (_) {
      return { ...DEFAULTS };
    }
  };

  let cfg = load();
  let mq, on = false, timer, y0;
  const root = document.documentElement;
  const opt = { passive: true, capture: true };
  const css = (k, v) => root.style.setProperty(k, v);

  const isIOS = () => {
    if (cfg.ios === "on") return true;
    if (cfg.ios === "off") return false;
    const ua = navigator.userAgent;
    return /Home ?Assistant/i.test(ua) && /iPhone|iPad|iOS/.test(ua);
  };

  const getHuiRoot = () =>
    document.querySelector("home-assistant")?.shadowRoot
      ?.querySelector("home-assistant-main")?.shadowRoot
      ?.querySelector("ha-panel-lovelace")?.shadowRoot
      ?.querySelector("hui-root");

  // Inject (or remove) the CSS inside hui-root's shadowRoot
  const inject = () => {
    const sr = getHuiRoot()?.shadowRoot;
    if (!sr) return false;
    let s = sr.getElementById(STYLE_ID);
    if (cfg.enabled) {
      if (!s) {
        s = document.createElement("style");
        s.id = STYLE_ID;
        s.textContent = STYLE;
        sr.appendChild(s);
      }
    } else if (s) {
      s.remove();
    }
    return true;
  };

  const ensure = (tries = 40) => {
    if (!inject() && tries > 0) setTimeout(() => ensure(tries - 1), 250);
  };

  const measure = () => {
    const h = getHuiRoot()?.shadowRoot?.querySelector(".header");
    if (h?.offsetHeight) css("--top-bar-h", h.offsetHeight + "px");
  };

  // on = layout/position; c = colors (delayed on exit so the bar doesn't lose its colors before sliding away)
  const apply = (instant) => {
    const show = !cfg.enabled || on || !mq.matches; // desktop or disabled: always visible
    css("--top-bar-on", show ? 1 : 0);
    clearTimeout(timer);
    if (show || instant) css("--top-bar-c", show ? 1 : 0);
    else timer = setTimeout(() => css("--top-bar-c", 0), cfg.color_delay);
  };

  const reset = () => {
    on = false;
    css("--top-bar-t", "0s");
    apply(true);
    ensure();
  };

  const set = (v) => {
    if (!cfg.enabled || !mq.matches || v === on) return;
    on = v;
    if (v) measure();
    css("--top-bar-t", cfg.duration / 1000 + "s"); // animations only enabled after the first gesture
    apply();
  };

  const atTop = (e) =>
    !(scrollY > 0) && !e.composedPath().some((el) => el.scrollTop > 0);

  const move = (up, e) => {
    if (up && (cfg.anywhere || atTop(e))) set(true);
    else if (!up) set(false);
  };

  const setupMq = () => {
    if (mq) mq.removeEventListener("change", reset);
    mq = matchMedia(`(max-width: ${cfg.breakpoint}px)`);
    mq.addEventListener("change", reset);
  };

  const configure = () => {
    css("--top-bar-ios", isIOS() ? 1 : 0);
    setupMq();
    reset();
  };

  addEventListener("wheel", (e) => e.deltaY && move(e.deltaY < 0, e), opt);
  addEventListener("touchstart", (e) => (y0 = e.touches[0].clientY), opt);
  addEventListener("touchmove", (e) => {
    const dy = e.touches[0].clientY - y0;
    if (Math.abs(dy) > 30) { move(dy > 0, e); y0 += dy; }
  }, opt);
  addEventListener("location-changed", reset);

  // Settings changed from the card (same device)
  addEventListener(EVT, (e) => {
    cfg = { ...DEFAULTS, ...e.detail };
    configure();
  });

  configure();
  console.info(`%c DINAMIC-TOP-BAR %c v${VERSION} (beta) `, "color:#fff;background:#03a9f4;font-weight:700", "color:#03a9f4");

  /* ------------------------------ Settings card ------------------------------ */

  const SCHEMA = [
    { name: "enabled", selector: { boolean: {} } },
    {
      name: "breakpoint",
      selector: { number: { min: 400, max: 3000, step: 50, mode: "box", unit_of_measurement: "px" } },
    },
    { name: "anywhere", selector: { boolean: {} } },
    {
      name: "duration",
      selector: { number: { min: 0, max: 1000, step: 25, mode: "slider", unit_of_measurement: "ms" } },
    },
    {
      name: "color_delay",
      selector: { number: { min: 0, max: 1000, step: 25, mode: "slider", unit_of_measurement: "ms" } },
    },
    {
      name: "ios",
      selector: {
        select: {
          mode: "dropdown",
          options: [
            { value: "auto", label: "Automatic" },
            { value: "on", label: "Always on" },
            { value: "off", label: "Off" },
          ],
        },
      },
    },
  ];

  const LABELS = {
    enabled: "Enable Dinamic Top Bar",
    breakpoint: "Maximum width for hiding the bar",
    anywhere: "Show the bar on every upward scroll (not only at the top)",
    duration: "Animation duration",
    color_delay: "Color switch-off delay when hiding",
    ios: "iOS safe-area compensation",
  };

  class DinamicTopBarCard extends HTMLElement {
    setConfig() {}
    set hass(h) {
      this._hass = h;
      if (this._form) this._form.hass = h;
    }
    connectedCallback() {
      if (this._built) return;
      this._built = true;
      const card = document.createElement("ha-card");
      card.header = "Dinamic Top Bar";
      const wrap = document.createElement("div");
      wrap.style.cssText = "padding:0 16px 16px";

      const form = document.createElement("ha-form");
      form.schema = SCHEMA;
      form.data = load();
      form.hass = this._hass;
      form.computeLabel = (s) => LABELS[s.name] || s.name;
      form.addEventListener("value-changed", (e) => {
        const data = { ...DEFAULTS, ...e.detail.value };
        form.data = data;
        localStorage.setItem(KEY, JSON.stringify(data));
        window.dispatchEvent(new CustomEvent(EVT, { detail: data }));
      });
      this._form = form;

      const note = document.createElement("p");
      note.textContent = "Settings are stored on this device.";
      note.style.cssText = "margin:12px 0 8px;opacity:.7;font-size:12px";

      const reset = document.createElement("button");
      reset.textContent = "Reset to defaults";
      reset.style.cssText =
        "cursor:pointer;border:1px solid var(--divider-color);border-radius:8px;" +
        "background:none;color:var(--primary-color);font:inherit;padding:8px 16px";
      reset.addEventListener("click", () => {
        localStorage.removeItem(KEY);
        form.data = { ...DEFAULTS };
        window.dispatchEvent(new CustomEvent(EVT, { detail: { ...DEFAULTS } }));
      });

      wrap.append(form, note, reset);
      card.append(wrap);
      this.append(card);
    }
    getCardSize() { return 6; }
    static getStubConfig() { return {}; }
  }

  if (!customElements.get("dinamic-top-bar-card")) {
    customElements.define("dinamic-top-bar-card", DinamicTopBarCard);
  }
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "dinamic-top-bar-card",
    name: "Dinamic Top Bar",
    description: "Settings for Dinamic Top Bar (stored per device).",
  });
})();
