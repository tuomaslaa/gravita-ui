# Release checklist

## For each release

1. Pick a version using semantic versioning. Update package.json and the lockfile, the documentation version in src/main.js, the CSS banner and CHANGELOG.md. Confirm the release commit and tag point to the reviewed code.
2. From a clean checkout run `npm ci`, `npx playwright install chromium firefox webkit`, `npm audit`, `npm run check` and `npm run test:browsers`. Review any audit findings. Verify keyboard interaction, focus order, zoom, reduced motion and contrast in both themes. Try the gallery and Studio in Firefox and Safari as well as Chromium.
3. Inspect `npm pack --dry-run` and the archive in `dist/gravita-ui.zip`. Serve the extracted ZIP over localhost. Open both HTML examples and verify the included license files.
4. Preview the full `dist/` directory on the intended hosting path, including the download links and third-party notices. Publish the contents of `dist/` to the root of the `gh-pages` branch with a `.nojekyll` file after review. Verify the live gallery and Studio. Keep registry credentials out of the repository.
5. Attach the ZIP to the release and publish the changelog. If distributing through npm, verify the installed version and both imports in a fresh consumer project.
