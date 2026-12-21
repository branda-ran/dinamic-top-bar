/*!
 * Dinamic Top Bar
 * Hides the Home Assistant top bar and shows it again when you scroll up.
 *
 * Settings, lowest to highest priority:
 *   1. built-in defaults
 *   2. optional YAML file /config/www/dinamic-top-bar.yaml (served at /local/...)
 *   3. optional defaults for all users, saved by an admin from the settings panel
 *   4. optional user overrides saved from the settings panel (stored in your HA account)
 */
(() => {
  if (window.__dinamicTopBar) return;

  const VERSION = "1.0.0";
  const CONFIG_URL = "/local/dinamic-top-bar.yaml";
  const DATA_KEY = "dinamic_top_bar";
  const STYLE_ID = "dinamic-top-bar-style";

  const DEFAULTS = {
    enabled: true,
    breakpoint: 1400,
    anywhere: false,
    duration: 250,
    color_delay: 250,
    ios: "auto",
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

  let fileCfg = {};
  let fileFound = false;
  let sharedCfg = {};
  let userCfg = {};
  let cfg = { ...DEFAULTS };
  let mq, on = false, timer, y0;
  const root = document.documentElement;
  const opt = { passive: true, capture: true };
  const css = (k, v) => root.style.setProperty(k, v);
  const getHass = () => document.querySelector("home-assistant")?.hass;

  const parseValue = (raw) => {
    let v = raw.trim();
    const q = v.match(/^(["'])(.*?)\1(\s+#.*)?$/);
    if (q) return q[2];
    v = v.replace(/\s+#.*$/, "").trim();
    if (/^(true|yes|on)$/i.test(v)) return true;
    if (/^(false|no|off)$/i.test(v)) return false;
    if (v !== "" && !isNaN(Number(v))) return Number(v);
    return v;
  };

  const parseYaml = (text) => {
    const out = {};
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
      if (m) out[m[1].replace(/-/g, "_")] = parseValue(m[2]);
    }
    return out;
  };

  const clean = (raw) => {
    const out = {};
    const bool = (k) => {
      if (typeof raw[k] === "boolean") out[k] = raw[k];
    };
    const num = (k, min) => {
      if (typeof raw[k] === "number" && isFinite(raw[k]) && raw[k] >= min) out[k] = raw[k];
    };
    bool("enabled");
    bool("anywhere");
    num("breakpoint", 1);
    num("duration", 0);
    num("color_delay", 0);
    const v = raw.ios === true ? "on" : raw.ios === false ? "off" : raw.ios;
    if (["auto", "on", "off"].includes(v)) out.ios = v;
    return out;
  };

  const recompute = () => {
    cfg = { ...DEFAULTS, ...fileCfg, ...sharedCfg, ...userCfg };
    configure();
  };

  const loadFile = async () => {
    try {
      const r = await fetch(`${CONFIG_URL}?v=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) return; // no file: defaults
      fileCfg = clean(parseYaml(await r.text()));
      fileFound = true;
      recompute();
    } catch (_) {
    }
  };

  const loadRemote = async (tries = 60) => {
    const hass = getHass();
    if (!hass?.callWS || !hass.user) {
      if (tries > 0) setTimeout(() => loadRemote(tries - 1), 500);
      return;
    }
    const get = async (type) => {
      try {
        const r = await hass.callWS({ type, key: DATA_KEY });
        return r?.value && typeof r.value === "object" ? clean(r.value) : {};
      } catch (_) {
        return {};
      }
    };
    const [shared, user] = await Promise.all([
      get("frontend/get_system_data"),
      get("frontend/get_user_data"),
    ]);
    sharedCfg = shared;
    userCfg = user;
    recompute();
  };

  const saveUser = async (raw) => {
    const hass = getHass();
    if (!hass?.callWS) throw new Error("Home Assistant connection not ready");
    const value = clean(raw);
    await hass.callWS({ type: "frontend/set_user_data", key: DATA_KEY, value });
    userCfg = value;
    recompute();
  };

  const saveShared = async (raw) => {
    const hass = getHass();
    if (!hass?.callWS) throw new Error("Home Assistant connection not ready");
    if (!hass.user?.is_admin) throw new Error("only administrators can change the defaults for all users");
    const value = clean(raw);
    await hass.callWS({ type: "frontend/set_system_data", key: DATA_KEY, value });
    sharedCfg = value;
    recompute();
  };

  const resetUser = () => saveUser({});
  const resetShared = () => saveShared({});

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

  const apply = (instant) => {
    const show = !cfg.enabled || on || !mq.matches;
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
    css("--top-bar-t", cfg.duration / 1000 + "s");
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

  window.__dinamicTopBar = {
    version: VERSION,
    state: () => ({
      defaults: { ...DEFAULTS },
      file: { ...fileCfg },
      fileFound,
      shared: { ...sharedCfg },
      user: { ...userCfg },
      effective: { ...cfg },
      isAdmin: !!getHass()?.user?.is_admin,
    }),
    saveUser,
    resetUser,
    saveShared,
    resetShared,
  };

  addEventListener("wheel", (e) => e.deltaY && move(e.deltaY < 0, e), opt);
  addEventListener("touchstart", (e) => (y0 = e.touches[0].clientY), opt);
  addEventListener("touchmove", (e) => {
    const dy = e.touches[0].clientY - y0;
    if (Math.abs(dy) > 30) { move(dy > 0, e); y0 += dy; }
  }, opt);
  addEventListener("location-changed", reset);

  configure();
  loadFile();
  loadRemote();

  /* ------------------------------ Settings panel ----------------------------- */

  const range = (max, step) => ({
    number: { min: 0, max, step, mode: "slider", unit_of_measurement: "ms" },
  });

  const SCHEMA = [
    { name: "enabled", selector: { boolean: {} } },
    {
      name: "breakpoint",
      selector: { number: { min: 400, max: 3000, step: 50, mode: "box", unit_of_measurement: "px" } },
    },
    { name: "anywhere", selector: { boolean: {} } },
    { name: "duration", selector: range(1000, 25) },
    { name: "color_delay", selector: range(1000, 25) },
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
    anywhere: "Show the bar on every upward scroll",
    duration: "Animation duration",
    color_delay: "Color switch-off delay",
    ios: "iOS safe-area compensation",
  };

  const HELPERS = {
    enabled: "Turns the auto-hiding top bar on or off.",
    breakpoint: "Below this screen width the bar hides while you scroll. Above it, the bar stays visible.",
    anywhere: "Off: the bar returns only when you are at the top of the page. On: it returns on any upward scroll.",
    duration: "How fast the bar slides in and out.",
    color_delay: "Keeps the bar colors on until it has slid out of view.",
    ios: "Compensates for the notch in the iOS companion app. Automatic detects it for you.",
  };

  const toYaml = (d) =>
    [
      "# Dinamic Top Bar settings",
      "# Save as /config/www/dinamic-top-bar.yaml",
      "",
      `enabled: ${d.enabled}`,
      `breakpoint: ${d.breakpoint}`,
      `anywhere: ${d.anywhere}`,
      `duration: ${d.duration}`,
      `color_delay: ${d.color_delay}`,
      `ios: ${d.ios === "auto" ? "auto" : '"' + d.ios + '"'}`,
      "",
    ].join("\n");

  const PANEL_HTML = `
    <style>
      dinamic-top-bar-panel { display:block; height:100%; overflow:auto; box-sizing:border-box;
        background:var(--primary-background-color); color:var(--primary-text-color); }
      dinamic-top-bar-panel .dtb-header { display:flex; align-items:center; gap:8px; height:56px; padding:0 12px;
        box-sizing:border-box; position:sticky; top:0; z-index:1;
        background:var(--app-header-background-color, var(--primary-color)); color:var(--app-header-text-color, #fff); }
      dinamic-top-bar-panel .dtb-title { font-size:20px; }
      dinamic-top-bar-panel .dtb-main { max-width:640px; margin:0 auto; padding:16px; display:grid; gap:16px; }
      dinamic-top-bar-panel .dtb-pad { padding:0 16px 16px; }
      dinamic-top-bar-panel p { margin:0 0 12px; color:var(--secondary-text-color); font-size:14px; line-height:1.4; }
      dinamic-top-bar-panel .dtb-tabs { display:flex; gap:8px; margin:0 0 12px; }
      dinamic-top-bar-panel .dtb-tab { cursor:pointer; font:inherit; border-radius:999px; padding:6px 14px;
        border:1px solid var(--divider-color); background:none; color:var(--primary-text-color); }
      dinamic-top-bar-panel .dtb-tab.dtb-on { background:var(--primary-color); color:var(--text-primary-color, #fff);
        border-color:var(--primary-color); }
      dinamic-top-bar-panel .dtb-actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:12px; }
      dinamic-top-bar-panel .dtb-btn { cursor:pointer; font:inherit; border-radius:8px; padding:8px 16px;
        border:1px solid var(--divider-color); background:none; color:var(--primary-color); }
      dinamic-top-bar-panel .dtb-btn.dtb-primary { background:var(--primary-color); color:var(--text-primary-color, #fff);
        border-color:var(--primary-color); }
      dinamic-top-bar-panel .dtb-status { font-size:13px; color:var(--secondary-text-color); }
      dinamic-top-bar-panel .dtb-status.dtb-err { color:var(--error-color, #db4437); }
      dinamic-top-bar-panel textarea { width:100%; box-sizing:border-box; font:12px/1.4 monospace; padding:8px;
        border:1px solid var(--divider-color); border-radius:8px; background:var(--card-background-color);
        color:var(--primary-text-color); resize:vertical; }
    </style>
    <div class="dtb-header"><span class="dtb-menu"></span><span class="dtb-title">Dinamic Top Bar</span></div>
    <div class="dtb-main">
      <ha-card header="Settings">
        <div class="dtb-pad">
          <div class="dtb-tabs">
            <button class="dtb-tab dtb-on" data-mode="user">My settings</button>
            <button class="dtb-tab" data-mode="shared" hidden>All users</button>
          </div>
          <p class="dtb-note"></p>
          <div class="dtb-form"></div>
          <div class="dtb-actions">
            <button class="dtb-btn dtb-primary dtb-save">Save</button>
            <button class="dtb-btn dtb-reset">Reset user overrides</button>
            <span class="dtb-status"></span>
          </div>
        </div>
      </ha-card>
      <ha-card header="Export as YAML (optional)">
        <div class="dtb-pad">
          <p>To keep the defaults in a file instead, save this text as
          <code>/config/www/dinamic-top-bar.yaml</code>. Defaults saved from the <b>All users</b> tab take priority over this file.</p>
          <textarea class="dtb-yaml" rows="10" readonly></textarea>
          <div class="dtb-actions"><button class="dtb-btn dtb-copy">Copy YAML</button></div>
        </div>
      </ha-card>
    </div>`;

  class DinamicTopBarPanel extends HTMLElement {
    set hass(h) {
      this._hass = h;
      if (this._form) this._form.hass = h;
      if (this._menu) this._menu.hass = h;
    }
    set narrow(n) {
      this._narrow = n;
      if (this._menu) this._menu.narrow = n;
    }
    set route(_) {}
    set panel(_) {}

    connectedCallback() {
      if (this._built) return;
      this._built = true;
      this.innerHTML = PANEL_HTML;
      const $ = (s) => this.querySelector(s);
      const api = window.__dinamicTopBar;
      this._mode = "user";

      const menu = document.createElement("ha-menu-button");
      menu.hass = this._hass;
      menu.narrow = this._narrow;
      this._menu = menu;
      $(".dtb-menu").append(menu);

      const form = document.createElement("ha-form");
      form.schema = SCHEMA;
      form.hass = this._hass;
      form.computeLabel = (s) => LABELS[s.name] || s.name;
      form.computeHelper = (s) => HELPERS[s.name] || "";
      this._form = form;
      $(".dtb-form").append(form);

      const status = $(".dtb-status");
      const yaml = $(".dtb-yaml");
      const save = $(".dtb-save");
      const resetBtn = $(".dtb-reset");
      const tabs = this.querySelectorAll(".dtb-tab");
      const say = (msg, err) => {
        status.textContent = msg;
        status.classList.toggle("dtb-err", !!err);
      };
      const names = (o) => Object.keys(o).join(", ");

      const refresh = () => {
        const s = api.state();
        const shared = this._mode === "shared";
        this._defaults = s.defaults;
        const baseShared = { ...s.defaults, ...s.file };
        const baseUser = { ...baseShared, ...s.shared };
        this._base = shared ? baseShared : baseUser;
        this._data = shared ? { ...baseUser } : { ...s.effective };
        form.data = this._data;
        yaml.value = toYaml(this._data);

        tabs[1].hidden = !s.isAdmin;
        save.textContent = shared ? "Save for all users" : "Save";
        resetBtn.textContent = shared ? "Reset shared defaults" : "Reset user overrides";

        let note;
        if (shared) {
          note =
            "Defaults for all users. They override the YAML file, and each user's own overrides still win. " +
            "Other devices pick up changes after a page reload.";
          if (Object.keys(s.shared).length) note += ` Currently saved: ${names(s.shared)}.`;
        } else {
          const base = [
            s.fileFound ? "YAML file" : null,
            Object.keys(s.shared).length ? `defaults for all users (${names(s.shared)})` : null,
          ].filter(Boolean);
          note =
            `Base values: built-in defaults${base.length ? " + " + base.join(" + ") : ""}. ` +
            (Object.keys(s.user).length
              ? `Your user overrides: ${names(s.user)}.`
              : "You have no user overrides.") +
            " User overrides are saved in your Home Assistant account and follow you across devices.";
        }
        $(".dtb-note").textContent = note;
      };

      tabs.forEach((t) =>
        t.addEventListener("click", () => {
          this._mode = t.dataset.mode;
          tabs.forEach((x) => x.classList.toggle("dtb-on", x === t));
          say("");
          refresh();
        })
      );

      form.addEventListener("value-changed", (e) => {
        const next = {};
        for (const k of Object.keys(this._defaults)) {
          const v = e.detail.value?.[k];
          const empty = v === undefined || v === "" || (typeof v === "number" && isNaN(v));
          next[k] = empty ? this._data[k] : v;
        }
        this._data = next;
        form.data = next;
        yaml.value = toYaml(next);
        say("Not saved yet.");
      });

      save.addEventListener("click", async () => {
        const shared = this._mode === "shared";
        const over = {};
        for (const k of Object.keys(this._defaults)) {
          if (this._data[k] !== this._base[k]) over[k] = this._data[k];
        }
        say("Saving…");
        try {
          await (shared ? api.saveShared(over) : api.saveUser(over));
          refresh();
          say("Saved. Other open devices need a page reload.");
        } catch (e) {
          say(`Could not save: ${e?.message || e}`, true);
        }
      });

      resetBtn.addEventListener("click", async () => {
        const shared = this._mode === "shared";
        say("Resetting…");
        try {
          await (shared ? api.resetShared() : api.resetUser());
          refresh();
          say(shared ? "Shared defaults removed." : "User overrides removed.");
        } catch (e) {
          say(`Could not reset: ${e?.message || e}`, true);
        }
      });

      $(".dtb-copy").addEventListener("click", async (ev) => {
        const btn = ev.currentTarget;
        try {
          await navigator.clipboard.writeText(yaml.value);
        } catch (_) {
          yaml.select();
          document.execCommand("copy");
        }
        btn.textContent = "Copied";
        setTimeout(() => (btn.textContent = "Copy YAML"), 1500);
      });

      refresh();
      setTimeout(refresh, 1500);
    }
  }

  if (!customElements.get("dinamic-top-bar-panel")) {
    customElements.define("dinamic-top-bar-panel", DinamicTopBarPanel);
  }
})();
