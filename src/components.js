export function tableMarkup(mode = 'both') {
  const withButton = mode === 'both' || mode === 'button'
  const withMenu = mode === 'both' || mode === 'menu'
  const rows = [
    ['Helix', 'violet', 'Live', 3280],
    ['Nova', 'amber', 'Review', 842],
    ['Atlas', 'blue', 'Live', 12600],
  ]
  const actions = (name) => {
    const button = `<button type="button" class="g-row-button" data-g-row="view" aria-label="View ${name}" title="View details"></button>`
    const menu = `<details class="g-menu">
          <summary aria-label="More actions for ${name}">•••</summary>
          <div>${withButton ? '' : '\n            <button type="button" data-g-row="view">View details</button>'}
            <button type="button" data-g-row="copy">Copy row</button>
            <button type="button" data-g-row="download">Download JSON</button>
          </div>
        </details>`
    return `
      <td class="g-row-actions">
        ${[withButton && button, withMenu && menu].filter(Boolean).join('\n        ')}
      </td>`
  }
  return `<div class="g-table">
  <table aria-label="Project traffic">
    <thead><tr>
      <th scope="col" data-sort="text">Project</th>
      <th scope="col" data-sort="text">Status</th>
      <th scope="col" data-sort="number">Visits</th>${mode === 'none' ? '' : '\n      <th scope="col">Actions</th>'}
    </tr></thead>
    <tbody>${rows
      .map(
        ([name, color, status, visits]) => `
    <tr>
      <td><i data-orb="${color}"></i>${name}</td>
      <td><span data-state="${status.toLowerCase()}">${status}</span></td>
      <td data-value="${visits}">${visits.toLocaleString('en-US')}</td>${mode === 'none' ? '' : actions(name)}
    </tr>`,
      )
      .join('')}
    </tbody>
  </table>
</div>`
}

