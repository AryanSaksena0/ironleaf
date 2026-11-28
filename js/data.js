// Everything in here is built around one home gym and one school day.
// No body stats live in the code: the app learns weight from your weigh-ins.

// ---------- Equipment ----------
// Dumbbells in the house, lb per hand.
export const DUMBBELLS = [3, 5, 8, 10, 12, 15, 20, 25];

// Trap bar and plates. Both numbers can be changed in Settings.
export const TRAP_DEFAULT = { bar: 45, plates: 120 };
export const BARBELL_LB = 45;
// Plates you can put on each side, biggest first: [weight, how many per side].
export const PLATE_SIDE = [[25, 2], [10, 2], [5, 2]];

// ---------- Exercises ----------
// kind: how the weight works
//   db    = dumbbells, weight is per hand, moves up through DUMBBELLS
//   trap  = trap bar, weight is the total (bar + plates), +10 lb jumps (5 a side)
//   bar   = barbell, total weight, +10 lb jumps
//   plate = push-up style move with an optional plate on your back
//   reps  = bodyweight or band, just reps
// start: a sensible first weight. capTip: how to make it harder once 25 lb is too easy.
const X = (id, name, kind, muscles, cue, extra = {}) => ({ id, name, kind, muscles, cue, ...extra });

export const EXERCISES = [
  X('trap_dl', 'Trap bar deadlift', 'trap', 'Legs · glutes · back',
    'Stand in the middle, handles at your sides. Hips down, chest up, push the floor away. Stand tall, then lower with control.',
    { big: true, start: 95 }),
  X('trap_dl_hr', 'Trap bar deadlift, high reps', 'trap', 'Legs · glutes · back',
    'Lighter than in Workout A. Smooth reps, touch the plates down softly, no bouncing.',
    { big: true, start: 75 }),
  X('trap_row', 'Trap bar row', 'trap', 'Back · biceps',
    'Stand inside the bar and hinge until your chest is nearly flat. Pull the handles to your hips, squeeze, lower slowly.',
    { big: true, start: 75 }),
  X('db_bench', 'Dumbbell bench press', 'db', 'Chest · triceps',
    'Squeeze your shoulder blades together. Lower until the dumbbells are level with your chest, then press.',
    { big: true, start: 20, capTip: 'lower for 3 seconds and pause 1 second at the bottom' }),
  X('db_incline', 'Incline dumbbell press', 'db', 'Upper chest · shoulders',
    'Incline bench on a low angle. Lower to your upper chest with elbows slightly tucked.',
    { big: true, start: 15, capTip: 'lower for 3 seconds and pause 1 second at the bottom' }),
  X('db_row', 'One-arm dumbbell row', 'db', 'Back · biceps',
    'Hand and knee on the bench. Pull the dumbbell to your hip, pause, lower all the way. Reps are per arm.',
    { big: true, uni: true, start: 20, capTip: 'pause 2 seconds at the top of every rep' }),
  X('cs_row', 'Chest-supported row', 'db', 'Upper back',
    'Lie face down on the incline bench. Row both dumbbells and hold the squeeze for a second.',
    { start: 12, capTip: 'pause 2 seconds at the top of every rep' }),
  X('bss', 'Bulgarian split squat', 'db', 'Quads · glutes',
    'Back foot up on the bench, dumbbells at your sides. Drop straight down until your back knee nearly touches. Reps are per leg.',
    { big: true, uni: true, start: 10, capTip: 'lower for 3 seconds and pause at the bottom' }),
  X('db_ohp', 'Seated dumbbell press', 'db', 'Shoulders · triceps',
    'Bench back upright. Press overhead, lower to ear height.',
    { start: 15, capTip: 'lower for 3 seconds' }),
  X('lat_raise', 'Lateral raise', 'db', 'Side shoulders',
    'Slight bend in the elbows. Raise out to the sides to shoulder height and lower slowly. Light is normal here.',
    { start: 8, capTip: 'pause 1 second at the top' }),
  X('db_curl', 'Dumbbell curl', 'db', 'Biceps',
    'Elbows pinned to your sides. No swinging.',
    { start: 15, capTip: 'lower for 3 seconds' }),
  X('hammer_curl', 'Hammer curl', 'db', 'Biceps · forearms',
    'Thumbs up the whole time. Slow on the way down.',
    { start: 15, capTip: 'lower for 3 seconds' }),
  X('db_ohe', 'Overhead triceps extension', 'db', 'Triceps',
    'One dumbbell in both hands behind your head. Elbows point up, get a deep stretch.',
    { start: 20, capTip: 'pause in the deep stretch' }),
  X('calf', 'Single-leg calf raise', 'db', 'Calves',
    'On a step, dumbbell in one hand. Full stretch at the bottom, pause at the top. Reps are per leg.',
    { uni: true, start: 15, capTip: 'pause 2 seconds at the bottom' }),
  X('plate_pushup', 'Push-up with plate', 'plate', 'Chest · triceps',
    'Plate on your upper back (get someone to place it, or start without). Chest to the floor every rep.',
    { bwf: 0.65, start: 0 }),
  X('band_pd', 'Band lat pulldown', 'reps', 'Back · lats',
    'Anchor the band up high. Pull your elbows down to your ribs, squeeze, let it up slowly.',
    { repsTip: 'Use a stronger band or step further back' }),
  X('ab_dolly', 'Ab dolly rollout', 'reps', 'Abs',
    'On your knees, roll out until your lower back is about to sag, then pull back with your abs.',
    { repsTip: 'Roll out further, or pause 2 seconds at the far end' }),
  // Swaps
  X('goblet_squat', 'Goblet squat', 'db', 'Quads · glutes',
    'One dumbbell held at your chest. Sit deep, chest up, 3 seconds down.',
    { start: 25, capTip: 'do 1½ reps: down, halfway up, down again, then stand' }),
  X('db_rdl', 'Dumbbell Romanian deadlift', 'db', 'Hamstrings · glutes',
    'Soft knees, push your hips back, dumbbells slide down your thighs until you feel the stretch.',
    { start: 25, capTip: 'switch to one leg at a time' }),
  // Upgrades (turn on in Settings when you get the gear)
  X('bb_bench', 'Barbell bench press', 'bar', 'Chest · triceps',
    'Only with a spotter or safety bars. Bar to your lower chest, press up. Never grind out a last rep alone.',
    { big: true, start: 65 }),
  X('pullup', 'Pull-up', 'reps', 'Back · biceps',
    'Full hang to chin over the bar. Can’t do one yet? Jump up and lower yourself over 3–5 seconds; count those.',
    { big: true, repsTip: 'Hold a 5 lb plate between your feet or in a backpack' }),
];
export const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));

