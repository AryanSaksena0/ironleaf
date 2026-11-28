# Ironleaf

A personal workout and food tracker for building muscle. It's built around one home gym and one school day. It installs on an iPhone from Safari, works offline, and has no account. All data stays on the phone, so use **Settings → Save backup** now and then.

## What's in it

- **Today** changes with the time of day:
  - Morning: grab your smoothie, plus the cafeteria cheat sheet.
  - After school: log lunch from memory, then see what you still need to eat.
  - Evening: make tomorrow's smoothie.
  - Always: your next workout, a 10-second check-in (sleep, tennis, a weekly weigh-in) and the gains check.
- **Train** has three full-body workouts (A, B, C) that rotate on their own, aiming for 4 a week with Saturday as tennis. They use only the home gym:
  - dumbbells from 3 to 25 lb
  - trap bar and plates
  - flat and incline benches
  - bands and the ab dolly

  Every exercise shows last time's numbers and what to beat. Dumbbell moves step up through the dumbbells you actually own, and the trap bar shows what plates to put on each side. When you've maxed out the 25s or run out of plates, it switches to slower and harder reps instead. Settings has switches for a barbell bench and a pull-up bar for when you get them.
- **Eat** splits the day into five times: breakfast, lunch, after school, dinner and before bed.
  - Lunch is logged by cafeteria bar and size.
  - Dinner is logged by tapping counts of roti, dal, sabzi, paneer, dahi and so on.
  - It never suggests protein powder.
- **Progress** has the gains check (workouts, weight trend, calories, protein, getting stronger, sleep), which names the main thing holding you back. It also has charts for bodyweight, each lift, consistency (with tennis days) and sleep.

Targets: about 3,000 calories (rising a little as weight goes up, plus any gains-check adjustments) and about 1.85 g of protein per kg of your latest weigh-in, around 110 g. No body stats are stored in the code; the app learns them from your weigh-ins.

## Run it on a computer

```bash
python3 -m http.server 5178
```

Then open http://localhost:5178.

## Put it on an iPhone

Host the folder anywhere with HTTPS, open the link in Safari, then tap **Share → Add to Home Screen**.

## Files

- `index.html`: the page shell and bottom tabs
- `styles.css`: all styling
- `js/data.js`: equipment, the three workouts, food lists, cafeteria tips
- `js/logic.js`: targets, progression, plate math, food totals, gains check (no DOM)
- `js/app.js`: screens and state
- `sw.js`: offline cache. Bump `VERSION` after changing files.
