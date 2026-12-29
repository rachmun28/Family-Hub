/**
 * Family Hub: Google side.
 * Runs in your own Google account. Reads and writes your calendars, and stores
 * people and tasks in this script's private properties.
 *
 * First time: choose "setup" in the toolbar, press Run, approve, copy the key from the log.
 * To cut off every connected device: run "resetKey".
 */
function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KEY')) p.setProperty('KEY', newKey_());
  CalendarApp.getDefaultCalendar().getName(); // triggers the calendar permission prompt
  Logger.log('Your family key: ' + p.getProperty('KEY'));
}

function resetKey() {
  PropertiesService.getScriptProperties().setProperty('KEY', newKey_());
  setup();
}

function newKey_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40);
}

function doGet() {
  return ContentService.createTextOutput('Family Hub is running. Paste this address into the app.');
}

function doPost(e) {
  var out;
  try {
    var req = JSON.parse(e.postData.contents);
    var key = PropertiesService.getScriptProperties().getProperty('KEY');
    if (!key) throw new Error('Run "setup" in the script first.');
    if (req.key !== key) throw new Error('That family key is not right.');
    var action = Object.prototype.hasOwnProperty.call(ACTIONS, req.action) && ACTIONS[req.action];
    if (!action) throw new Error('Unknown action. The script may need updating.');
    if (req.action === 'state') {
      out = { ok: true, data: action(req.args || {}) };
    } else {
      var lock = LockService.getScriptLock();
      lock.waitLock(15000);
      try { out = { ok: true, data: action(req.args || {}) || null }; }
      finally { lock.releaseLock(); }
    }
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- helpers ---------- */
function str_(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
function id_(v) {
  v = String(v || '');
  if (!/^[A-Za-z0-9-]{1,64}$/.test(v)) throw new Error('Bad id.');
  return v;
}
function date_(v) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
  if (!m) throw new Error('Bad date.');
  return new Date(+m[1], +m[2] - 1, +m[3]);
}
function nums_(list, min, max) {
  return (list || []).map(Number).filter(function (n) { return n % 1 === 0 && n >= min && n <= max; });
}
function mode_(t) { return t.mode || (t.days.length ? 'week' : 'once'); }
function ymd_(d) { return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function save_(prefix, o) { PropertiesService.getScriptProperties().setProperty(prefix + o.id, JSON.stringify(o)); }
function load_(prefix, all) {
  return Object.keys(all).filter(function (k) { return k.indexOf(prefix) === 0; })
    .map(function (k) { return JSON.parse(all[k]); })
    .sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
}
var SETTINGS_ = ['runs', 'quick', 'carts'];
function settings_(all) {
  var out = {};
  SETTINGS_.forEach(function (k) { if (all['s:' + k]) out[k] = JSON.parse(all['s:' + k]); });
  return out;
}
// Adds to (or takes from) someone's stars. Does nothing if they were removed or don't collect them.
function star_(p, id, n) {
  var raw = /^[A-Za-z0-9-]{1,64}$/.test(id) && p.getProperty('p:' + id);
  if (!raw) return false;
  var x = JSON.parse(raw);
  if (!x.stars && n > 0) return false;
  x.got = Math.max(0, (x.got || 0) + n);
  save_('p:', x);
  return true;
}
function readOnly_(id) { return /#holiday@|#contacts@|#weeknum@|@import\.calendar\.google\.com$/.test(id); }
function calendar_(id) {
  var c = CalendarApp.getCalendarById(String(id || ''));
  if (!c) throw new Error('That calendar was not found.');
  return c;
}
function findEvent_(a) {
  var s = new Date(+a.origStart), cal = calendar_(a.calId);
  // Look around the original start so one occurrence of a repeating event is picked, not the series.
  var hit = cal.getEvents(new Date(+s - 86400000), new Date(+s + 86400000)).filter(function (ev) {
    return ev.getId() === a.id && +startOf_(ev) === +s;
  })[0];
  if (!hit) throw new Error('That event has changed or been removed in Google Calendar.');
  return hit;
}
function startOf_(ev) { return ev.isAllDayEvent() ? ev.getAllDayStartDate() : ev.getStartTime(); }
function peopleTag_(list) {
  return list && list.length ? list.map(id_).join(',') : 'all';
}
function times_(a) {
  if (a.allDay) {
    var s = date_(a.startDate), e = date_(a.endDate);
    if (e <= s) throw new Error('The end date is before the start date.');
    return { s: s, e: e };
  }
  var t = { s: new Date(+a.start), e: new Date(+a.end) };
  if (!(t.e > t.s)) throw new Error('The event needs to end after it starts.');
  return t;
}

/* ---------- actions ---------- */
var ACTIONS = {
  state: function (a) {
    var all = PropertiesService.getScriptProperties().getProperties();
    var calSet = JSON.parse(all.CALS || '{}');
    var primary = CalendarApp.getDefaultCalendar().getId();
    var events = [], seen = {}, problems = [];
    var cals = CalendarApp.getAllCalendars().map(function (c) {
      var id = c.getId(), set = calSet[id] || {};
      return { obj: c, id: id, name: c.getName(), show: set.show == null ? id === primary : !!set.show,
        personId: set.personId || null, primary: id === primary, readOnly: readOnly_(id) };
    });
    var ranges = (a.ranges || []).slice(0, 3).map(function (r) {
      var from = date_(r[0]), to = date_(r[1]);
      if (to - from > 70 * 86400000) throw new Error('Date range too long.');
      return [from, to];
    });
    cals.forEach(function (c) {
      if (!c.show) return;
      try {
        ranges.forEach(function (r) {
          c.obj.getEvents(r[0], r[1]).forEach(function (ev) {
            var allDay = ev.isAllDayEvent(), start = startOf_(ev), k = c.id + ev.getId() + (+start);
            if (seen[k]) return;
            seen[k] = 1;
            if (ev.getMyStatus() === CalendarApp.GuestStatus.NO) return;
            var tag = ev.getTag('familyHubPeople');
            events.push({ id: ev.getId(), calId: c.id, title: ev.getTitle() || '(No title)', allDay: allDay,
              start: +start, end: +(allDay ? ev.getAllDayEndDate() : ev.getEndTime()),
              startDate: allDay ? ymd_(start) : null, endDate: allDay ? ymd_(ev.getAllDayEndDate()) : null,
              location: ev.getLocation() || '', recurring: ev.isRecurringEvent(),
              people: tag ? (tag === 'all' ? [] : tag.split(',')) : null });
          });
        });
      } catch (err) { problems.push(c.name); }
    });
    cals.forEach(function (c) { delete c.obj; });
    return { version: 4, settings: settings_(all), people: load_('p:', all), tasks: load_('t:', all), meals: load_('m:', all), groceries: load_('g:', all), calendars: cals, events: events, problems: problems };
  },

  savePerson: function (a) {
    var name = str_(a.name, 40);
    if (!name) throw new Error('A person needs a name.');
    var id = id_(a.id), old = JSON.parse(PropertiesService.getScriptProperties().getProperty('p:' + id) || '{}');
    save_('p:', { id: id, name: name, emoji: str_(a.emoji, 16),
      color: /^#[0-9a-fA-F]{6}$/.test(a.color) ? a.color : '#5B6472', school: !!a.school, order: +a.order || 0,
      leave: /^\d\d:\d\d$/.test(a.leave || '') ? a.leave : '', bring: str_(a.bring, 200),
      birthday: /^\d\d-\d\d$/.test(a.birthday || '') ? a.birthday : '',
      stars: !!a.stars, goal: str_(a.goal, 60), cost: nums_([a.cost], 1, 500)[0] || 10, got: old.got || 0 });
  },

  addStars: function (a) {
    var n = nums_([a.n], -500, 500)[0];
    if (n) star_(PropertiesService.getScriptProperties(), id_(a.id), n);
  },

  // Small shared settings: who drives, the "We're out of" buttons, and which cart day is done.
  saveSetting: function (a) {
    if (SETTINGS_.indexOf(a.key) < 0) throw new Error('Unknown setting.');
    var v = JSON.stringify(a.value == null ? null : a.value);
    if (v.length > 8000) throw new Error('That is too much to save.');
    PropertiesService.getScriptProperties().setProperty('s:' + a.key, v);
  },

  deletePerson: function (a) {
    var p = PropertiesService.getScriptProperties(), all = p.getProperties(), id = id_(a.id);
    load_('t:', all).forEach(function (t) {
      var turns = t.turns || [];
      if (t.personId !== id && turns.indexOf(id) < 0) return;
      if (t.personId === id) t.personId = null;
      t.turns = turns.filter(function (x) { return x !== id; });
      save_('t:', t);
    });
    var cals = JSON.parse(all.CALS || '{}');
    Object.keys(cals).forEach(function (k) { if (cals[k].personId === id) cals[k].personId = null; });
    p.setProperty('CALS', JSON.stringify(cals));
    p.deleteProperty('p:' + id);
  },

  saveTask: function (a) {
    var p = PropertiesService.getScriptProperties(), id = id_(a.id), title = str_(a.title, 200);
    if (!title) throw new Error('A task needs a name.');
    var old = JSON.parse(p.getProperty('t:' + id) || '{}');
    save_('t:', { id: id, title: title, icon: str_(a.icon, 16), personId: a.personId ? id_(a.personId) : null,
      date: a.date ? ymd_(date_(a.date)) : null,
      mode: ['once', 'week', 'school', 'after'].indexOf(a.mode) >= 0 ? a.mode : 'once',
      days: nums_(a.days, 0, 6), cycle: nums_(a.cycle, 1, 5),
      weeks: nums_([a.weeks], 1, 4)[0] || 1, every: nums_([a.every], 1, 365)[0] || 14,
      turns: (a.turns || []).slice(0, 20).map(id_), turn: old.turn || 0, eve: !!a.eve, swap: a.swap === 'time' ? 'time' : 'week',
      base: ymd_(a.base ? date_(a.base) : new Date()),
      done: old.done || {}, order: +a.order || 0 });
  },

  toggleTask: function (a) {
    var p = PropertiesService.getScriptProperties(), raw = p.getProperty('t:' + id_(a.id));
    if (!raw) throw new Error('That task was removed on another device.');
    var t = JSON.parse(raw), day = ymd_(date_(a.date));
    var mode = mode_(t), was = !!t.done[day];
    // A finished chore remembers who earned the star, so unticking takes it back from the same person.
    if (was && !a.done && t.done[day] !== 1) star_(p, t.done[day], -1);
    var mark = was ? t.done[day] : (a.done && a.who && star_(p, String(a.who), 1) ? String(a.who) : 1);
    if (mode === 'once') t.done = {};
    if (a.done) t.done[day] = mark; else delete t.done[day];
    // Whose turn it is moves on when an "after it's done" chore is ticked, and back if it is unticked.
    if (mode === 'after' && was !== !!a.done) t.turn = (t.turn || 0) + (a.done ? 1 : -1);
    var cutoff = ymd_(new Date(Date.now() - 30 * 86400000)), latest = Object.keys(t.done).sort().pop();
    Object.keys(t.done).forEach(function (d) { if (mode !== 'once' && d < cutoff && d !== latest) delete t.done[d]; });
    save_('t:', t);
    // Tidy up one-off tasks finished over 30 days ago.
    load_('t:', p.getProperties()).forEach(function (x) {
      var d = Object.keys(x.done)[0];
      if (mode_(x) === 'once' && d && d < cutoff) p.deleteProperty('t:' + x.id);
    });
  },

  deleteTask: function (a) { PropertiesService.getScriptProperties().deleteProperty('t:' + id_(a.id)); },

  // One dinner a night, stored under its date.
  saveMeal: function (a) {
    var p = PropertiesService.getScriptProperties(), day = ymd_(date_(a.date)), title = str_(a.title, 200);
    if (!title) throw new Error('What is for dinner?');
    save_('m:', { id: day, title: title, recipe: /^[a-z0-9-]{1,120}$/.test(a.recipe || '') ? a.recipe : null });
    var cutoff = ymd_(new Date(Date.now() - 60 * 86400000));
    Object.keys(p.getProperties()).forEach(function (k) { if (k.indexOf('m:') === 0 && k.slice(2) < cutoff) p.deleteProperty(k); });
  },

  deleteMeal: function (a) { PropertiesService.getScriptProperties().deleteProperty('m:' + ymd_(date_(a.date))); },

  addGroceries: function (a) {
    var out = {};
    (a.items || []).slice(0, 80).forEach(function (x) {
      var name = str_(x.name, 200), id = id_(x.id);
      if (name) out['g:' + id] = JSON.stringify({ id: id, name: name, from: str_(x.from, 120), done: false, order: +x.order || 0 });
    });
    PropertiesService.getScriptProperties().setProperties(out);
  },

  tickGroceries: function (a) {
    var p = PropertiesService.getScriptProperties(), all = p.getProperties(), out = {};
    (a.items || []).slice(0, 200).forEach(function (x) {
      var k = 'g:' + id_(x.id);
      if (!all[k]) return; // cleared on another device
      var o = JSON.parse(all[k]);
      o.done = !!x.done;
      out[k] = JSON.stringify(o);
    });
    p.setProperties(out);
  },

  clearGroceries: function (a) {
    var p = PropertiesService.getScriptProperties();
    (a.ids || []).slice(0, 200).forEach(function (id) { p.deleteProperty('g:' + id_(id)); });
  },

  saveCalendars: function (a) {
    var out = {};
    (a.calendars || []).slice(0, 60).forEach(function (c) {
      out[String(c.id)] = { show: !!c.show, personId: c.personId ? id_(c.personId) : null };
    });
    PropertiesService.getScriptProperties().setProperty('CALS', JSON.stringify(out));
  },

  addEvent: function (a) {
    var cal = calendar_(a.calId), t = times_(a), title = str_(a.title, 300), opt = { location: str_(a.location, 300) }, ev;
    if (!title) throw new Error('An event needs a name.');
    var rule = { daily: 'addDailyRule', weekly: 'addWeeklyRule', yearly: 'addYearlyRule' }[a.repeat];
    if (rule) {
      var rec = CalendarApp.newRecurrence(), r = rec[rule]();
      if (a.until) r.until(new Date(+date_(a.until) + 86399000));
      ev = a.allDay ? cal.createAllDayEventSeries(title, t.s, rec, opt) : cal.createEventSeries(title, t.s, t.e, rec, opt);
    } else {
      ev = a.allDay ? cal.createAllDayEvent(title, t.s, t.e, opt) : cal.createEvent(title, t.s, t.e, opt);
    }
    // With nobody chosen, a name in the title decides who it belongs to.
    if (a.people && a.people.length) ev.setTag('familyHubPeople', peopleTag_(a.people));
  },

  updateEvent: function (a) {
    var ev = findEvent_(a), t = times_(a), title = str_(a.title, 300);
    if (!title) throw new Error('An event needs a name.');
    if (ev.getTitle() !== title) ev.setTitle(title);
    if (ev.getLocation() !== str_(a.location, 300)) ev.setLocation(str_(a.location, 300));
    if (a.allDay) ev.setAllDayDates(t.s, t.e); else ev.setTime(t.s, t.e);
    ev.setTag('familyHubPeople', peopleTag_(a.people));
  },

  deleteEvent: function (a) {
    if (a.series) calendar_(a.calId).getEventSeriesById(a.id).deleteEventSeries();
    else findEvent_(a).deleteEvent();
  }
};
