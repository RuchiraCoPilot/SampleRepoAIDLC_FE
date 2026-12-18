# Habit Tracker

A small Angular app where you add, see and delete the daily habits you track. Habits are saved in your browser.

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

## About your data

Habits are saved only in your browser's localStorage. They are cleared after 365 days without opening the app (each visit restarts the count), and clearing your browser data removes them at once. Nothing is sent to a server.
