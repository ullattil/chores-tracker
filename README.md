# ChronoChores

A time-block based daily task tracker with a gamified point and leveling system. Schedule tasks to specific time slots, earn points for completing them on time, and get penalized for procrastinating or letting them expire.

All data is stored in your browser's localStorage — no account or backend required.

---

## Running Locally

**Prerequisites:** Node.js 18+ and npm

```bash
# 1. Clone the repository
git clone <repo-url>
cd chores-tracker

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Other scripts

| Command | Description |
|---|---|
| `npm run dev` | Start local dev server with hot reload |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |

---

## Features

### Task Management

**Creating tasks**

Click **Add Task** (or click any hour slot in the Timeline view) to open the task modal. Each task has:

- **Title** — required
- **Description** — optional notes
- **Category** — one of 8 options (Health, Work, Home, Personal, Fitness, Social, Learning, Other), each with a distinct color
- **Start time** — set via a custom date/time picker
- **Duration** — quick presets (15m, 30m, 1h, 2h, 3h) or a custom minute value
- **Points** — how many points completing it on time is worth (presets: 5, 10, 15, 20, 30)

**Task statuses**

| Status | Description |
|---|---|
| Upcoming | Scheduled but start time hasn't arrived yet |
| Active | Currently in its time window |
| Done | Completed before the end time |
| Late | Completed after the end time |
| Expired | End time passed without completion |

**Deleting tasks**

Hover over any task card and click the trash icon. Deleting a task also removes its associated reminders.

---

### Views

**Timeline** — A scrollable hour-by-hour grid from 5 AM to midnight. Tasks are rendered as color-coded blocks at their scheduled position. Overlapping tasks are displayed in side-by-side columns. A red line marks the current time and auto-scrolls into view on load. Click any hour slot to open the Add Task modal with that time pre-filled.

**List** — All tasks for the selected day in a card layout, ordered by status: active first, then upcoming, completed/late, and expired.

**Alerts** — All active reminders, sorted with procrastination alerts at the top. Each alert shows its message, age, and action buttons.

**Stats** — Points total, level progress, completion/expiry counts, streak info, level roadmap, and a recent point history log.

**Date navigation** — Use the left/right arrows in the top bar to move between days. A **Today** button appears when you're viewing another day.

---

### Points & Scoring

| Event | Points |
|---|---|
| Complete on time | +15 |
| Complete late | +5 |
| Task expires | −10 |
| Streak bonus (2+ day streak) | +5 |
| Acknowledge a procrastination alert | +2 |
| Snooze first procrastination alert | −3 |
| Snooze repeat procrastination alert | −5 |

---

### Reminders & Alerts

The app checks task state every 60 seconds and generates in-app alerts automatically:

| Alert type | Trigger |
|---|---|
| Upcoming | 15 minutes before start time |
| Starting | At start time |
| Expiring | 30 minutes before end time |
| Procrastination | Every 2 hours while a task is active and incomplete |

Procrastination alerts have two responses:
- **"On it!"** — dismisses the alert and awards +2 pts
- **"Snooze"** — dismisses with a point penalty (−3 first time, −5 each repeat)

The app also requests browser notification permission on first load, so alerts can appear even when the tab is in the background.

A banner at the top of the page appears whenever you have active procrastination alerts.

---

### Leveling System

Your total points determine your level (1–10):

| Level | Name | Points required |
|---|---|---|
| 1 | Rookie | 0 |
| 2 | Apprentice | 100 |
| 3 | Achiever | 300 |
| 4 | Pro | 600 |
| 5 | Expert | 1,000 |
| 6 | Master | 1,500 |
| 7 | Champion | 2,200 |
| 8 | Legend | 3,000 |
| 9 | Mythic | 4,000 |
| 10 | Grandmaster | 5,500 |

Level and progress are shown in the header bar and in the Stats view.

---

### Streaks

A daily streak increments each day you complete at least one task on time. The header shows your current streak (if > 0) with a flame icon. Your longest ever streak is recorded in Stats.

---

### Data Persistence

All state (tasks, reminders, stats, point history) is saved to `localStorage` on every change and on tab close. No data is sent to any server. To wipe everything, use the **Reset All Data** button at the bottom of the Stats view.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| React 18 | UI framework |
| TypeScript | Type safety |
| Vite | Build tool and dev server |
| Tailwind CSS | Styling |
| date-fns | Date arithmetic and formatting |
| lucide-react | Icons |
| uuid | Unique task/reminder IDs |
