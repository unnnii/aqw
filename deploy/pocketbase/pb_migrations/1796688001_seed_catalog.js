/// <reference path="../pb_data/types.d.ts" />

/* Seed the 11 official groups and the 33 events (23 Aquilae + 10 Hustle).
 *
 * The labels here are copied from aquilae-redesign/js/config.js and
 * aquilae-redesign/js/admin.js. If those files change, change this one too;
 * the tests below assert the counts so a half-finished edit fails loudly.
 */

const GROUPS = [
  { slug: "bcom-tax-a-mcom", label: "B.Com Tax A & M.Com", sort: 1 },
  { slug: "bcom-tax-b", label: "B.Com Tax B", sort: 2 },
  { slug: "bcom-ca-msw", label: "B.Com CA & MSW", sort: 3 },
  { slug: "bcom-fa-msc-evs", label: "B.Com FA & M.Sc EVS", sort: 4 },
  { slug: "bcom-ba", label: "B.Com BA", sort: 5 },
  { slug: "bsc-msc-psy", label: "B.Sc & M.Sc Psy", sort: 6 },
  { slug: "bba-im-bsw", label: "BBA IM & BSW", sort: 7 },
  { slug: "bba-ba-lsm", label: "BBA BA & LSM", sort: 8 },
  { slug: "bca-msc-ai", label: "BCA + M.Sc AI", sort: 9 },
  { slug: "bsc-ca-bcom-tt-gt", label: "B.Sc CA, B.Com TT & GT", sort: 10 },
  { slug: "ba-ma-eng-bsc-eco", label: "BA, MA Eng & B.Sc Eco", sort: 11 },
];

const AQUILAE = [
  { slug: "spell-bee", label: "Spell Bee", kind: "individual" },
  { slug: "pic-story", label: "Pic Story", kind: "individual" },
  { slug: "visual-vortex", label: "Visual Vortex", kind: "individual" },
  { slug: "blackout-poem", label: "Blackout Poem", kind: "individual" },
  { slug: "east-quest", label: "East Quest (Treasure Hunt)", kind: "team", min: 5, max: 5 },
  { slug: "popzilla", label: "Popzilla (Quiz)", kind: "team", min: 2, max: 2 },
  { slug: "gambit", label: "Gambit (Debate)", kind: "team", min: 2, max: 2 },
  { slug: "walk-of-fame", label: "Walk of Fame", kind: "team", min: 14, max: 20 },
  { slug: "thousand-words", label: "Thousand Words", kind: "individual" },
  { slug: "impromptu", label: "Impromptu (Spot Dance)", kind: "individual" },
  { slug: "adzap", label: "Adzap", kind: "team", min: 3, max: 6 },
  { slug: "dionysia-malayalam", label: "Dionysia (Malayalam)", kind: "team", min: 3, max: 6 },
  { slug: "dionysia-english", label: "Dionysia (English)", kind: "team", min: 3, max: 6 },
  { slug: "mellow-tunes", label: "Mellow Tunes (Eastern Group Singing)", kind: "team", min: 4, max: 10 },
  { slug: "swar-aarohan", label: "Swar Aarohan (Solo Eastern Singing)", kind: "individual" },
  { slug: "rhythm-and-groove", label: "Rhythm and Groove (Eastern Group Dance)", kind: "team", min: 7, max: 16 },
  { slug: "fae-painting", label: "Fae Painting", kind: "individual" },
  { slug: "art-installation", label: "Art Installation", kind: "team", min: 10, max: 10 },
  { slug: "voix-en-lumiere", label: "Voix en Lumière (Western Solo Singing)", kind: "individual" },
  { slug: "jam", label: "Jam", kind: "individual" },
  { slug: "allegra", label: "Allegra (Western Group Singing)", kind: "team", min: 4, max: 8 },
  { slug: "step-up", label: "Step Up (Western Group Dance)", kind: "team", min: 7, max: 16 },
  { slug: "ipl-auction", label: "IPL Auction", kind: "team", min: 2 },
];