export const picker = {
  type: 'date',
  format: 'long',
  week: '1',
  clock: '24',
  step: '900',
  layout: 'week',
}
export function pickerMarkup() {
  const { type, format, week, clock, step, layout } = picker
  const label = { date: 'Due date', 'datetime-local': 'Due date and time', time: 'Start time' }[
    type
  ]
  const attrs = []
  if (type !== 'time') {
    attrs.push('data-format="' + format + '"', 'data-week-start="' + week + '"')
    if (layout === 'compact') attrs.push('data-compact')
  }
  if (type !== 'date') attrs.push('data-clock="' + clock + '"', 'step="' + step + '"')
  return `<div class="g-date">
  <input type="${type}" name="due" aria-label="${label}"
    data-today ${attrs.join(' ')}>
</div>`
}
export const categories = [
  {
    id: 'data',
    name: 'Media & data',
    icon: 'layers',
    items: [
      {
        name: 'Orbit carousel',
        icon: 'gallery-horizontal-end',
        type: 'orbit',
        help: 'Swipe or drag to explore three worlds. Use the dots, the previous and next buttons, or the arrow keys to change slides.',
        html: `<section class="g-carousel" aria-label="Other worlds">
  <figure>
    <img src="./scenes/lyra.webp" alt="A ringed planet above a violet fjord">
    <figcaption>Lyra</figcaption>
  </figure>
  <figure hidden>
    <img src="./scenes/sol.webp" alt="A solar eclipse over amber dunes">
    <figcaption>Sol</figcaption>
  </figure>
  <figure hidden>
    <img src="./scenes/cygnus.webp" alt="A floating crystal in a glacial cavern">
    <figcaption>Cygnus</figcaption>
  </figure>
</section>`,
      },
      {
        name: 'Ring chart',
        icon: 'chart-pie',
        type: 'distribution',
        help: 'Hover over a segment to see its share. Select a segment or a legend button to keep that share in the center. The chart calculates percentages from your values.',
        html: `<div class="g-chart" role="group" aria-label="Storage by type">
  <div>
    <button type="button" data-value="640" data-color="#aa82ff">Photos</button>
    <button type="button" data-value="240" data-color="#45decf">Videos</button>
    <button type="button" data-value="120" data-color="#ff9179">Files</button>
  </div>
</div>`,
      },
      {
        name: 'Image comparison',
        icon: 'columns-2',
        type: 'comparison',
        help: 'Drag the divider or use the arrow keys to compare the same lake at dusk and at night. Use Home or End to reveal one view completely.',
        html: `<div class="g-compare" data-before="Dusk" data-after="Night">
  <div class="g-night">
    <img src="./scenes/dusk.webp" alt="Blue moonlight over a mountain lake">
  </div>
  <img src="./scenes/dusk.webp" alt="The same lake at sunset">
  <input type="range" min="0" max="100" value="48" aria-label="Compare dusk and night">
</div>`,
      },
      {
        name: 'Area chart',
        icon: 'chart-area',
        type: 'traffic',
        help: 'Hover to preview a day. Click, tap or drag to keep a value selected. Use the arrow keys to explore the series. The percentage compares the selected point with the previous one.',
        html: `<div class="g-area" aria-label="Page views"
  data-labels="May 1,May 2,May 3,May 4,May 5,May 6,May 7,May 8,May 9,May 10,May 11,May 12,May 13,May 14"
  data-values="840 1260 1070 1720 1610 2280 1460 1780 2640 2110 2390 2240 2890 3420">
</div>`,
      },
      {
        name: 'Data table',
        icon: 'table-2',
        type: 'records',
        help: 'Select a heading to sort. Choose a row action layout below to update the example and its code. The eye opens the row details. The menu copies the row or downloads it as JSON.',
        html: tableMarkup(),
      },
      {
        name: 'Reactive cards',
        icon: 'layers',
        type: 'cards',
        help: 'Hover over the cards or tap one to select it. The others shift to make room.',
        html: `<div class="g-deck">
  <button class="g-card" aria-pressed="false" aria-label="Moon"></button>
  <button class="g-card" aria-pressed="true" aria-label="Planet"></button>
  <button class="g-card" aria-pressed="false" aria-label="Star"></button>
</div>`,
      },
      {
        name: 'Lightbox',
        icon: 'scan',
        type: 'lightbox',
        help: 'Open a photo, then zoom and drag to explore it. Use the left and right arrows to move through the collection and Escape to return.',
        html: `<div class="g-lightbox" aria-label="Landscapes">
  <button type="button"><img src="./scenes/cygnus.webp" alt="Cygnus"></button>
  <button type="button"><img src="./scenes/sol.webp" alt="Sol"></button>
  <button type="button"><img src="./scenes/lyra.webp" alt="Lyra"></button>
</div>`,
      },
      {
        name: 'Image cropper',
        icon: 'crop',
        type: 'cropper',
        help: 'Drag or use the arrow keys to frame your image. Adjust zoom, then download a PNG of the visible area. The original stays untouched.',
        html: `<div class="g-crop" data-zoom="1.25">
  <img src="./scenes/dusk.webp" alt="Lake at sunset">
</div>`,
      },
      {
        name: 'Activity heatmap',
        icon: 'grid-3x3',
        type: 'heat',
        help: 'Explore daily activity by hovering, tapping or using the arrow keys. Select a day to keep its value in view. Each column represents one week.',
        html: `<div class="g-heatmap" aria-label="Daily edits" data-start="2026-03-02"
  data-values="0 1 4 2 0 0 0 3 6 2 5 0 1 0 0 2 3 7 8 2 1 3 6 2 5 4 8 0 6 3 5 9 2 0 0 2 1 8 4 7 3 1 0 2 4 6 0 0 0 3 1 0 3 4 1 0 4 7 8 5 9 2 1 6 9 3 5 9 9 0 7 4 6 8 3 1 0 3 0 1 0 3 4 0 4 2 6 1 7 5 2 1 4 6 8 5 9 1 8 2 7 5 9 6 0 3 7 4 8 3 2 5">
</div>`,
      },
    ],
  },
  {
    id: 'forms',
    name: 'Forms & inputs',
    icon: 'text-cursor-input',
    items: [
      {
        name: 'Text field',
        icon: 'text-cursor-input',
        type: 'email',
        help: 'Enter an email address and leave the field to check its format. The label stays visible as you type. Use the clear button to start over.',
        html: `<div class="g-field">
  <label>Email address</label>
  <input type="email" name="email" required
    placeholder="name@example.com" autocomplete="email"
    data-error="Enter an email address like name@example.com.">
  <small>Use your work or personal email.</small>
</div>`,
      },
      {
        name: 'Password field',
        icon: 'key-round',
        type: 'password',
        help: 'Use a sample value to try the visibility toggle and length indicator. The meter tracks the minimum character count. Set minlength on the input to change the target.',
        html: `<div class="g-password">
  <label>New password</label>
  <input type="password" name="password" autocomplete="new-password"
    required minlength="12" placeholder="Enter a sample password">
</div>`,
      },
      {
        name: 'Tag input',
        icon: 'tags',
        type: 'tags',
        help: 'Type a tag and press Enter or comma, paste several comma-separated tags, or pick a suggestion. Use Backspace in the empty field to remove the last tag. Each value is submitted separately.',
        html: `<div class="g-tags" data-name="skills" data-limit="5"
  data-suggestions="Motion,Research,Branding">
  <label>Skills</label>
  <input type="hidden" name="skills" value="Design">
  <input type="hidden" name="skills" value="Prototyping">
  <input type="text" placeholder="Add a skill…" autocomplete="off" maxlength="32">
</div>`,
      },
      {
        name: 'Autocomplete',
        icon: 'search',
        type: 'search',
        help: 'Start typing a planet name to filter the list. Use the arrow keys to highlight a suggestion, Enter to select it, or Escape to close the list.',
        html: `<div class="g-combobox">
  <input type="text" name="planet" autocomplete="off"
    aria-label="Planet" placeholder="Search planets…">
  <ul role="listbox" aria-label="Planets" hidden>
    <li role="option">Mercury</li>
    <li role="option">Venus</li>
    <li role="option">Earth</li>
    <li role="option">Mars</li>
    <li role="option">Jupiter</li>
    <li role="option">Saturn</li>
    <li role="option">Uranus</li>
    <li role="option">Neptune</li>
  </ul>
</div>`,
      },
      {
        name: 'File dropzone',
        icon: 'cloud-upload',
        type: 'upload',
        help: 'Drop files or browse your device. Each selection replaces the previous list. Files stay on your device. Remove individual files with the × button.',
        html: `<div class="g-dropzone">
  <label>
    <input type="file" name="files" multiple
      accept=".png,.jpg,.jpeg,.webp,.pdf" data-max-bytes="5242880"
      aria-label="Choose files">
    <span class="g-upload" aria-hidden="true"><span>↑</span></span>
    <strong>Drop files or <span>browse</span></strong>
    <small>PNG, JPG, WebP or PDF · 5 MB each</small>
  </label>
</div>`,
      },
      {
        name: 'Multi-step form',
        icon: 'milestone',
        type: 'wizard',
        help: 'Name a workspace, choose access and review both settings. Go back to edit any step. This demo keeps the result in your browser and sends nothing to a server.',
        html: `<form class="g-steps" aria-label="Workspace setup">
  <section data-step="Name">
    <label>Workspace name
      <input name="workspace" placeholder="Studio Nova" required
        pattern=".*\\S.*" maxlength="40">
    </label>
  </section>
  <section data-step="Access" hidden>
    <label>Who can join?
      <select name="access">
        <option>Invite only</option>
        <option>Anyone with a link</option>
      </select>
    </label>
  </section>
  <section data-step="Review" hidden>
    <strong data-field="workspace"></strong>
    <span data-field="access"></span>
  </section>
  <section data-complete hidden>
    <strong>Setup complete</strong>
    <span data-field="workspace"></span>
    <button type="reset">Start over</button>
  </section>
</form>`,
      },
      {
        name: 'Searchable multi-select',
        icon: 'list-filter',
        type: 'clients',
        help: 'Open the list and filter by name. Choices stay selected when filtered out. Escape clears the search, then closes the list.',
        html: `<details class="g-multiselect">
  <summary>Clients</summary>
  <input type="search" aria-label="Filter clients" placeholder="Find a client…">
  <div>
    <label class="g-check"><input type="checkbox" name="client" value="forma">Forma</label>
    <label class="g-check"><input type="checkbox" name="client" value="lumen" checked>Lumen</label>
    <label class="g-check"><input type="checkbox" name="client" value="north">North</label>
    <label class="g-check"><input type="checkbox" name="client" value="orbit" checked>Orbit</label>
  </div>
</details>`,
      },
      {
        name: 'Number stepper',
        icon: 'hash',
        type: 'quantity',
        help: 'Type a quantity, use the arrow keys or press the minus and plus buttons. The native number input sets the limits and step.',
        html: `<div class="g-stepper">
  <label>Team seats</label>
  <input type="number" name="seats" min="1" max="20" step="1" value="3">
</div>`,
      },
      {
        name: 'Growing textarea',
        icon: 'text-cursor-input',
        type: 'notes',
        help: 'Write a project note. The counter follows the native character limit. Browsers with field-sizing support grow the area as you type.',
        html: `<div class="g-textarea">
  <label>Project notes</label>
  <textarea name="notes" rows="3" maxlength="240" placeholder="Add a note…"></textarea>
</div>`,
      },
    ],
  },
  {
    id: 'selection',
    name: 'Pickers & controls',
    icon: 'sliders-horizontal',
    items: [
      {
        name: 'Date picker',
        icon: 'calendar-days',
        type: 'due',
        help: 'Choose a mode and customize the display. Open the picker to select a day or time. Apply confirms the time. Copy the code below to reuse your settings.',
        get html() {
          return pickerMarkup()
        },
      },
      {
        name: 'Color picker',
        icon: 'palette',
        type: 'spectrum',
        help: 'Drag across the gradient to set saturation and brightness. Adjust the hue, enter a hex code or choose a saved color. The selected color is available on the native color input.',
        html: `<div class="g-color"
  data-swatches="#a27aff #638bff #40dcca #ffa567 #ff6899">
  <input type="color" name="accent" value="#a27aff" aria-label="Accent color">
</div>`,
      },
      {
        name: 'Radio cards',
        icon: 'circle-dot',
        type: 'layouts',
        help: 'Choose one layout at a time. Use Tab to focus the group and the arrow keys to change the selection. The selected value is available in your form.',
        html: `<fieldset class="g-radios">
  <legend>View layout</legend>
  <label>
    <input type="radio" name="layout" value="list">
    <span class="g-layout" data-layout="list" aria-hidden="true"></span>
    List
  </label>
  <label>
    <input type="radio" name="layout" value="grid" checked>
    <span class="g-layout" data-layout="grid" aria-hidden="true"></span>
    Grid
  </label>
  <label>
    <input type="radio" name="layout" value="board">
    <span class="g-layout" data-layout="board" aria-hidden="true"></span>
    Board
  </label>
</fieldset>`,
      },
      {
        name: 'Checkbox group',
        icon: 'list-checks',
        type: 'channels',
        help: 'Select individual notification channels or use All channels to toggle the group. A dash means some channels are selected. Press Space to toggle a focused checkbox.',
        html: `<fieldset class="g-checks" aria-label="Notification channels">
  <label><input type="checkbox" data-select-all>All channels</label>
  <label><input type="checkbox" name="channels" value="email" checked>Email</label>
  <label><input type="checkbox" name="channels" value="push" checked>Push notifications</label>
  <label><input type="checkbox" name="channels" value="sms">SMS</label>
</fieldset>`,
      },
      {
        name: 'Range slider',
        icon: 'sliders-horizontal',
        type: 'budget',
        help: 'Drag either handle or tap the chart to adjust the price range. Each handle supports the arrow keys. Supply your own histogram with data-bars and set a minimum gap with data-gap.',
        html: `<div class="g-interval" role="group" aria-label="Price range"
  data-prefix="$" data-gap="10"
  data-bars="4 7 11 9 14 18 24 22 17 20 24 28 33 37 41 35 33 28 24 25 21 18 15 13 16 21 23 20 16 15 10 7 5 6 3 2">
  <input type="range" name="low" min="0" max="250"
    step="5" value="45" aria-label="Minimum price">
  <input type="range" name="high" min="0" max="250"
    step="5" value="185" aria-label="Maximum price">
</div>`,
      },
      {
        name: 'Mass slider',
        icon: 'sliders-horizontal',
        type: 'mass',
        help: 'Adjust the mass to change the size and shadow of the orb. Mass also affects how the components move.',
        html: `<label>Mass
  <input type="range" class="g-range" min="0.5" max="2" step="0.1" value="1">
</label>`,
        js: `const range = document.querySelector('.g-range')
range.addEventListener('input', () => {
  document.documentElement.style.setProperty('--g-mass', range.value)
})`,
      },
    ],
  },
  {
    id: 'navigation',
    name: 'Navigation & layout',
    icon: 'compass',
    items: [
      {
        name: 'Command palette',
        icon: 'command',
        type: 'commands',
        help: 'Press ⌘ K or Ctrl K, then type to filter the actions. Use the arrow keys to navigate, Enter to run a command and Escape to close.',
        html: `<div class="g-command">
  <button type="button" aria-haspopup="dialog">
    Quick actions <kbd>⌘ K</kbd>
  </button>
  <div hidden>
    <a href="#home" data-icon="⌂">Go home</a>
    <a href="#components" data-icon="◫">Browse components</a>
    <a href="#documentation" data-icon="≡">Read documentation</a>
    <a href="./gravita-ui.zip" download data-icon="↓">Download library</a>
  </div>
</div>`,
      },
      {
        name: 'Elastic menu',
        icon: 'list-collapse',
        type: 'menu',
        help: 'Open the menu and choose a section. Adjust bounce to change how the menu settles into place.',
        html: `<details class="g-menu">
  <summary>Jump to section</summary>
  <div>
    <a href="#home">Home</a>
    <a href="#components">Components</a>
    <a href="#documentation">Documentation</a>
  </div>
</details>`,
      },
      {
        name: 'Spring tabs',
        icon: 'columns-3',
        type: 'period',
        help: 'Select a time range to see its views. Use the left and right arrow keys to switch tabs, or Home and End to jump to the first and last tabs.',
        html: `<div class="g-tabs">
  <div role="tablist" aria-label="Time range">
    <button type="button" role="tab" aria-selected="true">Day</button>
    <button type="button" role="tab">Week</button>
    <button type="button" role="tab">Month</button>
  </div>
  <div role="tabpanel"><strong>1,284</strong> views</div>
  <div role="tabpanel" hidden><strong>8,612</strong> views</div>
  <div role="tabpanel" hidden><strong>34,901</strong> views</div>
</div>`,
      },
      {
        name: 'Pagination',
        icon: 'arrow-left-right',
        type: 'files',
        help: 'Browse two files per page. Use the arrow keys to move between pages, or Home and End to jump to the first and last pages.',
        html: `<div class="g-pagination" data-page-size="2" data-label="Files">
  <ul data-items>
    <li>Lyra.webp <small>88 KB</small></li>
    <li>Sol.webp <small>66 KB</small></li>
    <li>Cygnus.webp <small>242 KB</small></li>
    <li>Dusk.webp <small>117 KB</small></li>
    <li>Gravita.css <small>CSS</small></li>
    <li>Gravita.js <small>JS</small></li>
  </ul>
</div>`,
      },
      {
        name: 'Accordion',
        icon: 'rows-3',
        type: 'disclosure',
        help: 'Open a section to collapse the other one. Use Enter or Space on a heading. Add data-multiple to the group to keep several sections open.',
        html: `<div class="g-accordion">
  <details open>
    <summary>What is mass?</summary>
    <div>More mass slows motion and deepens shadows.</div>
  </details>
  <details>
    <summary>What is bounce?</summary>
    <div>Bounce controls how far elements spring back.</div>
  </details>
</div>`,
      },
      {
        name: 'Sortable list',
        icon: 'list-ordered',
        type: 'playlist',
        help: 'Drag a grip to change the order, or use the up and down buttons. Focus a grip and press the arrow keys, Home or End. Escape cancels a drag.',
        html: `<ol class="g-sort" aria-label="Slideshow order">
  <li data-id="lyra">
    <img src="./scenes/lyra.webp" alt="">
    <span>Lyra</span>
  </li>
  <li data-id="sol">
    <img src="./scenes/sol.webp" alt="">
    <span>Sol</span>
  </li>
  <li data-id="cygnus">
    <img src="./scenes/cygnus.webp" alt="">
    <span>Cygnus</span>
  </li>
</ol>`,
      },
    ],
  },
  {
    id: 'feedback',
    name: 'Actions & feedback',
    icon: 'sparkles',
    items: [
      {
        name: 'Notification center',
        icon: 'inbox',
        type: 'inbox',
        help: 'Select a message to toggle its read state. Filter the list to see unread items or mark them all as read. This example keeps changes on the page.',
        html: `<section class="g-inbox" aria-label="Notifications">
  <button type="button" data-unread data-id="invite">
    <span data-avatar="violet">AM</span>
    <span>Ari invited you to Orbit</span>
    <time>2m</time>
  </button>
  <button type="button" data-unread data-id="review">
    <span data-avatar="mint">JL</span>
    <span>Jules approved the design</span>
    <time>8m</time>
  </button>
  <button type="button" data-id="note">
    <span data-avatar="peach">SK</span>
    <span>Sam left a comment</span>
    <time>1h</time>
  </button>
</section>`,
      },
      {
        name: 'Activity timeline',
        icon: 'git-commit-vertical',
        type: 'history',
        help: 'Select an event to see its details. Use the timeline for release notes, delivery milestones or audit history. Each event opens independently.',
        html: `<section class="g-timeline" aria-label="Release history">
  <details data-tone="mint">
    <summary>Published <time>10:42</time></summary>
    Version 2.4 is live on the production site.
  </details>
  <details data-tone="violet" open>
    <summary>Review complete <time>10:26</time></summary>
    All 18 checks passed. Ready to publish.
  </details>
  <details data-tone="blue">
    <summary>Build created <time>10:12</time></summary>
    Generated the preview from the main branch.
  </details>
</section>`,
      },
      {
        name: 'Progress bar',
        icon: 'loader-circle',
        type: 'transfer',
        help: 'Resume, pause or restart a simulated export. Use a native progress element for real tasks. Remove data-duration to control progress from your application.',
        html: `<div class="g-progress" data-duration="12">
  <label>Exporting artwork</label>
  <progress max="100" value="64"></progress>
  <small>Orbit collection</small>
</div>`,
      },
      {
        name: 'Magnetic button',
        icon: 'magnet',
        type: 'magnet',
        help: 'Move your pointer near the button to draw it closer. Tap or click to make it bounce.',
        html: `<button class="g-button g-primary g-magnet">
  Pull me closer
</button>`,
      },
      {
        name: 'Spring switch',
        icon: 'toggle-right',
        type: 'toggle',
        help: 'Turn magnetic pull on or off. Adjust bounce to control how far the switch overshoots before settling.',
        html: `<label class="g-switch">
  <input type="checkbox" role="switch" checked>
  Magnetic pull
</label>`,
        js: `const toggle = document.querySelector('.g-switch input')
toggle.addEventListener('change', () => {
  const pull = toggle.checked ? 1 : 0
  document.documentElement.style.setProperty('--g-pull', pull)
})`,
      },
      {
        name: 'Star rating',
        icon: 'star',
        type: 'rating',
        help: 'Hover to preview a rating. Select a star to save it in the form, or use the arrow keys to change it. Clear removes the selection.',
        html: `<fieldset class="g-rating">
  <legend>How was your experience?</legend>
  <input type="radio" name="rating" value="1" aria-label="1 star">
  <input type="radio" name="rating" value="2" aria-label="2 stars">
  <input type="radio" name="rating" value="3" aria-label="3 stars">
  <input type="radio" name="rating" value="4" aria-label="4 stars" checked>
  <input type="radio" name="rating" value="5" aria-label="5 stars">
</fieldset>`,
      },
      {
        name: 'Gravita modal',
        icon: 'panels-top-left',
        type: 'modal',
        help: 'Open the modal to see nearby elements move aside. Add the g-react class to any element you want to move.',
        html: `<button class="g-button g-react" data-g-open="gravita">
  Open modal
</button>
<dialog class="g-dialog" id="gravita" aria-label="Gravita field">
  <h2>Gravita field</h2>
  <p>The modal pushes nearby elements aside and draws your attention to the center.</p>
  <form method="dialog">
    <button class="g-button g-primary">Close</button>
  </form>
</dialog>`,
      },
      {
        name: 'Toast notifications',
        icon: 'bell',
        type: 'notification',
        help: 'Show up to three notifications at once. Hover or focus to keep one open. Use the close button to dismiss it, or call gravita.toast(message) from your code.',
        html: `<button type="button" class="g-button" data-g-toast="Your changes have been saved.">
  Show notification
</button>`,
      },
      {
        name: 'Tooltip',
        icon: 'message-square-text',
        type: 'hint',
        help: 'Hover over the information button, tap it, or focus it with Tab to see the storage details. Press Escape to dismiss the tooltip.',
        html: `<span class="g-tooltip">
  <button type="button" class="g-info" aria-label="Storage details">i</button>
  <span role="tooltip">6.8 GB of 10 GB used</span>
</span>`,
      },
    ],
  },
]
export const components = categories.flatMap((group) => group.items)
