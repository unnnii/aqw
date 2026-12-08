/// <reference path="../pb_data/types.d.ts" />

/* Aquilae schema for the PocketBase box.
 *
 * Rules, in plain English:
 *   groups / events        -> public read, operators write
 *   scores                 -> public read, Admin and Scorer write
 *   entries / entry_members-> no public access at all; the only way in is the
 *                             POST /api/entries hook, which runs as the app
 *   operators              -> Admin manages; an operator may read themselves
 *   login_logs             -> Admin read, written by the auth hook
 *   visits                 -> public create (beacon), Admin read
 *
 * null  = superuser only (the console, the dashboard)
 * ""    = anyone, including guests
 */

migrate((app) => {
  /* ---------------------------------------------------------------- groups */
  const groups = new Collection({
    type: "base",
    name: "groups",
    fields: [
      { name: "slug", type: "text", required: true, max: 80, presentable: true },
      { name: "label", type: "text", required: true, max: 160 },
      { name: "sort", type: "number", onlyInt: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_groups_slug ON groups (slug)",
    ],
    listRule: "",
    viewRule: "",
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(groups);

  /* ---------------------------------------------------------------- events */
  const events = new Collection({
    type: "base",
    name: "events",
    fields: [
      { name: "slug", type: "text", required: true, max: 80, presentable: true },
      { name: "label", type: "text", required: true, max: 160 },
      { name: "board", type: "select", required: true, maxSelect: 1, values: ["hustle", "aquilae"] },
      { name: "kind", type: "select", required: true, maxSelect: 1, values: ["individual", "team"] },
      { name: "min_players", type: "number", onlyInt: true },
      { name: "max_players", type: "number", onlyInt: true },
      { name: "status", type: "select", required: true, maxSelect: 1, values: ["open", "closed", "disabled", "spot", "live"] },
      { name: "route", type: "text", max: 80 },
      { name: "venue", type: "text", max: 120 },
      { name: "sort", type: "number", onlyInt: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_events_slug ON events (slug)",
      "CREATE INDEX idx_events_board ON events (board)",
    ],
    listRule: "",
    viewRule: "",
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(events);

  /* --------------------------------------------------------------- entries */
  const entries = new Collection({
    type: "base",
    name: "entries",
    fields: [
      { name: "event", type: "relation", required: true, maxSelect: 1, collectionId: events.id },
      { name: "group", type: "relation", required: true, maxSelect: 1, collectionId: groups.id },
      { name: "team", type: "text", max: 160 },
      { name: "captain", type: "text", required: true, max: 160 },
      { name: "captain_roll", type: "text", required: true, max: 40 },
      { name: "captain_class", type: "text", max: 80 },
      { name: "captain_year", type: "number", onlyInt: true },
      { name: "phone", type: "text", required: true, max: 20 },
      { name: "ip_hash", type: "text", max: 64 },
      { name: "submitted_at", type: "autodate", onCreate: true, onUpdate: false },
    ],
    indexes: [
      "CREATE INDEX idx_entries_event ON entries (event)",
      "CREATE INDEX idx_entries_group ON entries (group)",
      "CREATE INDEX idx_entries_created ON entries (created)",
    ],
    /* PII: nothing is readable or writable through the record API. */
    listRule: null,
    viewRule: null,
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(entries);

  /* --------------------------------------------------------- entry_members */
  const members = new Collection({
    type: "base",
    name: "entry_members",
    fields: [
      { name: "entry", type: "relation", required: true, maxSelect: 1, collectionId: entries.id, cascadeDelete: true },
      { name: "event", type: "relation", required: true, maxSelect: 1, collectionId: events.id },
      { name: "name", type: "text", required: true, max: 160 },
      { name: "roll", type: "text", required: true, max: 40 },
      { name: "course", type: "text", max: 80 },
      { name: "year", type: "number", onlyInt: true },
      { name: "is_captain", type: "bool" },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_entry_members_event_roll ON entry_members (event, roll)",
      "CREATE INDEX idx_entry_members_entry ON entry_members (entry)",
    ],
    listRule: null,
    viewRule: null,
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(members);

  /* ---------------------------------------------------------------- scores */
  const scores = new Collection({
    type: "base",
    name: "scores",
    fields: [
      { name: "board", type: "select", required: true, maxSelect: 1, values: ["hustle", "aquilae"] },
      { name: "event", type: "relation", required: true, maxSelect: 1, collectionId: events.id },
      { name: "group", type: "relation", required: true, maxSelect: 1, collectionId: groups.id },
      { name: "points", type: "number", required: true },
      { name: "note", type: "text", max: 240 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_scores_board_event_group ON scores (board, event, group)",
    ],
    listRule: "",
    viewRule: "",
    createRule: '@request.auth.role = "Admin" || @request.auth.role = "Scorer"',
    updateRule: '@request.auth.role = "Admin" || @request.auth.role = "Scorer"',
    deleteRule: '@request.auth.role = "Admin"',
  });
  app.save(scores);

  /* ------------------------------------------------------------- operators */
  const operators = new Collection({
    type: "auth",
    name: "operators",
    fields: [
      { name: "display_name", type: "text", max: 120 },
      { name: "role", type: "select", required: true, maxSelect: 1, values: ["Admin", "Coordinator", "Scorer", "Desk"] },
      { name: "permissions", type: "select", maxSelect: 5, values: ["entries", "events", "teams", "scores", "users"] },
    ],
    passwordAuth: { enabled: true },
    otp: { enabled: false },
    oauth2: { enabled: false },
    mfa: { enabled: false },
    indexes: [
      "CREATE UNIQUE INDEX idx_operators_email ON operators (email)",
    ],
    listRule: '@request.auth.role = "Admin"',
    viewRule: '@request.auth.role = "Admin" || id = @request.auth.id',
    createRule: '@request.auth.role = "Admin"',
    updateRule: '@request.auth.role = "Admin"',
    deleteRule: '@request.auth.role = "Admin"',
    manageRule: '@request.auth.role = "Admin"',
  });
  app.save(operators);

  /* ------------------------------------------------------------ login_logs */
  const logs = new Collection({
    type: "base",
    name: "login_logs",
    fields: [
      { name: "operator", type: "relation", maxSelect: 1, collectionId: operators.id },
      { name: "email", type: "text", max: 160 },
      { name: "ip", type: "text", max: 64 },
      { name: "user_agent", type: "text", max: 300 },
    ],
    indexes: [
      "CREATE INDEX idx_login_logs_created ON login_logs (created)",
    ],
    listRule: '@request.auth.role = "Admin"',
    viewRule: '@request.auth.role = "Admin"',
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(logs);

  /* ---------------------------------------------------------------- visits */
  const visits = new Collection({
    type: "base",
    name: "visits",
    fields: [
      { name: "path", type: "text", required: true, max: 200 },
      { name: "ip_hash", type: "text", max: 64 },
      { name: "user_agent", type: "text", max: 300 },
    ],
    indexes: [
      "CREATE INDEX idx_visits_created ON visits (created)",
    ],
    listRule: '@request.auth.role = "Admin"',
    viewRule: '@request.auth.role = "Admin"',
    createRule: "",
    updateRule: null,
    deleteRule: null,
  });
  app.save(visits);
}, (app) => {
  /* Reverse dependency order. */
  for (const name of ["visits", "login_logs", "scores", "entry_members", "entries", "operators", "groups", "events"]) {
    try {
      app.delete(app.findCollectionByNameOrId(name));
    } catch (err) {
      /* collection already gone */
    }
  }
});