// ---------- The three workouts ----------
const S = (ex, sets, lo, hi, alts = []) => ({ ex, sets, lo, hi, alts });
export const WORKOUTS = [
  { id: 'A', name: 'Workout A', focus: 'Heavy deadlift · flat press', slots: [
    S('trap_dl', 3, 5, 8),
    S('db_bench', 3, 8, 12, ['plate_pushup']),
    S('db_row', 3, 8, 12, ['cs_row', 'trap_row']),
    S('lat_raise', 3, 12, 20),
    S('db_curl', 3, 8, 12, ['hammer_curl']),
    S('ab_dolly', 3, 6, 12),
  ] },
  { id: 'B', name: 'Workout B', focus: 'Split squat · incline press', slots: [
    S('bss', 3, 8, 12, ['goblet_squat']),
    S('db_incline', 3, 8, 12, ['db_bench']),
    S('trap_row', 3, 8, 12, ['db_row', 'cs_row']),
    S('db_ohp', 3, 8, 12),
    S('band_pd', 3, 10, 15),
    S('db_ohe', 3, 10, 15),
  ] },
  { id: 'C', name: 'Workout C', focus: 'High-rep deadlift · push-ups', slots: [
    S('trap_dl_hr', 3, 10, 15, ['db_rdl']),
    S('plate_pushup', 3, 8, 15, ['db_bench']),
    S('cs_row', 3, 10, 15, ['db_row']),
    S('lat_raise', 3, 12, 20),
    S('hammer_curl', 3, 8, 12, ['db_curl']),
    S('calf', 3, 12, 20),
  ] },
];
export const WORKOUT = Object.fromEntries(WORKOUTS.map(w => [w.id, w]));

// Gear upgrades swap an exercise everywhere it's the main pick.
export const UPGRADES = {
  barbell: { label: 'Barbell for bench press', sub: 'Swaps in barbell bench for dumbbell bench', from: 'db_bench', to: 'bb_bench', lo: 5, hi: 8 },
  pullup: { label: 'Pull-up bar', sub: 'Swaps in pull-ups for band pulldowns', from: 'band_pd', to: 'pullup', lo: 3, hi: 8 },
};

// ---------- Food ----------
// Rough numbers per serving: calories and grams of protein.
const F = (id, name, kcal, p, note = '') => ({ id, name, kcal, p, note });

