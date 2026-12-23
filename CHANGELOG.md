## 1.1.0
- The top bar now stays visible on panels where hiding it breaks the layout: history, logbook, media, energy, to-do lists and calendar. By default it hides on Overview, the map and your own dashboards. To keep it visible there too, add `home`, `lovelace` or `map` to `always_visible`.
- The plugin now also recognizes the built-in Overview panel of Home Assistant 2026.2 and later (`ha-panel-home`), not only classic dashboards.
- New option `always_visible` to change that list (panel names as shown in the address bar).
- New features are available in the settings page and in the YAML file.

## 1.0.1
- Settings page: removed the "Export as YAML" block. The optional YAML file is still supported.

## 1.0.0
- First stable release.
- The plugin no longer writes anything to the browser console. Invalid or unknown options are silently ignored.
- Removed the `window.__dinamicTopBar.config()` debug helper.
- New **All users** tab in the settings page (administrators only): saves defaults for all users on the Home Assistant server, so no YAML file is needed.
- The YAML file is now optional; the page can still export it.

## 0.10.0 (beta)
- **Settings moved from the browser to the server.** They are no longer stored in `localStorage`, so they survive cache clears and are the same on every device.
- New optional shared file `/config/www/dinamic-top-bar.yaml`: same values for every device, no restart needed.
- New optional settings page (sidebar panel, enabled with `panel_custom`). Personal overrides are saved in your Home Assistant account (`frontend/set_user_data`) and follow you across devices. The page also generates ready-to-copy YAML for the shared file.
- Priority order: built-in defaults < shared YAML file < personal overrides.
- Removed the settings card.
- Invalid or unknown options are ignored with a console warning.
- `window.__dinamicTopBar.config()` returns the active configuration (handy for debugging).

## 0.9.0 (beta)
- First public beta.
- Auto-hides the dashboard top bar below a configurable width and shows it again on upward scroll.
- Settings card (per device, stored in the browser).
