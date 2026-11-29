/* Aquilae registration. One entry per submit, nothing leaves the browser —
   the summary says so instead of pretending the entry was delivered. */
(function () {
  var form = document.querySelector("#entry-form");
  var select = document.querySelector("#entry-event");
  var result = document.querySelector("#entry-result");
  if (!form || !select || !result) return;

  var events = (window.AQUILAE_EVENTS || []).filter(function (event) {
    return event.status !== "closed" && event.route !== "Spot entry";
  });

  select.innerHTML = '<option value="">Choose an event</option>' + events.map(function (event) {
    return '<option value="' + event.slug + '">' + event.name + " (" + event.format + ")</option>";
  }).join("");

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var chosen = events.filter(function (item) { return item.slug === select.value; })[0];
    if (!chosen) {
      select.focus();
      return;
    }
    var player = form.elements.player.value.trim();
    var batch = form.elements.batch.value.trim();
    var partner = form.elements.partner.value.trim();
    var line = [player, chosen.name + " (" + chosen.format.toLowerCase() + ")", batch];
    if (partner) line.push(partner);
    result.textContent = "Checked: " + line.join(", ") + ". Nothing was sent.";
    result.hidden = false;
  });
})();
