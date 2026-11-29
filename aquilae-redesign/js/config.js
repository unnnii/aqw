/* Aquilae events — the one list the registration form reads.
   Statuses and routes match the console's seed data. Closed events and spot
   entries (signed up at the venue) are filtered out by js/register.js. */
window.AQUILAE_EVENTS = [
  { slug: "table-tennis", name: "Table Tennis", format: "Singles", route: "Batch entry", status: "live" },
  { slug: "chess", name: "Chess", format: "Knockout", route: "Individual", status: "live" },
  { slug: "carroms", name: "Carroms", format: "Doubles", route: "Team entry", status: "open" },
  { slug: "arm-wrestling", name: "Arm Wrestling", format: "Singles", route: "Spot entry", status: "open" },
  { slug: "penalty-shootout", name: "Penalty Shootout", format: "Singles", route: "Spot entry", status: "open" },
  { slug: "throw-in-girls", name: "Throw In — Girls", format: "Doubles", route: "Spot entry", status: "open" },
  { slug: "badminton-girls", name: "Badminton — Girls", format: "Doubles", route: "Team entry", status: "open" },
  { slug: "badminton-boys", name: "Badminton — Boys", format: "Doubles", route: "Team entry", status: "closed" },
  { slug: "football", name: "Football 7-a-side", format: "Group", route: "Team entry", status: "open" },
  { slug: "basketball", name: "Basketball 3x3", format: "Group", route: "Team entry", status: "open" }
];
