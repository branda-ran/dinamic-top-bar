# Dinamic Top Bar

> **Beta (v0.9.0).** Feedback and bug reports are welcome in the issues.

Hides the Home Assistant top bar on small screens and brings it back when you scroll up. Includes a settings card, so no YAML or code editing is needed.

<img width="800" height="778" alt="dinamic-top-bar" src="https://github.com/user-attachments/assets/7cce88e6-9046-40f8-80a9-6192f5dc91d5" />

## Installation (HACS)

1. HACS → ⋮ menu → **Custom repositories**.
2. Paste this repository's URL and choose the **Dashboard** category.
3. Install **Dinamic Top Bar** and reload your browser (clear the companion app cache if needed).

HACS adds the resource automatically. If it doesn't: *Settings → Dashboards → Resources*, URL `/hacsfiles/dinamic-top-bar/dinamic-top-bar.js`, type **JavaScript module**.

## Configuration

Add the **Dinamic Top Bar** card to any dashboard (or use YAML: `type: custom:dinamic-top-bar-card`).

| Option | Default | Description |
|---|---|---|
| Enable | on | Turns the whole feature on or off |
| Maximum width | 1400 px | Above this width the bar is always visible |
| Show on every upward scroll | off | When off, the bar only reappears once you're at the top of the page |
| Animation duration | 250 ms | How fast the bar slides in and out |
| Color delay | 250 ms | Keeps colors on until the bar has finished sliding out |
| iOS safe-area | auto | Compensates for the notch in the iOS companion app |

Settings are stored in the browser, so they apply **per device**.

## Exposed CSS variables

For themes and card-mod: `--top-bar-on` (0/1), `--top-bar-c` (0/1, colors), `--top-bar-h` (bar height), `--top-bar-t` (transition duration), `--top-bar-ios` (0/1).

## Compatibility

This relies on the dashboard's internal structure (`hui-root`), which may change between Home Assistant versions. If it stops working after an update, please open an issue with your Home Assistant version.