/* The sports board as it exists in the console seed. These are not offered on
 * the public form, but the console and the combined scoreboard need them. */
const HUSTLE = [
  { slug: "table-tennis", label: "Table Tennis", kind: "individual", min: 1, max: 1, status: "live", route: "Class entry", venue: "Room 301" },
  { slug: "chess", label: "Chess", kind: "individual", min: 1, max: 1, status: "live", route: "Individual", venue: "Room 302" },
  { slug: "carroms", label: "Carroms", kind: "team", min: 2, max: 2, status: "open", route: "Team entry", venue: "Reading room" },
  { slug: "arm-wrestling", label: "Arm Wrestling", kind: "individual", min: 1, max: 1, status: "spot", route: "Spot entry", venue: "Quad" },
  { slug: "penalty-shootout", label: "Penalty Shootout", kind: "individual", min: 1, max: 1, status: "spot", route: "Spot entry", venue: "Football court" },
  { slug: "throw-in-girls", label: "Throw In — Girls", kind: "team", min: 2, max: 2, status: "spot", route: "Spot entry", venue: "Football court" },
  { slug: "badminton-girls", label: "Badminton — Girls", kind: "team", min: 2, max: 2, status: "open", route: "Team entry", venue: "3rd floor court" },
  { slug: "badminton-boys", label: "Badminton — Boys", kind: "team", min: 2, max: 2, status: "closed", route: "Team entry", venue: "3rd floor court" },
  { slug: "football-7-a-side", label: "Football 7-a-side", kind: "team", min: 7, max: 12, status: "open", route: "Team entry", venue: "SH ground" },
  { slug: "basketball-3x3", label: "Basketball 3x3", kind: "team", min: 3, max: 4, status: "open", route: "Team entry", venue: "SH court" },
];

migrate((app) => {
  const groupsCol = app.findCollectionByNameOrId("groups");
  const eventsCol = app.findCollectionByNameOrId("events");

  for (const g of GROUPS) {
    const rec = new Record(groupsCol);
    rec.set("slug", g.slug);
    rec.set("label", g.label);
    rec.set("sort", g.sort);
    app.save(rec);
  }

  let sort = 100;
  for (const ev of AQUILAE) {
    const rec = new Record(eventsCol);
    rec.set("slug", ev.slug);
    rec.set("label", ev.label);
    rec.set("board", "aquilae");
    rec.set("kind", ev.kind);
    rec.set("min_players", ev.min || (ev.kind === "team" ? 2 : 1));
    rec.set("max_players", ev.max || 0);
    rec.set("status", "open");
    rec.set("route", "Online entry");
    rec.set("sort", sort++);
    app.save(rec);
  }

  sort = 1;
  for (const ev of HUSTLE) {
    const rec = new Record(eventsCol);
    rec.set("slug", ev.slug);
    rec.set("label", ev.label);
    rec.set("board", "hustle");
    rec.set("kind", ev.kind);
    rec.set("min_players", ev.min || 1);
    rec.set("max_players", ev.max || 0);
    rec.set("status", ev.status);
    rec.set("route", ev.route);
    rec.set("venue", ev.venue);
    rec.set("sort", sort++);
    app.save(rec);
  }

  if (app.countRecords("groups") !== 11) {
    throw new Error("Expected 11 groups, got " + app.countRecords("groups"));
  }
  if (app.countRecords("events") !== 33) {
    throw new Error("Expected 33 events, got " + app.countRecords("events"));
  }
}, (app) => {
  for (const g of GROUPS) {
    try { app.delete(app.findFirstRecordByData("groups", "slug", g.slug)); } catch (err) {}
  }
  for (const ev of AQUILAE.concat(HUSTLE)) {
    try { app.delete(app.findFirstRecordByData("events", "slug", ev.slug)); } catch (err) {}
  }
});
