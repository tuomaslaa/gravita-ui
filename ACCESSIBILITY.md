# Accessibility review of Gravita UI 1.0.0

Reviewed on December 19, 2026 against selected [WCAG 2.2 Level A and AA criteria](https://www.w3.org/TR/WCAG22/). This review covers the supplied examples. Full conformance of the library or an application using it has not been established.

## Automated coverage

Run `npm ci`, `npx playwright install chromium firefox webkit` and `npm run test:browsers`. To repeat the axe checks only, run `npm test -- tests/accessibility.spec.js`.

The Chromium suite uses axe-core to check 12 initial views. The gallery, documentation and standalone example are checked in both themes. Orbit Studio has six dark views covering the dashboard, projects, a project detail, library, analytics and settings. The checks reported no violations of the enabled rules in these views after the fixes below. Automated rules cover only part of WCAG, and a passing scan leaves items requiring human judgment.

## Interaction checks and changes

| WCAG 2.2 criterion | Checks and changes |
| --- | --- |
| 1.4.3 Contrast, 1.4.10 Reflow | Scanned both supplied themes where available. Checked layouts down to 320 CSS pixels and allowed tables to scroll inside their containers. |
| 2.1.1 Keyboard, 2.1.2 No Keyboard Trap | Tested arrows, Enter, Space and Escape on representative menus, tabs, dialogs, forms, gallery controls and the sortable list. |
| 2.2.2 Pause, Stop, Hide | Tested the animation pause control and the reduced-motion preference on page load. |
| 2.4.1 Bypass Blocks | Added a skip link to the component gallery and documentation. Verified keyboard focus moves to the destination. |
| 2.4.3 Focus Order | Fixed focus return after closing dialogs in WebKit. Checked that a menu remains actionable when its containing dialog receives focus. |
| 2.5.3 Label in Name | Matched compact date labels to their accessible names and included visible profile initials and the shortcut in Studio button names. |
| 2.5.8 Target Size | Separated the dashboard carousel caption link from its slide buttons. |
| 4.1.2 Name, Role, Value | Checked native form values, reset behavior, disabled controls and programmatic names. |

Playwright exercises Chromium, Firefox and WebKit. The two clipboard tests use an in-memory clipboard on Firefox and WebKit. A separate local page in Safari 27.3 exercised the production build with ten checks covering gallery initialization, filtering, stepping, character counts, opening a dialog, focus return, theme selection, documentation, the projects table and navigation to a project. These Safari checks used scripted interactions.

## Before integrating

- Check keyboard focus, reading order, announcements and error messages with real assistive technology such as VoiceOver with Safari and NVDA with Firefox. This review did not include a screen reader session.
- Verify contrast after overriding the theme, including custom chart colors, image overlays, focus indicators and disabled states. Supply text alternatives for charts and meaningful image descriptions.
- Check every state of your application at 200% and 400% zoom, in forced colors, and with an actual touch screen. Emulated viewport sizes do not cover all of these conditions.
- Report barriers through [GitHub Issues](https://github.com/tuomaslaa/gravita-ui/issues), with the browser, assistive technology and steps to reproduce.
