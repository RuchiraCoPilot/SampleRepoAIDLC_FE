# Habit Tracker

A small Angular app where you add, see and delete the daily habits you track, and tick off the ones you did today. Habits are saved in your browser. The Calendar page shows the last 12 weeks as a heatmap, for all your habits together or for one habit you pick. The app has a bright light and dark look.

## Prerequisites

- Node.js 24 LTS (24.15 or newer) and npm

## Install

```bash
npm ci
```

## Run

```bash
npm start
```

Then open the local address printed in the terminal (usually http://localhost:4200).

## Test, lint, format and build

```bash
npm test               # unit tests (Vitest, through ng test)
npm run lint           # angular-eslint
npx prettier --check . # formatting
npm run build          # production build into dist/
```

## Look and feel

The app follows your device's light or dark setting until you press the sun/moon button in the header, and then keeps that choice on this device. Animations are skipped when your device asks for reduced motion. The layout works from 360px wide. The look needs a current browser (Chrome 123, Firefox 120 or Safari 17.5 or newer) because the colours use `light-dark()`. A saved theme can show your device's theme for a split second when the app opens.

## About your data

Habits are saved only in your browser's localStorage. They are cleared after 365 days without opening the app (each visit restarts the count), and clearing your browser data removes them at once. Check-offs are saved with each habit, by your device's local date, and are deleted together with it. Each habit's current and longest streak are saved with it, and are deleted together with it. Nothing is sent to a server. The Calendar page only reads the check-offs already saved with each habit and stores nothing new. The light/dark choice is the only other thing saved: it sits in localStorage under its own key, separate from your habits, and is cleared after 365 days without opening the app.
