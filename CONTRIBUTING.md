# Contributing to Gravita UI

Use Node.js 22.12 or newer in the 22.x series and npm. From the repository root, run the following commands.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run dev
```

Open the URL Vite prints. The gallery lives at the site root and Orbit Studio at `/live.html`. Run `npm run check` before submitting a change. For interaction changes, also run `npm run test:browsers`. See [the accessibility review](ACCESSIBILITY.md) for test coverage and limitations. The tests start their own server on port 4175.

## Proposing a change

For a bug report, include steps to reproduce it, the expected result, your browser and version, and a small HTML example. Use sample data and remove personal information. Read [SECURITY.md](SECURITY.md) for private reporting.

Keep pull requests focused. Explain the behavior change and include before and after screenshots for visible changes. Use Prettier on edited code. Contributions are licensed under the [MIT license](LICENSE). Only submit work you can share under those terms and identify third-party material.

## Adding a component

1. Start with semantic HTML and the existing CSS variables in `lib/gravita.css`. Check keyboard focus, light and dark themes, reduced motion and a 320 px viewport.
2. Keep the runtime dependency-free. In `lib/gravita.js`, register delegated listeners through `listen`, make `refresh()` safe to repeat and clean up timers and observers on `destroy()`. Keep declarations in sync with public API changes.
3. Add a copyable example in `src/components.js` and register its icon in `src/main.js`. Include the same example in `example.html` and a working use case in `studio.js`.
4. Add usage notes to the README, update the changelog and cover the behavior in `tests/`. Check the expected catalog counts, standalone ZIP and studio coverage.
5. For a new asset, record its origin and license. Keep third-party notices with every distribution that includes it.

To run just the standalone forms and Studio integration tests, use `npm test -- tests/forms.spec.js`. To inspect a production build, run `npm run build` then `npm run preview`.
