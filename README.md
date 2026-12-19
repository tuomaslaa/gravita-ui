# Gravita UI

Gravita UI includes 39 components built with HTML, CSS and vanilla JavaScript. Adjust mass, pull and bounce with CSS variables. The ES module has no runtime dependencies and includes TypeScript declarations.

Created by [Tuomas Laatikainen](https://github.com/tuomaslaa) · [MIT license](LICENSE)

[Live demo](https://tuomaslaa.github.io/gravita-ui/) · [All components](https://tuomaslaa.github.io/gravita-ui/#components) · [Orbit Studio](https://tuomaslaa.github.io/gravita-ui/live.html) · [Download ZIP](https://github.com/tuomaslaa/gravita-ui/releases/latest/download/gravita-ui.zip) · [Accessibility](https://github.com/tuomaslaa/gravita-ui/blob/main/ACCESSIBILITY.md)

![Gravita UI gallery in dark mode with interactive physics controls](https://raw.githubusercontent.com/tuomaslaa/gravita-ui/main/previews/gallery.png)

![Orbit Studio project dashboard with charts and artwork](https://raw.githubusercontent.com/tuomaslaa/gravita-ui/main/previews/orbit-studio.png)

## Quick start

Copy the `lib` folder to the root of your project. Load the stylesheet in the page’s `<head>` and initialize Gravita UI once per page.

```html
<link rel="stylesheet" href="./lib/gravita.css">
<button class="g-button g-primary g-magnet">Try it</button>
<script type="module">
  import { initGravita } from './lib/gravita.js'
  const gravita = initGravita()
</script>
```

**From the ZIP**, extract the archive and run `python3 -m http.server 8000 --bind 127.0.0.1` from the extracted directory. Open the [example page](http://127.0.0.1:8000/example.html) or [Orbit Studio](http://127.0.0.1:8000/live.html).

**From the source repository**, run `npm ci` and `npm run dev`. Use the address printed by Vite to browse the gallery, `/example.html` and `/live.html`. Vite serves images and icons from `public/`.

**With a bundler**, run `npm pack` in the repository and install the generated tarball in a consuming project with `npm install /path/to/gravita-ui-1.0.0.tgz`. The archive can also be downloaded from [GitHub Releases](https://github.com/tuomaslaa/gravita-ui/releases). The npm package includes only the library, type declarations, README and license. Use these imports in the consuming app's browser entry point.

```js
import 'gravita-ui/gravita.css'
import { initGravita } from 'gravita-ui'

const gravita = initGravita()
```

## Orbit Studio

Open Orbit Studio to try all 39 components in one workspace. The demo uses sample traffic and projects. It stores changes and resized image copies in local browser storage, which has a size limit. Images stay on this device. The presentation curtain is a screen sharing aid and resets on reload.

* Create a project, choose artwork and tags, then use the eye button to open its details. Crop the cover, compare colors and complete production tasks.
* Use Projects to choose clients, filter view counts, set the page size, sort matching rows and download a row as JSON. Leave the client selection empty to include all clients. Project notes save when you leave the text area.
* Use Library to import images, inspect them at full size and reorder the featured projects. Choose Change on a project to replace its source image.
* Explore Analytics by day, open notifications with the bell, and customize the accent color and motion in Settings. Press Ctrl K or Command K for quick navigation.


## Components

### Media & data

| Class | Usage |
| --- | --- |
| `.g-carousel` | Display labeled images with swipe, arrow, and page controls. |
| `.g-chart` | Show relative values as an interactive ring with a selectable legend. |
| `.g-compare` | Drag a divider across two views of the same subject. |
| `.g-area` | Explore a data series and compare neighboring values. |
| `.g-table` | Sort rows and add optional row buttons or dropdown menus. |
| `.g-deck` | Group cards together. Give each `.g-card` button an accessible name and an `aria-pressed` attribute. Set one card to `true` initially. |
| `.g-lightbox` | Browse, zoom and pan through a gallery of images. |
| `.g-crop` | Reframe an image and export its visible area. |
| `.g-heatmap` | Explore daily activity with mouse, touch or keyboard. |

### Forms & inputs

| Class | Usage |
| --- | --- |
| `.g-field` | Combine a floating label, a clear button, and inline validation. |
| `.g-password` | Toggle password visibility and show progress toward a minimum length. |
| `.g-tags` | Add or remove multiple named form values. |
| `.g-combobox` | Filter a list of suggestions as the user types. |
| `.g-dropzone` | Select local files by browsing or dragging them into the form. |
| `.g-steps` | Validate a multi-step form and review its values before finishing. |
| `.g-multiselect` | Search and select multiple named checkbox values. |
| `.g-stepper` | Adjust a number with buttons, arrow keys or direct entry. |
| `.g-textarea` | Grow a multiline input with its content and display a character count. |

### Pickers & controls

| Class | Usage |
| --- | --- |
| `.g-date` | Choose a date, a date and time, or a time. |
| `.g-color` | Select a color from a gradient, hex field or presets. |
| `.g-radios` | Choose one option from a set of radio cards. |
| `.g-checks` | Group checkboxes with an optional select-all control. |
| `.g-interval` | Filter a numeric range with two handles and an optional histogram. |
| `.g-range` | Style a range input. JavaScript updates the slider fill. Your application controls what the value changes. |

### Navigation & layout

| Class | Usage |
| --- | --- |
| `.g-command` | Find and run keyboard-friendly commands. |
| `.g-menu` | Create an elastic menu with `<details>`. Place a `<div>` containing links or buttons after the `<summary>`. |
| `.g-tabs` | Put buttons with `role="tab"` in a labeled `role="tablist"`. Follow the list with one `role="tabpanel"` per button, in the same order. |
| `.g-pagination` | Split a list into pages and navigate with buttons or the keyboard. |
| `.g-accordion` | Group native `<details>` sections with expandable headings. |
| `.g-sort` | Reorder items by dragging or using the keyboard. |

### Actions & feedback

| Class | Usage |
| --- | --- |
| `.g-inbox` | Filter unread notifications and update read status. |
| `.g-timeline` | Browse expandable events with timestamps. |
| `.g-progress` | Display progress and optionally simulate a timed task. |
| `.g-button` | Style a button or link. Add `.g-primary` for the primary action and `.g-magnet` for magnetic motion. |
| `.g-switch` | Wrap a checkbox with `role="switch"` and its visible name in a `<label>`. |
| `.g-rating` | Select or clear a five-star rating. |
| `.g-dialog` | Use a native `<dialog>`. Set the trigger’s `data-g-open` to the dialog ID. Add `.g-react` to nearby elements to make them move aside. |
| `[data-g-toast]` | Set the attribute on a button to the message you want to display. |
| `.g-tooltip` | Show a short description on hover, focus, or tap. |

## Searchable multi-select

```html
<details class="g-multiselect">
  <summary>Clients</summary>
  <input type="search" aria-label="Filter clients" placeholder="Find a client…">
  <div>
    <label class="g-check"><input type="checkbox" name="client" value="forma">Forma</label>
    <label class="g-check"><input type="checkbox" name="client" value="lumen" checked>Lumen</label>
  </div>
</details>
```

The search filters labels and preserves checked values. Escape clears a query, then closes the list and returns focus to the summary. Leave the search input unnamed. Read submitted values with `new FormData(form).getAll('client')`. Add `open` to start expanded.

## Number stepper

```html
<div class="g-stepper">
  <label>Team seats</label>
  <input type="number" name="seats" min="1" max="20" step="1" value="3">
</div>
```

The buttons use the native number input's step rules, including decimal increments. A button that changes the value fires both `input` and `change` on the input. Buttons are unavailable for disabled or read-only inputs and for `step="any"`. Direct entry follows native form validation.

## Growing textarea

```html
<div class="g-textarea">
  <label>Project notes</label>
  <textarea name="notes" rows="3" maxlength="240" placeholder="Add a note…"></textarea>
</div>
```

The count uses the same UTF-16 length as the browser's `maxlength`. Omit the limit to hide the count. Browsers supporting `field-sizing: content` grow the area up to `--g-textarea-max` (default `16em`). Other browsers use the native resizable text area. Call `gravita.refresh()` after changing values or constraints programmatically.

## Data table

Wrap a native table in `.g-table`. Put `data-sort="text"` or `data-sort="number"` on each sortable column header. Activate the header to alternate between ascending and descending order. For formatted numbers, put the unformatted number in the cell’s `data-value` attribute. The table sorts rows within each body and updates `aria-sort` on the active heading.

### Row actions

Add a plain column header and a `td.g-row-actions` cell to each row. Include the button, the menu, or both. Leave the view button empty to show the eye icon and provide a row-specific accessible name. Expand Data table on the demo site to choose a layout and copy its markup.

```html
<td class="g-row-actions">
  <button type="button" class="g-row-button" data-g-row="view" aria-label="View Helix" title="View details"></button>
  <details class="g-menu">
    <summary aria-label="More actions for Helix">•••</summary>
    <div>
      <button type="button" data-g-row="copy">Copy row</button>
      <button type="button" data-g-row="download">Download JSON</button>
    </div>
  </details>
</td>
```

The built-in actions show a detail dialog, copy tab-separated cell text to the clipboard or download the row as JSON. Use unique column names as JSON keys. Action cells are excluded. Rows emit a bubbling, cancelable `g-row-action` event before the built-in action runs. To add your own command, give a button a custom value such as `data-g-row="edit"` and handle the event.

```js
document.querySelector('.g-table').addEventListener('g-row-action', (event) => {
  const { action, row, fields } = event.detail
  if (action === 'edit') console.log(row, Object.fromEntries(fields))
})
```

## Elastic menu

Use a `details.g-menu` with a `summary` followed by a div containing buttons or links. On browsers with the Popover API the menu appears in the top layer, independently of table scrolling or neighboring cards. It opens above the trigger when space below is limited. Up and Down move between choices. Escape closes the menu and restores focus to the trigger.

## Notification center

Place message buttons inside `.g-inbox`. Assign a unique `data-id` to each and add `data-unread` for unread items. The example uses an initials badge, message text and a time in each button. Select Unread to filter, select a message to toggle its read state or choose Mark all read. Listen for `g-inbox-change` and read `event.detail.unread` for the remaining unread IDs. The demo keeps this state on the page.

## Activity timeline

Place native details elements inside `.g-timeline` in display order. Put the event name and time in each summary, and add `open` to expand any event initially. Optional `data-tone="mint"` and `data-tone="blue"` override the accent color. This component works without JavaScript.

## Progress bar

Wrap a label, a native progress element and an optional caption in `.g-progress`. Set the native value and maximum for real work. The percentage tracks updates to the progress element. Omit the value for indeterminate progress.

```html
<div class="g-progress">
  <label>Processing images</label>
  <progress max="40" value="15"></progress>
  <small>Orbit collection</small>
</div>
```

The example uses `data-duration="12"` to simulate a 12-second task with pause, resume and replay controls. The progress element emits `g-progress-complete` at the end of playback. This simulation does not transfer files.

## Password field

Use a `.g-password` wrapper with a label and a password input. A button switches between masked and visible text. The optional segmented meter tracks the length set by `minlength`. It only counts characters. Omit `minlength` to hide the meter. Use sample text when trying the example.

## Tag input

Place a label and an unnamed text input inside `.g-tags`. Set `data-name` to the submitted field name. Prepopulate values with hidden inputs of the same name. Each accepted tag is a separate form value. Use `new FormData(form).getAll('skills')` to read all tags in the example. The wrapper emits a change event on additions and removals.

Use `data-limit` for the maximum number of tags, `maxlength` for the character limit per tag and `data-suggestions` for comma-separated suggestions. Press Enter or comma to commit a tag. Paste a comma-separated or multiline list to add several. Duplicate checks ignore case. Remove a tag with its button or use Backspace in the empty field.

## Star rating

Use a `fieldset.g-rating` with a legend and five labeled radio inputs. Use the same name within one rating and a distinct name for each rating in a form. Mark one input `checked` for an initial selection. Hover previews the score. Click or use the arrow keys to select it. Clear removes the value and a form reset restores the original selection.

## Date and time picker

Wrap a labeled input in `.g-date`. The native input type determines which controls appear and the value submitted with your form.

| Input type | Value | Interaction |
| --- | --- | --- |
| `date` | `2028-02-29` | Pick a day from the week strip or the calendar. |
| `datetime-local` | `2028-02-29T14:30` | Choose a day and time, then press Apply. The week strip changes just the day when possible. |
| `time` | `14:30` | Select hours and minutes without a calendar. |

```html
<div class="g-date">
  <input type="datetime-local" name="appointment" aria-label="Appointment"
    data-today data-format="medium" data-clock="12" data-week-start="0" step="900">
</div>
```

All settings go on the input. Use `value` for an initial selection or `data-today` to initialize an empty field with the current local day or time, rounded to the closest available minute interval. Local times carry no time zone. The picker works at minute precision.

- `data-format` accepts `short`, `medium`, `long` or `full` for the English date label.
- `data-week-start="0"` starts weeks on Sunday. The default is Monday. Add `data-compact` to omit the week strip.
- `data-clock="12"` shows AM and PM. The default is 24-hour time.
- Set `step` in seconds. Use whole-minute intervals that divide one hour evenly, such as `60`, `300`, `600`, `900`, `1800` or `3600`. The default is one minute.
- Use `min`, `max` and `required` for constraints. Bounds use the same format as the value. The minute interval starts at the native step base, usually the minimum or the initial value.
- Arrow keys move by day or week. Home and End move to the week boundaries. Page Up and Page Down change the month. Escape discards pending edits. Committing a new value fires input and change events.

## Lightbox

Place one image inside each button in a `.g-lightbox`. Set descriptive alt text and optionally set `data-full` on the image to load a different full-size source. The default three-image layout can be replaced with a custom grid. Open an image, swipe or use the arrow keys to navigate, and use +, − or 0 to zoom and reset. Drag to pan and Escape to close.

## Image cropper

```html
<div class="g-crop" data-zoom="1.25" style="--g-aspect: 2">
  <img src="./scenes/dusk.webp" alt="Lake at sunset">
</div>
```

Drag or use the arrow keys to move the image. Set the frame aspect ratio using `--g-aspect`, initial magnification from 1 to 3 with `data-zoom`, and the horizontal and vertical positions from 0 to 1 with `data-x` and `data-y`. The default action saves a PNG up to 2560 pixels on its longest edge. Use local images or images with appropriate cross-origin permissions. To customize the action, supply a button label with `data-action` and handle the bubbling `g-crop` event.

```js
document.querySelector('.g-crop').addEventListener('g-crop', event => {
  event.preventDefault()
  const { canvas, x, y, zoom } = event.detail
  document.querySelector('#cover').src = canvas.toDataURL('image/webp', 0.9)
})
```

## Activity heatmap

```html
<div class="g-heatmap" aria-label="Daily visits" data-start="2026-03-02"
  data-values="0 5 6 2 4 7 9 2 6 0 1 4 8 3"></div>
```

Supply daily counts in chronological order starting on the given ISO date. Each column covers seven days. Hover to preview, then select a day to keep the value visible. Arrow keys move by day or week. Home and End jump to the first and last days. The bubbling `g-daychange` event supplies `detail.date` and `detail.value`. Call `gravita.refresh()` after updating the data.


## Area chart

Use `.g-area` with an `aria-label` for the metric, at least two space-separated numbers in `data-values` and optional comma-separated captions in `data-labels`. The curve scales to the smallest and largest values in the series. The badge shows the percentage change from the previous point and disappears when that comparison is undefined. Hover previews a point. Tap, click or drag to keep it selected. Arrow keys move one point. Home and End select the first and last points.

```html
<div class="g-area" aria-label="Weekly visits"
  data-values="1450 1590 1405 1810" data-labels="Week 1,Week 2,Week 3,Week 4"></div>
```

Update the data attributes and call `gravita.refresh()` to redraw the chart.

## Sortable list

Wrap the items in `ol.g-sort` with an accessible label. Each `li` needs a unique `data-id` and a `span` containing the row title. A thumbnail is optional. Drag a grip, use the up and down buttons, or focus the grip and press the arrow keys, Home or End. Press Escape to cancel an active drag.

After a move, the list dispatches a bubbling `g-reorder` event. Its detail includes zero-based `from` and `to` positions and an array of item IDs in the new order. The demo keeps changes in the current page. Your app can save the order with this event.

```js
document.querySelector('.g-sort').addEventListener('g-reorder', (event) => {
  const { from, to, order } = event.detail
  console.log(from, to, order)
})
```

## Color picker

Wrap a labeled `input[type=color]` in `.g-color`. Set `value` to a six-digit hex color. Add space-separated colors in `data-swatches` on the wrapper to offer presets. The original input holds the selected value and fires input and change events. Edit the hex field with or without the leading #. Incomplete values revert when you leave the field.

Use left and right on the gradient to adjust saturation, and up and down to adjust brightness. Hold Shift to change by ten percentage points. The hue slider and native color input are also keyboard accessible.

## Command palette

Place a trigger button and a hidden container of links or buttons inside `.g-command`. Give the trigger `type="button"` and `aria-haspopup="dialog"`. Use `data-icon` for an optional symbol on each command. Replace the example links with your own destinations. The palette uses the original elements, so click handlers still run. Press Ctrl K or ⌘ K to open the first visible launcher, type to filter its actions, and use arrow keys and Enter to choose one.

## Range slider

Put two labeled range inputs inside `.g-interval`, with the same minimum, maximum and step. Give the group an accessible name with `aria-label`. Set `data-gap` to reserve a minimum distance. Use `data-prefix` and `data-suffix` for units. Optional `data-bars` takes space-separated counts for equally spaced bins. The values remain on the two native inputs.

## Multi-step form

Use `form.g-steps` with a section for each `data-step` label and one final `data-complete` section. Hide all but the first section initially. Include a reset button to restart. Set `data-finish` on the form to customize the final button label. Review fields display multiple values, including tags, separated by commas. Each step validates its fields before advancing. Put `data-field="workspace"` on a text element to display the value of the named control during review.

The form dispatches a bubbling, cancelable `g-complete` event at the last step. Its `detail` contains the form data. Use `event.preventDefault()` to stay on the last step. The example runs locally without a server submission.

```js
document.querySelector('.g-steps').addEventListener('g-complete', (event) => {
  const workspace = event.detail.get('workspace')
  console.log(workspace)
})
```

## File dropzone

Wrap a labeled file input in `.g-dropzone`. Use `multiple` to allow a batch, `accept` for file extensions or MIME types, and `data-max-bytes` for a per-file size limit. Each selection replaces the previous one. Read accepted files from `input.files` after the change event. The remove button updates the same file list. This component handles local selection only. Your application handles any upload and server validation.

## Radio cards

Place labeled native radio inputs in a `.g-radios` fieldset with a descriptive legend. Give the options a shared name and distinct values. Use a unique name for each group in the same form. Mark one input as checked to set the initial selection. The optional `.g-layout` thumbnails illustrate the list, grid and board choices in the demo.

## Text field

Put a label, a text input and optional `<small>` hint in `.g-field`. The library links the label and hint to the input. Use native constraints like `required`, `type="email"`, or `pattern`. Validation runs on blur or an invalid form submission. Add `data-error` to the input to supply your own message. Otherwise, the field shows the browser’s validation message. The clear button returns focus to the field and fires an input event.

## Checkbox group

Wrap labeled native checkboxes in a `<fieldset class="g-checks">` with a legend or accessible name. Optionally add a checkbox with `data-select-all`. Its mixed state indicates a partial selection. Select all changes only enabled options and fires input and change events on each changed option. Use `<label class="g-check">` for a standalone checkbox.

## Pagination

Set `data-page-size` on `.g-pagination` and place the items inside one direct child with `data-items`. Each child of that list counts as an item. The default page size is 10. Set `data-page` to start on a different page and `data-label` to name the navigation controls. Call `gravita.refresh()` after changing the items or page size.

Use the left and right arrow keys on a page control to step through the list. Home and End jump to the first and last pages. Listen for `g-pagechange` on the container to read `event.detail.page`, `event.detail.pages` and `event.detail.total`. All items are local to the page.

Wrap a `.g-table` in `.g-pagination` and add `data-items` to the table body to paginate rows. Sorting uses all rows and returns to the first page.

## Orbit carousel

Use a labeled `<section class="g-carousel">` with one `<figure>` per slide. Include an image with descriptive alt text and a short `<figcaption>`. Hide all but the first figure initially. The library adds navigation controls and a live slide counter. Swipe, drag, select a dot, or use the arrow keys while a control has focus.

## Ring chart

Place a legend inside `<div class="g-chart" role="group" aria-label="Storage by type">`. The legend is a `<div>` containing buttons. Give each button a category name, a numeric `data-value`, and an optional `data-color` such as `#aa82ff`. The library calculates percentages from positive values. To change the initial selection, add `aria-pressed="true"` to one button. Call `gravita.refresh()` after changing values.

## Image comparison

Place the background image first, the foreground image second, and a range input last inside `.g-compare`. The range sets the percentage of the foreground shown from the left. Add the labels with `data-before` and `data-after`. Use matching image dimensions and framing for a seamless transition. The included example uses the same illustration twice with an optional `.g-night` wrapper for a moonlit color treatment. You can replace that wrapper with a separate image.

The downloadable ZIP includes the four demo images in `scenes/`. Keep that folder beside your page or change the image paths. The source repository serves the same files from `public/scenes/`.

## Autocomplete

Place a labeled text input and a hidden `role="listbox"` inside `.g-combobox`. Give each suggestion `role="option"`. The search matches any part of the text regardless of case. Use the arrow keys and Enter to choose an option. Escape closes the list without changing the text. Users can also enter their own value. Listen for `input` or `change` on the field to read the selection.

## Accordion

Wrap each section in `<details>` with a `<summary>` followed by a content `<div>`. Set `open` on the section to expand initially. Each accordion keeps one section open at most. Add `data-multiple` to `.g-accordion` to allow multiple open sections. The headings support Enter and Space.

## Tooltip

Place the trigger first in `.g-tooltip`, followed by a short description with `role="tooltip"`. Gravita UI associates the description with the trigger using `aria-describedby`. Use a button for keyboard and touch access. Press Escape or tap outside to dismiss. Keep essential information and interactive controls outside the tooltip.

## Spring tabs

Set `aria-selected="true"` on the initial tab and add `hidden` to the other panels. Gravita UI links tabs with their panels and keeps the selected tab in the focus order. Use the left and right arrow keys to cycle through enabled tabs, or Home and End to jump to the first and last tabs.

## Toast notifications

Add `data-g-toast="Changes saved."` to a button or call `gravita.toast('Changes saved.')` after an action succeeds. Messages appear as plain text in a polite live region. Up to three appear at once. The five-second timer pauses on hover or focus and restarts when you leave. To keep a message open until dismissal, set its duration to zero.

```js
const dismiss = gravita.toast('Uploading files…', { duration: 0 })
// When the upload finishes
dismiss()
gravita.toast('Upload complete.', { duration: 3000 })
```

## Themes and physics

Add `data-theme="light"` to the `<html>` element to use the light theme. CSS variables inherit from parent elements, so you can also override them on individual components.

```css
:root {
  --g-mass: 1;
  --g-pull: 1;
  --g-bounce: 1;
  --g-accent: #b7a3ff;
  --g-ink: #180e31;
  --g-radius: 12px;
}
```

* Mass (`--g-mass`, 0.5–2) affects inertia and shadow depth.
* Pull (`--g-pull`, 0–2) controls how far buttons and cards move.
* Bounce (`--g-bounce`, 0–2) controls how far elements overshoot before settling.
* Gravita UI respects the `prefers-reduced-motion` setting.

To limit interactions to part of the page, call `initGravita(element)`. Keep the trigger and its dialog inside the same root element. Call `gravita.refresh()` after adding components or changing variables. Use `gravita.destroy()` to remove event listeners and stop spring motion.

## Developing the demo site

The source repository includes a Vite site and Playwright tests. Development and CI use Node.js 22.12 or later in the 22.x series and npm. The default suite runs in Chromium and includes axe-core checks, touch emulation and reduced motion. The extended suite also covers Firefox and WebKit.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install development dependencies. |
| `npm run dev` | Start the local demo site. |
| `npm run build` | Build the production site and downloadable ZIP package. |
| `npx playwright install chromium` | Install the test browser. |
| `npm test` | Run the Chromium suite. |
| `npx playwright install firefox webkit` | Install the additional browser engines. |
| `npm run test:browsers` | Run interaction tests in all three engines and axe scans in Chromium. |
| `npm run check:package` | Install the local tarball in a temporary project and verify its contents, exports and types. |
| `npm run check` | Build the demo, check the package and run the browser tests. |
| `node scripts/glass.mjs` | Regenerate the orb textures. |

Deploy the contents of `dist/` together. The site uses relative paths and can be served under a subdirectory. The source repository contains `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md` and the maintainer checklist in `RELEASING.md`.

## License and credits

The library and original demo code use the [MIT license](LICENSE). Keep the copyright and permission notice with copies of the software.

The site and downloadable example include Geist and Lucide assets under their own licenses. See `public/studio-licenses.txt` in the source or `studio-licenses.txt` in the ZIP. The built gallery also includes Highlight.js, with notices in `dist/licenses.txt`. The scene artwork is documented in `ARTWORK.md` in the source and ZIP.
