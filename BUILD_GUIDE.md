# Build System

This document describes the TypeScript build system for the Doomscroll Pattern Interrupter extension.

## Quick Start

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Watch for changes (development)
npm run watch

# Type checking only (no emit)
npm run type-check

# Clean build artifacts
npm run clean
```

## Build Output

TypeScript compiles to:
```
dist/
├── src/
│   ├── types.js
│   ├── config.js
│   ├── ContentEngine.js
│   ├── platform/
│   │   ├── PlatformStrategy.js
│   │   ├── YouTubeShortsStrategy.js
│   │   └── PlatformRegistry.js
│   ├── classifier/
│   │   ├── similarity.js
│   │   ├── KeywordClassifier.js
│   │   ├── SeedSetClassifier.js
│   │   └── ClassifierFactory.js
│   ├── escalation/
│   │   └── EscalationStateMachine.js
│   ├── overlays/
│   │   ├── OverlayFactory.js
│   │   ├── SoftNudgeOverlay.js
│   │   └── HardInterruptOverlay.js
│   └── sync/
│       └── SyncService.js
├── data/
│   └── seed_examples.js
├── content.js
└── background.js
```

## Source Maps

Source maps are generated for debugging:
- `.js.map` files in the dist directory
- Enable source-level debugging in Chrome DevTools
- Map runtime errors back to TypeScript source

## TypeScript Configuration

See `tsconfig.json` for detailed compiler options:

### Key Settings
- **Strict Mode**: Enabled for maximum type safety
- **Target**: ES2020 for modern browsers
- **Module**: ES6 for tree-shaking
- **Declaration**: Generate `.d.ts` files for types

## Chrome Extension Integration

### Before Compilation
- Source: `.ts` files in project root
- Need compilation step before loading

### After Compilation
- Output: `.js` files in `dist/`
- Ready to load in Chrome extension

### Update manifest.json
After building, update reference to compiled files:

```json
{
  "content_scripts": [{
    "matches": ["*://www.youtube.com/*"],
    "js": [
      "dist/src/config.js",
      "dist/data/seed_examples.js",
      "dist/src/classifier/similarity.js",
      "dist/src/platform/PlatformStrategy.js",
      "dist/src/platform/YouTubeShortsStrategy.js",
      "dist/src/platform/PlatformRegistry.js",
      "dist/src/classifier/KeywordClassifier.js",
      "dist/src/classifier/SeedSetClassifier.js",
      "dist/src/classifier/ClassifierFactory.js",
      "dist/src/overlays/SoftNudgeOverlay.js",
      "dist/src/overlays/HardInterruptOverlay.js",
      "dist/src/overlays/OverlayFactory.js",
      "dist/src/escalation/EscalationStateMachine.js",
      "dist/src/sync/SyncService.js",
      "dist/src/ContentEngine.js",
      "dist/content.js"
    ]
  }],
  "background": {
    "service_worker": "dist/background.js"
  }
}
```

## Development Workflow

### 1. Code with Type Checking
```bash
npm run watch
```
This recompiles on every file change.

### 2. Test in Chrome
1. Open `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the project directory
5. Check console for TypeScript errors

### 3. Debug with Source Maps
1. Open DevTools (F12)
2. Sources tab shows `.ts` files
3. Set breakpoints directly in TypeScript
4. Step through with type information

## CI/CD Integration

Add to GitHub Actions or similar:

```yaml
- name: Install dependencies
  run: npm ci

- name: Type check
  run: npm run type-check

- name: Build
  run: npm run build
```

## Troubleshooting

### Build Fails with Type Errors
1. Run `npm run type-check` for detailed errors
2. Fix reported type issues
3. Re-run `npm run build`

### Changes Not Reflected
1. Stop current build process
2. Run `npm run clean && npm run build`
3. Reload extension in Chrome

### Module Not Found
1. Check import path is correct
2. Verify file exists in source directory
3. Run build to generate `.js` file

## Performance Notes

- Compiled output is only marginally larger than original JS
- Tree-shaking removes unused code
- Source maps add ~1MB (not included in distribution)

## Distribution

When preparing for distribution:
1. Build with `npm run build`
2. Include `dist/` directory
3. Include `manifest.json`
4. Include `src/overlays/overlays.css`
5. Include any other assets (icons, etc.)
6. Exclude source `.ts` files to reduce size
