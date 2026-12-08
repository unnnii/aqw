/* Aquilae 2026 — the entry forms.
 *
 * The individual page lists individual events and posts one row per participant to
 * batch_entries. The group page lists team events and posts the captain plus
 * the squad to team_entries. Both pages run this file; the form's
 * data-entry-mode tells it which half of the board to show. Both use the
 * public insert-only key, so the browser can write an entry but cannot read
 * anything back.
 */
(function () {
  'use strict';

  var cfg = window.AQUIL_SUPABASE;
  var events = window.AQUIL_ACTIVE_EVENTS || [];
  var bySlug = window.AQUIL_EVENT_BY_SLUG || {};
  var groups = window.AQUIL_GROUPS || [];
  var courses = window.AQUIL_COURSES || [];
  var years = window.AQUIL_YEARS || [];
  if (!cfg) { return; }

  var LABELS = {};
  (window.AQUIL_EVENTS || []).forEach(function (event) { LABELS[event.slug] = event.label; });
  groups.forEach(function (group) { LABELS[group.value] = group.label; });

  var preset = null;
  try {
    preset = new URLSearchParams(window.location.search).get('event');
  } catch (e) {
    preset = null;
  }
  if (preset && (!bySlug[preset] || bySlug[preset].closed || bySlug[preset].disabled)) {
    preset = null;
  }

  function api(pathText) { return cfg.url + '/rest/v1/' + pathText; }

  function headers() {
    return {
      apikey: cfg.key,
      Authorization: 'Bearer ' + cfg.key,
      'Content-Type': 'application/json'
    };
  }

  function text(form, name) {
    var box = form.elements[name];
    if (!box) { return ''; }
    return String(box.value || '').trim();
  }

  function number(form, name) {
    var raw = text(form, name);
    return raw === '' ? null : Number(raw);
  }

  function digits(value) { return String(value || '').replace(/\D/g, ''); }

  function cleanName(value) {
    return String(value || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function errorMessage(response, body) {
    var code = body && body.code;
    if (response.status === 401 || response.status === 403) {
      return 'The site is not allowed to save entries right now. Tell an organiser.';
    }
    if (code === 'PGRST205' || response.status === 404) {
      return 'Registration is not set up yet. Tell an organiser the database tables are missing.';
    }
    if (code === '23505') {
      return 'This roll number already has an entry. Ask an organiser to delete the old one before entering again.';
    }
    if (code === 'P0004') {
      return 'Too many entries in a short time. Wait a minute and try again.';
    }
    if (code === '23514' || response.status === 400) {
      return 'Some details were rejected. Check the phone number, roll number, group and event.';
    }
    if (response.status === 429) {
      return 'Too many entries in a short time. Wait a minute and try again.';
    }
    if (response.status >= 500) {
      return 'The server had a problem. Try again in a minute.';
    }
    return 'Your entry could not be saved. Try again, or tell an organiser.';
  }

  function showError(form, message) {
    var box = form.parentNode.querySelector('[data-form-status]');
    if (!box) { return; }
    box.textContent = message;
    box.hidden = false;
    try { box.scrollIntoView({ block: 'center' }); } catch (e) {}
  }

  function clearError(form) {
    var box = form.parentNode.querySelector('[data-form-status]');
    if (box) { box.hidden = true; box.textContent = ''; }
  }

  function showSuccess(form, summary) {
    var panel = form.parentNode.querySelector('[data-form-success]');
    var detail = panel && panel.querySelector('[data-form-success-detail]');
    if (detail) { detail.textContent = summary; }
    form.hidden = true;
    if (panel) {
      panel.hidden = false;
      try { panel.scrollIntoView({ block: 'center' }); } catch (e) {}
    }
  }

  function busy(form, on) {
    var submit = form.querySelector('button[type="submit"]');
    if (!submit) { return; }
    if (on) {
      submit.dataset.label = submit.textContent;
      submit.textContent = 'Sending…';
      submit.disabled = true;
    } else {
      submit.textContent = submit.dataset.label || 'Submit entry';
      submit.disabled = false;
    }
  }

  function send(table, form, payload, summary) {
    busy(form, true);
    clearError(form);

    fetch(api(table), {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(payload)
    }).then(function (response) {
      if (response.ok) {
        showSuccess(form, summary);
        return null;
      }
      return response.json().catch(function () { return {}; })
        .then(function (body) { throw new Error(errorMessage(response, body)); });
    }).catch(function (err) {
      showError(form, err && err.message
        ? err.message
        : 'Could not reach the server. Check your connection and try again.');
    }).then(function () {
      busy(form, false);
    });
  }

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    return node;
  }

  function field(labelText, control) {
    var wrap = el('label', 'field');
    var label = el('span', 'member-label');
    label.textContent = labelText;
    wrap.appendChild(label);
    wrap.appendChild(control);
    return wrap;
  }

  function textInput(name, placeholder) {
    var input = el('input');
    input.type = 'text';
    input.name = name;
    input.placeholder = placeholder;
    input.autocomplete = 'off';
    return input;
  }

  function selectBox(name, options, placeholder) {
    var select = el('select');
    select.name = name;

    var first = el('option');
    first.value = '';
    first.textContent = placeholder;
    select.appendChild(first);

    options.forEach(function (option) {
      var node = el('option');
      node.value = option.value;
      node.textContent = option.label;
      select.appendChild(node);
    });

    return select;
  }

  function rowShell(title) {
    var row = el('div', 'member');
    row.setAttribute('data-row', '');

    var head = el('div', 'member-head');

    var label = el('span', 'member-title');
    label.setAttribute('data-row-title', '');
    label.textContent = title;

    var remove = el('button', 'member-remove');
    remove.type = 'button';
    remove.setAttribute('data-row-remove', '');
    remove.setAttribute('aria-label', 'Remove this row');
    remove.textContent = '\u2212';

    head.appendChild(label);
    head.appendChild(remove);

    var grid = el('div', 'member-grid');

    row.appendChild(head);
    row.appendChild(grid);

    return { row: row, grid: grid };
  }

  function personRow() {
    var parts = rowShell('');
    parts.grid.appendChild(field('Name', textInput('participant_name', 'Full name')));

    /* Group entries send a course slug to team_entries; individual entries do not
     * collect a course at all, so the field hides itself for individual events. */
    var course = field('Course', selectBox('participant_course', courses, 'Course'));
    course.setAttribute('data-course', '');
    parts.grid.appendChild(course);

    parts.grid.appendChild(field('Year', selectBox('participant_year', years, 'Year')));
    parts.grid.appendChild(field('Roll number', textInput('participant_roll', 'e.g. 21BCA045')));
    return parts.row;
  }

  var forms = document.querySelectorAll('[data-register-form]');

  Array.prototype.forEach.call(forms, function (form) {
    var eventSelect = form.elements['event'];
    var list = form.querySelector('[data-participants]');
    var addButton = form.querySelector('[data-participant-add]');
    var countLine = form.querySelector('[data-participants-count]');
    var titleLine = form.querySelector('[data-roster-title]');
    var hintLine = form.querySelector('[data-roster-hint]');
    var rosterField = form.querySelector('[data-roster-field]');
    var captainTitle = form.querySelector('[data-captain-title]');
    var eventHint = form.querySelector('[data-event-hint]');
    var teamField = form.querySelector('[data-team-field]');
    var teamInput = form.elements['team'];
    var mode = form.getAttribute('data-entry-mode') || 'any';
    var otherPage = form.getAttribute('data-other-page') || '';
    if (!eventSelect || !list) { return; }

    /* Each page lists only the events it can take. A shared ?event= link that
     * belongs on the other form is forwarded instead of silently dropping the
     * event. */
    var pool = events.filter(function (event) {
      if (mode === 'team') { return event.kind === 'team'; }
      if (mode === 'individual' || mode === 'solo') { return event.kind === 'individual'; }
      return true;
    });
    function inPool(slug) {
      return pool.some(function (event) { return event.slug === slug; });
    }

    if (preset && otherPage && !inPool(preset)) {
      window.location.replace(otherPage + window.location.search);
      return;
    }

    /* Fill the event menu from config so the board and the form cannot drift. */
    while (eventSelect.options.length > 1) { eventSelect.remove(1); }
    pool.forEach(function (event) {
      var option = document.createElement('option');
      option.value = event.slug;
      option.textContent = event.label;
      eventSelect.appendChild(option);
    });

    if (preset && inPool(preset)) { eventSelect.value = preset; }

    function chosen() { return bySlug[text(form, 'event')] || null; }
    function rows() { return Array.prototype.slice.call(list.querySelectorAll('[data-row]')); }

    function isGroup() {
      if (mode === 'team') { return true; }
      if (mode === 'individual' || mode === 'solo') { return false; }
      var event = chosen();
      return !!event && event.kind === 'team';
    }

    function minimum() {
      var event = chosen();
      if (!event) { return 1; }
      return event.kind === 'team' ? (event.minPlayers || 2) : 1;
    }

    function maximum() {
      var event = chosen();
      if (!event || event.kind !== 'team') { return Infinity; }
      return event.maxPlayers || Infinity;
    }

    function sizeLabel(min, max) {
      if (max && max !== min) { return min + '\u2013' + max + ' players'; }
      var exact = max || min;
      return exact + (exact === 1 ? ' player' : ' players');
    }

    function update() {
      var group = isGroup();
      var min = minimum();
      var max = maximum();
      var all = rows();

      all.forEach(function (row, index) {
        var title = row.querySelector('[data-row-title]');
        if (title) { title.textContent = (group ? 'Player ' : 'Participant ') + (index + 1); }
        var course = row.querySelector('[data-course]');
        if (course) { course.hidden = !group; }
      });

      if (teamField) { teamField.hidden = !group; }
      if (teamInput) { teamInput.required = group; }
      if (rosterField) { rosterField.hidden = !group; }
      if (captainTitle) { captainTitle.textContent = group ? 'Captain / contact' : 'Your details'; }

      if (titleLine) { titleLine.textContent = group ? 'Team' : 'Participants'; }
      if (hintLine) {
        var hintEvent = chosen();
        hintLine.textContent = group
          ? (hintEvent
              ? 'List every player in the team, including the captain. This event takes ' + sizeLabel(min, max) + '.'
              : 'List every player in the team, including the captain.')
          : '';
      }
      if (eventHint) {
        var event = chosen();
        eventHint.textContent = event
          ? (group ? 'Group event — ' + sizeLabel(min, max) + '.' : 'Individual event — your details are the entry.')
          : 'Pick an event to get started.';
      }

      if (countLine) {
        var total = all.length;
        var noun = group ? (total === 1 ? ' player' : ' players') : (total === 1 ? ' participant' : ' participants');
        var tail = '';
        if (group && total < min) {
          tail = ' — add ' + (min - total) + ' more';
        } else if (group && max < Infinity && total > max) {
          tail = ' — remove ' + (total - max);
        } else if (total === 0) {
          tail = ' — add at least one';
        }
        countLine.textContent = total + noun + tail;
        countLine.setAttribute('data-ok', total > 0 && (!group || (total >= min && total <= max)) ? 'true' : 'false');
      }

      if (addButton) {
        addButton.disabled = group && max < Infinity && all.length >= max;
        addButton.textContent = group ? '+ Add player' : '+ Add participant';
      }
    }

    function addRow(focus) {
      var row = personRow();
      list.appendChild(row);
      update();
      if (focus) {
        var input = row.querySelector('input');
        if (input) { input.focus(); }
      }
      return row;
    }

    function fillSquad() {
      if (!isGroup()) { return; }
      var min = minimum();
      while (rows().length < min) { addRow(false); }
      update();
    }

    /* A shared group link opens with the minimum squad already listed. */
    if (isGroup() && preset) { fillSquad(); }
    if (isGroup() && !rows().length) { addRow(false); }
    update();

    eventSelect.addEventListener('change', function () {
      fillSquad();
      update();
    });

    if (addButton) {
      addButton.addEventListener('click', function () { addRow(true); });
    }

    list.addEventListener('click', function (e) {
      var button = e.target.closest ? e.target.closest('[data-row-remove]') : null;
      if (!button) { return; }
      var row = button.closest('[data-row]');
      if (row && row.parentNode) {
        row.parentNode.removeChild(row);
        update();
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      clearError(form);

      var trap = form.elements['_gotcha'];
      if (trap && String(trap.value || '').trim() !== '') {
        showSuccess(form, 'Your entry is in.');
        return;
      }

      var event = chosen();
      if (!event) {
        showError(form, 'Choose an event.');
        eventSelect.focus();
        return;
      }
      if (event.closed) {
        showError(form, 'Entries for ' + event.label + ' have closed.');
        return;
      }
      if (event.disabled || event.spot) {
        showError(form, event.label + ' takes spot registration only. Enter at the venue.');
        return;
      }

      var phone = digits(text(form, 'phone'));
      if (phone.length < 7 || phone.length > 15) {
        showError(form, 'Enter a contact number with 7 to 15 digits.');
        form.elements['phone'].focus();
        return;
      }

      var group = event.kind === 'team';
      var min = minimum();
      var max = maximum();
      var people;

      if (group) {
        people = rows().map(function (row) {
          var value = function (name) {
            var input = row.querySelector('[name="' + name + '"]');
            return input ? String(input.value || '').trim() : '';
          };
          return {
            name: value('participant_name'),
            course: value('participant_course'),
            year: value('participant_year'),
            roll: value('participant_roll')
          };
        });

        var complete = people.every(function (person) {
          return person.name && person.year && person.roll && person.course;
        });
        if (!complete) {
          showError(form, 'Fill in name, course, year and roll number for every player.');
          return;
        }

        var captainListed = people.some(function (person) {
          return cleanName(person.name) === cleanName(text(form, 'captain'));
        });
        if (!captainListed) {
          showError(form, 'Add the captain to the team list as well.');
          return;
        }
      } else {
        /* Individual entry: the captain block is the participant, so nobody types
         * their name twice. */
        people = [{
          name: text(form, 'captain'),
          course: '',
          year: text(form, 'captain_year'),
          roll: text(form, 'captain_roll')
        }];
        if (!people[0].name || !people[0].year || !people[0].roll) {
          showError(form, 'Fill in your name, year and roll number.');
          return;
        }
      }

      var groupValue = text(form, 'entry_group');
      if (!groupValue) {
        showError(form, 'Choose your group.');
        form.elements['entry_group'].focus();
        return;
      }

      if (group) {
        var teamName = text(form, 'team');
        if (!teamName) {
          showError(form, 'Give your team a name.');
          if (teamInput) { teamInput.focus(); }
          return;
        }
        if (people.length < min) {
          showError(form, 'This event needs at least ' + min + ' players. Add ' + (min - people.length) + ' more.');
          if (addButton) { addButton.focus(); }
          return;
        }
        if (people.length > max) {
          var extra = people.length - max;
          showError(form, 'This event takes at most ' + max + ' players. Remove ' + extra + (extra === 1 ? ' row.' : ' rows.'));
          return;
        }

        var members = people.map(function (person) {
          return {
            name: person.name,
            course: person.course,
            year: Number(person.year),
            roll: person.roll
          };
        });

        send('team_entries', form, {
          event: event.slug,
          team: teamName,
          captain: text(form, 'captain'),
          captain_roll: text(form, 'captain_roll'),
          captain_class: text(form, 'captain_class'),
          captain_year: number(form, 'captain_year'),
          team_group: groupValue,
          phone: text(form, 'phone'),
          members: members
        }, event.label + ' · ' + teamName);
        return;
      }

      var participants = people.map(function (person) {
        return {
          name: person.name,
          year: person.year,
          roll: person.roll,
          event: event.slug
        };
      });

      send('batch_entries', form, {
        event: event.slug,
        captain: text(form, 'captain'),
        captain_roll: text(form, 'captain_roll'),
        captain_class: text(form, 'captain_class'),
        captain_year: number(form, 'captain_year'),
        batch_group: groupValue,
        phone: text(form, 'phone'),
        participants: participants
      }, event.label + ' · ' + people.length + (people.length === 1 ? ' participant' : ' participants'));
    });
  });
})();
