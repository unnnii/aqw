/* Aquilae 2026 — Supabase connection and the event lists the forms read.
 *
 * The publishable key is designed to be public: row level security allows
 * INSERT on the two entry tables and nothing else. The service_role key is
 * never used by the site and must not be added here.
 */
window.AQUIL_SUPABASE = {
  url: 'https://rbmmhasdshbgxhjmshdk.supabase.co',
  key: 'sb_publishable_0MqgKOCfdpS2RjkFNjLWnw_gQrVZmFL'
};

/* kind decides which table an entry goes to; slug is what the forms send
 * and what ?event= matches. disabled hides an event from the forms without
 * deleting its code. closed keeps it listed but refuses new entries. spot
 * events are entered at the venue, not on a form. minPlayers is the minimum
 * squad a team event needs; the captain is a contact, not an automatic
 * player, so only listed members count. */
window.AQUIL_EVENTS = [
  { slug: 'table-tennis-boys',  label: 'Table Tennis (Boys)',  kind: 'individual' },
  { slug: 'table-tennis-girls', label: 'Table Tennis (Girls)', kind: 'individual' },
  { slug: 'carroms-boys',       label: 'Carroms (Boys)',       kind: 'team', minPlayers: 2 },
  { slug: 'carroms-girls',      label: 'Carroms (Girls)',      kind: 'team', minPlayers: 2 },
  { slug: 'chess',              label: 'Chess',                kind: 'individual' },
  { slug: 'arm-wrestling',      label: 'Arm Wrestling',        kind: 'individual', disabled: true, spot: true },
  { slug: 'penalty-shootout',   label: 'Penalty Shootout',     kind: 'individual', disabled: true, spot: true },
  { slug: 'throw-in-girls',     label: 'Throw In (Girls)',     kind: 'individual', disabled: true, spot: true },
  { slug: 'badminton-boys',     label: 'Badminton (Boys)',     kind: 'team', minPlayers: 2, closed: true },
  { slug: 'badminton-girls',    label: 'Badminton (Girls)',    kind: 'team', minPlayers: 2 },
  { slug: 'football-7s',        label: 'Football 7-a-side',    kind: 'team', minPlayers: 10 },
  { slug: 'basketball-3s',      label: 'Basketball 3x3',       kind: 'team', minPlayers: 3 },

  /* The unsplit slugs are kept so older entries still read properly. No form
   * offers them. */
  { slug: 'table-tennis',       label: 'Table Tennis (unsplit)', kind: 'individual', disabled: true },
  { slug: 'carroms',            label: 'Carroms (unsplit)',      kind: 'team', minPlayers: 2, disabled: true }
];

window.AQUIL_EVENT_BY_SLUG = {};
window.AQUIL_EVENTS.forEach(function (event) {
  window.AQUIL_EVENT_BY_SLUG[event.slug] = event;
});
window.AQUIL_ACTIVE_EVENTS = window.AQUIL_EVENTS.filter(function (event) {
  return !event.disabled;
});
window.AQUIL_INDIVIDUAL_EVENTS = window.AQUIL_ACTIVE_EVENTS.filter(function (event) {
  return event.kind === 'individual';
});

window.AQUIL_COURSES = [
  { value: 'bcom',       label: 'B.Com' },
  { value: 'bca',        label: 'BCA' },
  { value: 'bba',        label: 'BBA' },
  { value: 'ba',         label: 'BA' },
  { value: 'bsc',        label: 'B.Sc' },
  { value: 'psychology', label: 'Psychology' },
  { value: 'other',      label: 'Other' }
];

window.AQUIL_GROUPS = [
  { value: 'bcom-tax-a-mcom',   label: 'B.Com Tax A & M.Com' },
  { value: 'bcom-tax-b',        label: 'B.Com Tax B' },
  { value: 'bcom-ca-msw',       label: 'B.Com CA & MSW' },
  { value: 'bcom-fa-msc-evs',   label: 'B.Com FA & M.Sc EVS' },
  { value: 'bcom-ba',           label: 'B.Com BA' },
  { value: 'bsc-msc-psy',       label: 'B.Sc & M.Sc Psy' },
  { value: 'bba-im-bsw',        label: 'BBA IM & BSW' },
  { value: 'bba-ba-lsm',        label: 'BBA BA & LSM' },
  { value: 'bca-msc-ai',        label: 'BCA + M.Sc AI' },
  { value: 'bsc-ca-bcom-tt-gt', label: 'B.Sc CA, B.Com TT & GT' },
  { value: 'ba-ma-eng-bsc-eco', label: 'BA, MA Eng & B.Sc Eco' }
];

window.AQUIL_YEARS = [
  { value: '1', label: '1st year' },
  { value: '2', label: '2nd year' },
  { value: '3', label: '3rd year' }
];
