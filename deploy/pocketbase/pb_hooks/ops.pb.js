/// <reference path="../pb_data/types.d.ts" />

/* Operator sign-in log and the public visit beacon.
 *
 * login_logs is written here, not by the browser: an operator cannot forge
 * their own history. visits is the only collection a guest may create, and it
 * stores no raw IP.
 */

(function () {
  "use strict";

  function text(value) {
    return String(value === null || value === undefined ? "" : value).replace(/\s+/g, " ").trim();
  }

  function clientIP(e) {
    const forwarded = text(e.request.header.get("X-Forwarded-For"));
    if (forwarded) {
      return forwarded.split(",")[0].trim();
    }
    return e.realIP();
  }

  onRecordAuthRequest((e) => {
    try {
      if (e.record && e.record.collection().name === "operators") {
        const logs = $app.findCollectionByNameOrId("login_logs");
        const log = new Record(logs);
        log.set("operator", e.record.id);
        log.set("email", e.record.email());
        log.set("ip", clientIP(e));
        log.set("user_agent", text(e.request.header.get("User-Agent")).slice(0, 300));
        $app.save(log);
      }
    } catch (err) {
      console.log("login log failed: " + err);
    }

    e.next();
  });

  routerAdd("POST", "/api/visits", (e) => {
    const body = e.requestInfo().body || {};
    const path = text(body.path).slice(0, 200);

    if (path) {
      try {
        const day = new Date().toISOString().slice(0, 10);
        const visits = $app.findCollectionByNameOrId("visits");
        const visit = new Record(visits);
        visit.set("path", path);
        visit.set("ip_hash", $security.sha256(clientIP(e) + "|" + day + "|aquilae"));
        visit.set("user_agent", text(e.request.header.get("User-Agent")).slice(0, 300));
        $app.save(visit);
      } catch (err) {
        console.log("visit beacon failed: " + err);
      }
    }

    e.response.header().set("Cache-Control", "no-store");
    return e.noContent(204);
  });
})();
