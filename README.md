# Ember 🔥

Guided breathing exercise with a warm campfire visual. Follow the glowing ember to relax, focus, and sleep better.

## Problem

Many people struggle with anxiety, stress, and can't sleep. Breathing exercises are clinically proven to help regulate the nervous system, but most tools are clinical, generic, or require signup. Ember makes it warm, atmospheric, and meditative — like sitting by a campfire.

## Audience

- People with anxiety looking for a quick de-stress tool
- Meditators wanting a focal point
- Anyone who can't sleep and needs to calm their nervous system
- Developers wanting a mindful break

## Stack

- **Build**: Vite 6 + vanilla JavaScript
- **Visual**: HTML5 Canvas API — organic ember rendering with particle effects
- **Audio**: Web Audio API — procedurally generated fire crackling (no audio files)
- **Fonts**: Fraunces (headings), DM Sans (UI)
- **Zero dependencies**: No frameworks, no runtime libs

## Features

- 4 breathing patterns: Box (4-4-4-4), 4-7-8 (Relaxing Breath), Simple (4-4-4), Custom
- Duration: 1, 3, 5, 10 minutes
- Animated ember visual: organic rough-edged circle that pulses with breath, color shifts, particle sparks, smoke
- Optional fire crackling sound (procedural Web Audio)
- Haptic feedback on breath transitions (mobile)
- Session tracking: breath count, time remaining, progress ring
- Start/Pause/Reset controls
- Keyboard shortcuts: Space (start/pause), R (reset), S (sound)
- Fully offline after initial load
- No data sent anywhere, no signup required

## Mobile-First Responsive

- Base styles target 375px viewport (iPhone SE)
- Tablet (768px+) and desktop (1280px+) enhancements via min-width media queries
- Touch targets ≥ 44×44 px on all interactive elements
- Fluid typography with `clamp()` for all text sizes
- Fluid spacing with relative units and clamp()
- Central ember visual scales with viewport using vh units
- No horizontal scroll on any device
- No jQuery or heavy frameworks — < 100 KB JS gzipped

## How to Run

```bash
npm install
npm run dev     # development server
npm run build   # production build → dist/
npm run preview # preview production build
```

## How to Ship

```bash
rsync -az --delete dist/ user@server:/var/www/unique-apps/ember/
```

Also copy meta.json and README.md alongside for the dashboard.

## License

MIT
