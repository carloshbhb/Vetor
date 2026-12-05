# Universal Remotion Template Runtime

A generic execution layer for every composition registered in `video/src/Root.tsx`.
It discovers compositions from the Remotion bundle at runtime; no hard-coded template
catalog or per-template renderer integration is required.

## Discover templates

```bash
cd video
npm run templates:list
```

The JSON output includes composition ID, native width/height, FPS, frame count and duration.
This includes existing and future Remotion compositions registered in Root.

## Render any registered template

```bash
npm run templates:render -- --template InvestigativeStickmanPilot --props ./input/video.json --out ./out/investigative.mp4
```

- `--template`: exact Remotion composition ID.
- `--props`: optional JSON object passed to the composition as inputProps.
- `--out`: output MP4 path; defaults to `video/out/<composition-id>.mp4`.
- `--list`: list every composition and exit.

## Architecture contract

1. **Discovery**: Remotion's bundled Root is the source of truth. Any composition registered
   with `<Composition>` is automatically discoverable.
2. **Input**: template-specific props are passed through unchanged. The runtime does not
   silently rewrite content or assume every template uses the review schema.
3. **Metadata**: `selectComposition` evaluates each template's `calculateMetadata` using
   the supplied props, preserving its own duration, FPS and dimensions.
4. **Rendering**: H.264, CRF 18, yuv420p, BT.709, AAC audio when the composition supplies it.
5. **Safety**: this runtime only renders. It does not upload to YouTube, update Supabase,
   consume queue quotas, or invoke production workflows.

## Important distinction

"Any template" means any valid Remotion composition registered in this project's Root and
whose dependencies/assets are available in the bundle. Arbitrary external repositories,
unregistered components, or templates requiring unavailable proprietary assets still need
to be imported/registered and their dependencies installed first.