export const FOODS = [
  // Breakfast
  F('smoothie', 'Grab-and-go smoothie', 730, 39, '1 cup milk, ¾ cup Greek yogurt, banana, 2 tbsp peanut butter, ⅓ cup oats'),
  F('eggs2', '2 boiled eggs', 145, 13, 'boil a batch on Sunday'),
  F('egg_sand', 'Egg & cheese sandwich', 420, 27, '2 eggs, 1 cheese slice, 2 bread'),
  F('yog_cup', 'Greek yogurt cup', 140, 15, 'single cup'),
  F('bites', 'A few bites of something', 150, 5, 'half a sandwich, a granola bar…'),
  F('banana', 'Banana', 105, 1),
  // Lunch add-ons
  F('add_eggs', '+ 2 hard-boiled eggs', 145, 13),
  F('add_cheese', '+ Extra cheese', 110, 7),
  F('add_beans', '+ Chickpeas or beans', 135, 7, 'half-cup scoop'),
  F('add_tofu', '+ Tofu', 100, 10, 'scoop'),
  F('milk_carton', 'Milk carton', 150, 8, '8 oz'),
  F('fruit', 'Fruit', 90, 1),
  F('chips', 'Chips', 150, 2, 'small bag'),
  F('dessert', 'Cookie or dessert', 200, 2),
  // After school
  F('eggs_toast', '3 eggs on 2 toast', 410, 27),
  F('paneer_sand', 'Paneer sandwich', 470, 27, '100 g paneer, 2 bread'),
  F('bhurji', 'Egg bhurji', 220, 13, '2 eggs'),
  F('yog_bowl', 'Greek yogurt bowl', 320, 20, '¾ cup yogurt, granola, honey'),
  F('pb_toast_milk', 'PB toast + glass of milk', 500, 20, '2 slices, 2 tbsp PB, 1 cup milk'),
  F('chana', 'Roasted chana', 180, 10, 'small bowl'),
  F('nuts', 'Handful of nuts', 165, 6),
  F('noodles', 'Instant noodles', 350, 8, '1 pack'),
  // Dinner at home
  F('roti', 'Roti', 120, 3.5),
  F('paratha', 'Paratha', 260, 6),
  F('rice', 'Rice', 205, 4, '1 cup'),
  F('dal', 'Dal', 200, 10, '1 bowl'),
  F('sabzi', 'Sabzi', 150, 4, '1 bowl'),
  F('paneer_dish', 'Paneer dish', 330, 16, '1 bowl'),
  F('rajma', 'Rajma or chole', 260, 12, '1 bowl'),
  F('dahi', 'Dahi', 150, 9, '1 bowl'),
  F('kadhi', 'Kadhi', 180, 6, '1 bowl'),
  F('sweet', 'Sweet / dessert', 250, 4),
  // Before bed
  F('milk', 'Glass of milk', 150, 8, '1 cup'),
  F('pb_toast', 'PB toast', 350, 16, '2 slices, 2 tbsp'),
];
export const FOOD = Object.fromEntries(FOODS.map(f => [f.id, f]));

// Cafeteria mains: pick one, then how much.
export const MAINS = {
  sandwich_bar: { name: 'Sandwich bar', note: 'veg sandwich with cheese', sizes: [['Small', 300, 12], ['Normal', 450, 18], ['Big', 650, 26]] },
  pasta_bar: { name: 'Pasta bar', note: 'pasta, sauce, a bit of cheese', sizes: [['Small', 400, 12], ['Normal', 600, 18], ['Big', 850, 25]] },
  salad_bar: { name: 'Salad bar', note: 'greens, toppings, dressing', sizes: [['Small', 200, 5], ['Normal', 350, 10], ['Big', 500, 15]] },
  hot_food: { name: 'Hot food', note: 'today’s veg main + side', sizes: [['Small', 350, 10], ['Normal', 550, 15], ['Big', 750, 20]] },
  pizza: { name: 'Pizza', note: 'cheese slices', sizes: [['1 slice', 285, 12], ['2 slices', 570, 24], ['3 slices', 855, 36]] },
};

// Your five eating times.
export const SLOTS = [
  { id: 'breakfast', name: 'Breakfast', when: 'on the way to school', items: ['smoothie', 'eggs2', 'egg_sand', 'yog_cup', 'bites', 'banana'] },
  { id: 'lunch', name: 'Lunch', when: 'cafeteria · log it after school', mains: Object.keys(MAINS), items: ['add_eggs', 'add_cheese', 'add_beans', 'add_tofu', 'milk_carton', 'yog_cup', 'fruit', 'chips', 'dessert'] },
  { id: 'after', name: 'After school', when: 'before the gym', items: ['eggs_toast', 'paneer_sand', 'bhurji', 'yog_bowl', 'smoothie', 'pb_toast_milk', 'chana', 'nuts', 'noodles'] },
  { id: 'dinner', name: 'Dinner', when: 'at home', items: ['roti', 'paratha', 'rice', 'dal', 'sabzi', 'paneer_dish', 'rajma', 'dahi', 'kadhi', 'sweet'] },
  { id: 'bed', name: 'Before bed', when: 'last thing', items: ['milk', 'yog_cup', 'pb_toast', 'nuts'] },
];
export const SLOT = Object.fromEntries(SLOTS.map(s => [s.id, s]));

// Read in the morning, use at lunch.
export const CAFE_TIPS = [
  ['Every day', 'Grab a milk carton. That’s 8 g of protein for zero effort.'],
  ['Sandwich bar', 'Double the cheese. Add egg if they have it. Pick the bigger bread.'],
  ['Pasta bar', 'Extra cheese, then put chickpeas or beans from the salad bar on top.'],
  ['Salad bar', 'A plain salad is a snack, not lunch. Pile on chickpeas, beans, eggs, tofu and cheese, and take bread.'],
  ['Hot food', 'Take the full portion even if it’s boring, and add a milk or yogurt.'],
  ['Rule', 'Every lunch gets at least one protein thing on it.'],
];

export const SMOOTHIE_STEPS = [
  '1 cup milk',
  '¾ cup Greek yogurt',
  '1 banana',
  '2 tbsp peanut butter',
  '⅓ cup oats',
];
