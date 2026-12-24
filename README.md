[![Release](https://img.shields.io/github/v/release/branda-ran/dinamic-top-bar.svg)](https://github.com/branda-ran/dinamic-top-bar/releases/latest)
[![Marketplace Available](https://img.shields.io/badge/Marketplace-Available-brightgreen.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![License](https://img.shields.io/github/license/branda-ran/dinamic-top-bar.svg)](LICENSE)
# Dinamic Top Bar

Hides the Home Assistant top bar on dashboards and brings it back when you scroll up. Configure it from a settings page in the sidebar, with an optional YAML file for defaults.

<img width="800" height="778" alt="dinamic-top-bar" src="https://raw.githubusercontent.com/branda-ran/dinamic-top-bar/main/images/dinamic-top-bar.GIF" />


## Installation

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=branda-ran&repository=dinamic-top-bar&category=plugin)

Use the button above, or search for it by hand:

**Home Assistant 2026.11 or newer** → *Settings → Marketplace* → search for **Dinamic Top Bar** → *Install* → reload your browser.

**Home Assistant 2026.10 or older** → open *HACS* → search for **Dinamic Top Bar** → *Download* → reload your browser.

**Manual** → copy `dinamic-top-bar.js` from the `dist` folder to `/config/www/`, then *Settings → Dashboards → Resources → Add*: URL `/local/dinamic-top-bar.js`, type *JavaScript module*.

It works out of the box with the defaults below. No configuration is required.


## How it works

- **Where the bar hides.** By default on the Overview (`home`, or the legacy `lovelace`), the map and your own dashboards: the top bar hides when you scroll down and comes back when you scroll up (below the width set by `breakpoint`). It always stays visible on history, logbook, media, energy, to-do lists and calendar. You can change this list with `always_visible`: add `home` to keep the bar on Overview, or remove `energy` to let it hide there.

## Configuration (optional)

The plugin works out of the box with the defaults below. You can change them in three optional ways, and use any combination.

Priority, lowest to highest: **built-in defaults < YAML file < defaults for all users < user overrides**.

### 1. Settings page (recommended)

Add this to `configuration.yaml` and restart Home Assistant to get a **Dinamic Top Bar** entry in the sidebar:

```yaml
panel_custom:
  - name: dinamic-top-bar-panel
    url_path: dinamic-top-bar
    sidebar_title: Dinamic Top Bar
    sidebar_icon: mdi:page-layout-header
    module_url: /hacsfiles/dinamic-top-bar/dinamic-top-bar.js
```

The page has two tabs:

- **My settings**: your own values, saved in your Home Assistant account as **user overrides**. They follow you across devices and don't affect other users. Only the values you change are stored. **Reset user overrides** removes them.
- **All users** (administrators only): saves **defaults for all users** on the Home Assistant server, with no file to create. They apply to everyone who hasn't set their own override. **Reset shared defaults** removes them.

Other open devices pick up changes after a page reload. Add `require_admin: true` to the panel to hide the page from non-admin users.

### 2. YAML file (optional, same for all users)

If you prefer to keep defaults in a file, create `/config/www/dinamic-top-bar.yaml`. Home Assistant serves the `www` folder at `/local`, which is where the plugin looks for it. If the `www` folder didn't exist before, restart Home Assistant once after creating it.

```yaml
enabled: true      # turn the auto-hiding on/off
breakpoint: 1400   # px: below this width the top bar auto-hides
always_visible: history, logbook, media-browser, media, energy, todo, calendar
                   # panels (names from the address bar) where the bar never hides (e.g. add home, lovelace or map to keep it visible there)
anywhere: false    # true = show the bar on every upward scroll, not only at the top
duration: 250      # ms: bar animation
color_delay: 250   # ms: delay before colors switch off when hiding
ios: auto          # auto | on | off: iOS safe-area compensation
```

- Every line is optional; missing options use the defaults above.
- Changes apply when you reload the dashboard page. No restart needed.
- Only simple `key: value` lines are supported (no nesting or lists).
- Invalid or unknown options are ignored.
- `always_visible` takes panel names separated by commas. An empty value (`always_visible:`) lets the bar hide on every dashboard, including the panels listed by default.
- Defaults saved from the **All users** tab take priority over this file.
- Files in `www` are readable without logging in, so don't put anything private in this file.
- HACS updates never touch this file: HACS only manages its own folder, `www/community/dinamic-top-bar`.

## Exposed CSS variables

For themes and card-mod: `--top-bar-on` (0/1), `--top-bar-c` (0/1, colors), `--top-bar-h` (bar height), `--top-bar-t` (transition duration), `--top-bar-ios` (0/1).

## Support

Found a problem or have an idea? Open an [issue](../../issues) and include the plugin version (shown in HACS), your Home Assistant version, your device and browser/app (for example "iPhone 15, Companion app" or "Windows, Chrome"), and your configuration (YAML file and/or settings page values).

## Credits

Developed with the help of [Claude](https://www.anthropic.com/claude) by Anthropic.

## License

[MIT](LICENSE)
