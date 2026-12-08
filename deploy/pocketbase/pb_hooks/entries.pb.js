/// <reference path="../pb_data/types.d.ts" />

/* POST /api/entries — the only way a registration reaches the database.
 *
 * Accepts both payload shapes the public forms already send:
 *   individual: { event, captain, captain_roll, captain_class, captain_year,
 *                 batch_group, phone, participants[] }
 *   team:       { event, team, captain, captain_roll, captain_class,
 *                 captain_year, team_group, phone, members[] }
 *
 * Everything is validated here and written in one transaction, so a partial
 * team can never land. The record API for entries/entry_members has no rules,
 * so nothing can bypass this route.
 */

(function () {
  "use strict";

  const WINDOW_MS = 60 * 1000;
  const MAX_PER_WINDOW = 8;
  const HITS = {};

  function text(value) {
    return String(value === null || value === undefined ? "" : value).replace(/\s+/g, " ").trim();
  }

  function digits(value) {
    return String(value === null || value === undefined ? "" : value).replace(/\D/g, "");
  }

  function toInt(value) {
    const n = parseInt(String(value === null || value === undefined ? "" : value), 10);
    return isNaN(n) ? 0 : n;
  }

  function sameName(a, b) {
    return text(a).toLowerCase() === text(b).toLowerCase();
  }

  function clientIP(e) {
    const forwarded = text(e.request.header.get("X-Forwarded-For"));
    if (forwarded) {
      return forwarded.split(",")[0].trim();
    }
    return e.realIP();
  }

  function tooMany(ip) {
    const now = Date.now();
    const recent = (HITS[ip] || []).filter(function (t) {
      return now - t < WINDOW_MS;
    });
    recent.push(now);
    HITS[ip] = recent;
    if (Object.keys(HITS).length > 2000) {
      for (const key in HITS) {
        delete HITS[key];
      }
    }
    return recent.length > MAX_PER_WINDOW;
  }

  routerAdd("POST", "/api/entries", (e) => {
    const body = e.requestInfo().body || {};

    /* Honeypot: real people never see this field. Pretend success. */
    if (text(body._gotcha) !== "") {
      return e.json(200, { ok: true });
    }

    const ip = clientIP(e);
    if (tooMany(ip)) {
      throw new TooManyrequestsError("Too many entries. Wait a minute and try again.");
    }

    const eventSlug = text(body.event);
    const groupSlug = text(body.team_group || body.batch_group);
    const phone = digits(body.phone);
    const team = text(body.team);
    const captain = text(body.captain);
    const captainRoll = text(body.captain_roll).toUpperCase();
    const captainClass = text(body.captain_class);
    const captainYear = toInt(body.captain_year);

    const rawPeople = Array.isArray(body.members) && body.members.length
      ? body.members
      : (Array.isArray(body.participants) ? body.participants : []);

    const people = [];
    for (let i = 0; i < rawPeople.length; i++) {
      const person = rawPeople[i] || {};
      people.push({
        name: text(person.name),
        roll: text(person.roll).toUpperCase(),
        course: text(person.course),
        year: toInt(person.year),
      });
    }

    if (!eventSlug) {
      throw new BadRequestError("Choose an event.");
    }
    if (!groupSlug) {
      throw new BadRequestError("Choose your group.");
    }
    if (phone.length < 7 || phone.length > 15) {
      throw new BadRequestError("Enter a contact number with 7 to 15 digits.");
    }
    if (!captain || !captainRoll) {
      throw new BadRequestError("The captain's name and roll number are required.");
    }
    if (!people.length) {
      throw new BadRequestError("Add at least one participant.");
    }

    let event;
    try {
      event = e.app.findFirstRecordByData("events", "slug", eventSlug);
    } catch (err) {
      throw new BadRequestError("That event does not exist.");
    }
    if (event.getString("status") !== "open") {
      throw new BadRequestError("Entries for this event are closed.");
    }

    let group;
    try {
      group = e.app.findFirstRecordByData("groups", "slug", groupSlug);
    } catch (err) {
      throw new BadRequestError("Choose one of the official groups.");
    }

    const isTeam = event.getString("kind") === "team";
    if (isTeam && !team) {
      throw new BadRequestError("Give your team a name.");
    }

    const min = event.getInt("min_players") || (isTeam ? 2 : 1);
    const max = event.getInt("max_players");
    if (isTeam) {
      if (people.length < min) {
        throw new BadRequestError("This event needs at least " + min + " players.");
      }
      if (max > 0 && people.length > max) {
        throw new BadRequestError("This event takes at most " + max + " players.");
      }
    }

    const seen = {};
    for (let i = 0; i < people.length; i++) {
      const person = people[i];
      if (!person.name || !person.roll || !person.year) {
        throw new BadRequestError("Fill in name, year and roll number for every participant.");
      }
      if (isTeam && !person.course) {
        throw new BadRequestError("Fill in the course for every player.");
      }
      if (seen[person.roll]) {
        throw new BadRequestError("Roll number " + person.roll + " is listed twice.");
      }
      seen[person.roll] = true;
    }

    if (isTeam) {
      let captainListed = false;
      for (let i = 0; i < people.length; i++) {
        if (sameName(people[i].name, captain)) {
          captainListed = true;
        }
      }
      if (!captainListed) {
        throw new BadRequestError("Add the captain to the team list as well.");
      }
    }

    let entryId = "";

    e.app.runInTransaction((txApp) => {
      const entriesCol = txApp.findCollectionByNameOrId("entries");
      const membersCol = txApp.findCollectionByNameOrId("entry_members");

      const entry = new Record(entriesCol);
      entry.set("event", event.id);
      entry.set("group", group.id);
      entry.set("team", isTeam ? team : "");
      entry.set("captain", captain);
      entry.set("captain_roll", captainRoll);
      entry.set("captain_class", captainClass);
      entry.set("captain_year", captainYear);
      entry.set("phone", phone);
      entry.set("ip_hash", $security.sha256(ip + "|aquilae"));
      txApp.save(entry);

      for (let i = 0; i < people.length; i++) {
        const person = people[i];

        const duplicate = txApp.findRecordsByFilter(
          "entry_members",
          "event = {:event} && roll = {:roll}",
          "",
          1,
          0,
          { event: event.id, roll: person.roll },
        );
        if (duplicate.length > 0) {
          throw new BadRequestError("Roll number " + person.roll + " already has an entry for this event.");
        }

        const member = new Record(membersCol);
        member.set("entry", entry.id);
        member.set("event", event.id);
        member.set("name", person.name);
        member.set("roll", person.roll);
        member.set("course", person.course);
        member.set("year", person.year);
        member.set("is_captain", sameName(person.name, captain));
        txApp.save(member);
      }

      entryId = entry.id;
    });

    return e.json(200, { ok: true, id: entryId });
  });
})();
