/* Aquilae 2026 — where the forms post, and the event lists they read.
 *
 * Entries go to PocketBase on the same origin. The route validates and writes
 * in one transaction, and the entry tables have no public read access, so a
 * browser can submit an entry but can never read anyone else's.
 */
window.AQUIL_ENTRIES_ENDPOINT = window.AQUIL_ENTRIES_ENDPOINT || '/api/entries';

/* Kept only so older cached pages do not throw. Nothing reads it any more. */
window.AQUIL_SUPABASE = {
  url: 'https://rbmmhasdshbgxhjmshdk.supabase.co',
  key: 'sb_publishable_0MqgKOCfdpS2RjkFNjLWnw_gQrVZmFL'
};

/* The board, in order. slug is what the forms send and what ?event= matches.
 * Individual events use register-individual.html; group events use register-team.html.
 * For team events, minPlayers and maxPlayers are the squad size printed in
 * the rule book. disabled removes an event from the form without deleting its
 * slug, closed keeps it listed but refuses new entries, and spot events are
 * entered at the venue rather than online. */
window.AQUIL_EVENTS = [
  { slug: 'spell-bee',           label: 'Spell Bee',                              kind: 'individual' },
  { slug: 'pic-story',           label: 'Pic Story',                              kind: 'individual' },
  { slug: 'visual-vortex',       label: 'Visual Vortex',                          kind: 'individual' },
  { slug: 'blackout-poem',       label: 'Blackout Poem',                          kind: 'individual' },
  { slug: 'east-quest',          label: 'East Quest (Treasure Hunt)',             kind: 'team', minPlayers: 5,  maxPlayers: 5 },
  { slug: 'popzilla',            label: 'Popzilla (Quiz)',                        kind: 'team', minPlayers: 2,  maxPlayers: 2 },
  { slug: 'gambit',              label: 'Gambit (Debate)',                        kind: 'team', minPlayers: 2,  maxPlayers: 2 },
  { slug: 'walk-of-fame',        label: 'Walk of Fame',                           kind: 'team', minPlayers: 14, maxPlayers: 20 },
  { slug: 'thousand-words',      label: 'Thousand Words',                         kind: 'individual' },
  { slug: 'impromptu',           label: 'Impromptu (Spot Dance)',                 kind: 'individual' },
  { slug: 'adzap',               label: 'Adzap',                                  kind: 'team', minPlayers: 3,  maxPlayers: 6 },
  { slug: 'dionysia-malayalam',  label: 'Dionysia (Malayalam)',                   kind: 'team', minPlayers: 3,  maxPlayers: 6 },
  { slug: 'dionysia-english',    label: 'Dionysia (English)',                     kind: 'team', minPlayers: 3,  maxPlayers: 6 },
  { slug: 'mellow-tunes',        label: 'Mellow Tunes (Eastern Group Singing)',   kind: 'team', minPlayers: 4,  maxPlayers: 10 },
  { slug: 'swar-aarohan',        label: 'Swar Aarohan (Solo Eastern Singing)',    kind: 'individual' },
  { slug: 'rhythm-and-groove',   label: 'Rhythm and Groove (Eastern Group Dance)', kind: 'team', minPlayers: 7, maxPlayers: 16 },
  { slug: 'fae-painting',        label: 'Fae Painting',                           kind: 'individual' },
  { slug: 'art-installation',    label: 'Art Installation',                       kind: 'team', minPlayers: 10, maxPlayers: 10 },
  { slug: 'voix-en-lumiere',     label: 'Voix en Lumière (Western Solo Singing)', kind: 'individual' },
  { slug: 'jam',                 label: 'Jam',                                    kind: 'individual' },
  { slug: 'allegra',             label: 'Allegra (Western Group Singing)',        kind: 'team', minPlayers: 4,  maxPlayers: 8 },
  { slug: 'step-up',             label: 'Step Up (Western Group Dance)',          kind: 'team', minPlayers: 7,  maxPlayers: 16 },
  { slug: 'ipl-auction',         label: 'IPL Auction',                            kind: 'team', minPlayers: 2 }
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
