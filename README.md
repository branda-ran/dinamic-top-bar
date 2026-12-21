# Dinamic Top Bar

> **Beta (v0.10.0).** Feedback and bug reports are welcome in the issues.

Hides the Home Assistant top bar on small screens and brings it back when you scroll up. Includes a settings card, so no YAML or code editing is needed.

<img width="800" height="778" alt="dinamic-top-bar" src="https://github.com/user-attachments/assets/7cce88e6-9046-40f8-80a9-6192f5dc91d5" />

Hides the Home Assistant top bar on small screens and brings it back when you scroll up. Configured with a single optional YAML file, the same for every device.

## Installation (HACS)

1. HACS → ⋮ menu → **Custom repositories**.
2. Paste this repository's URL and choose the **Dashboard** category.
3. Install **Dinamic Top Bar** and reload your browser (clear the companion app cache if needed).

HACS adds the resource automatically. If it doesn't: *Settings → Dashboards → Resources*, URL `/hacsfiles/dinamic-top-bar/dinamic-top-bar.js`, type **JavaScript module**.

It works out of the box with the defaults below. No configuration is required.

## Configuration (optional)

The plugin works out of the box with the defaults below. There are two optional ways to change them, and you can use either or both.

Priority, lowest to highest: **built-in defaults < shared YAML file < personal overrides**.

### 1. Shared YAML file (same for everyone)

Create `/config/www/dinamic-top-bar.yaml`. Home Assistant serves the `www` folder at `/local`, which is where the plugin looks for it. If the `www` folder didn't exist before, restart Home Assistant once after creating it.

```yaml
enabled: true      # turn the feature on/off
breakpoint: 1400   # px: below this width the top bar auto-hides
anywhere: false    # true = show the bar on every upward scroll, not only at the top
duration: 250      # ms: bar animation
color_delay: 250   # ms: delay before colors switch off when hiding
ios: auto          # auto | on | off: iOS safe-area compensation
```

- Every line is optional; missing options use the defaults above.
- Changes apply when you reload the dashboard page. No restart needed.
- Only simple `key: value` lines are supported (no nesting or lists).
- Invalid or unknown options are ignored and reported in the browser console.
- Files in `www` are readable without logging in, so don't put anything private in this file.

### 2. Settings page (personal overrides)

Add this to `configuration.yaml` and restart Home Assistant to get a **Dinamic Top Bar** entry in the sidebar:

```yaml
panel_custom:
  - name: dinamic-top-bar-panel
    url_path: dinamic-top-bar
    sidebar_title: Dinamic Top Bar
    sidebar_icon: mdi:page-layout-header
    module_url: /hacsfiles/dinamic-top-bar/dinamic-top-bar.js
```

- Your changes are saved in your Home Assistant account, so they follow you across devices. Other users are not affected.
- Only the values you change are stored as overrides. Everything else keeps following the shared file or the defaults.
- **Reset my overrides** removes them.
- The page also generates the YAML for the shared file, ready to copy.
- Add `require_admin: true` to the panel to hide the page from non-admin users.

Check what's active from the browser console: `window.__dinamicTopBar.config()`.

## Upgrading from 0.9

Settings are now stored on the server instead of in the browser. The settings card and the per-browser settings are gone: copy your values into the YAML file or into the settings page (see above).

## Exposed CSS variables

For themes and card-mod: `--top-bar-on` (0/1), `--top-bar-c` (0/1, colors), `--top-bar-h` (bar height), `--top-bar-t` (transition duration), `--top-bar-ios` (0/1).

## Compatibility

This relies on the dashboard's internal structure (`hui-root`), which may change between Home Assistant versions. If it stops working after an update, please open an issue with your Home Assistant version.
