(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./themes.js'));
  else root.VanotchCore = factory(root.VanotchThemes);
})(globalThis, function (themes) {
  const modules = Object.freeze({
    calendar: 'Calendar & Clock', music: 'Music', tasks: 'Tasks', notes: 'Notes',
    wellness: 'Wellness', focus: 'Focus Timer', apps: 'Fast App', camera: 'Mirror & Camera', tray: 'File Tray'
  });
  const defaultModules = Object.keys(modules).slice(0, 4);
  const localDay = (time = Date.now()) => {
    const d = new Date(time);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  function defaults(now = Date.now()) {
    return {
      version: 1, tasks: [], notes: [], water: { day: localDay(now), entries: [] },
      settings: { enabledModules: [...defaultModules], displayName: '', profilePhoto: '', character: 'glasses', motion: 'normal', musicEffects: true, lyricsSize:'large', taskSound: true, waterTarget: 2000, waterInterval: 90,
        waterEnabled: false, mealsEnabled: false, meals: ['12:00', '19:00'],
        activeStart: 8, activeEnd: 21, focusMinutes: 25, breakMinutes: 5 },
      reminders: { waterNext: now + 90 * 60000, mealsSeen: {} },
      timer: { mode: 'focus', running: false, endAt: null, remaining: 25 * 60, taskId: '', completed: 0, day: localDay(now) }
    };
  }
  function hydrate(raw, now = Date.now()) {
    const d = defaults(now);
    if (!raw || raw.version !== 1) return d;
    const settings = { ...d.settings, ...raw.settings };
    delete settings.quiet;
    const number = (value, min, max, fallback) => Number.isFinite(+value) ? Math.max(min, Math.min(max, +value)) : fallback;
    settings.displayName = cleanName(settings.displayName);
    settings.profilePhoto = typeof settings.profilePhoto === 'string' && settings.profilePhoto.length <= 150000 && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(settings.profilePhoto) ? settings.profilePhoto : '';
    settings.enabledModules = Object.keys(modules).filter(key =>
      (Array.isArray(settings.enabledModules) ? settings.enabledModules : defaultModules).includes(key));
    if (!settings.enabledModules.length) settings.enabledModules = [...defaultModules];
    settings.waterTarget = number(settings.waterTarget, 250, 6000, 2000);
    settings.waterInterval = number(settings.waterInterval, 1, 360, 90);
    settings.focusMinutes = number(settings.focusMinutes, 1, 180, 25);
    settings.breakMinutes = number(settings.breakMinutes, 1, 60, 5);
    settings.activeStart = number(settings.activeStart, 0, 23, 8);
    settings.activeEnd = number(settings.activeEnd, settings.activeStart + 1, 24, 21);
    if (settings.character === 'spongebob') settings.character = 'grumpy';
    settings.character = Object.hasOwn(themes, settings.character) ? settings.character : d.settings.character;
    settings.motion = ['minimal', 'normal', 'active'].includes(settings.motion) ? settings.motion : 'normal';
    settings.taskSound = typeof settings.taskSound === 'boolean' ? settings.taskSound : true;
    settings.lyricsSize = 'large';
    settings.musicEffects = typeof settings.musicEffects === 'boolean' ? settings.musicEffects : true;
    settings.meals = Array.isArray(settings.meals) ? settings.meals.filter(t => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)).slice(0, 4) : d.settings.meals;
    for (const k of ['waterEnabled', 'mealsEnabled']) settings[k] = !!settings[k];
    const tasks = (Array.isArray(raw.tasks) ? raw.tasks : []).filter(t => t && typeof t.text === 'string' && t.text.trim()).slice(0, 2000).map(t => ({ id: String(t.id), text: t.text.slice(0, 500), done: !!t.done, day: /^\d{4}-\d\d-\d\d$/.test(t.day) ? t.day : localDay(now), reminderAt: validReminder(t.reminderAt), remindedAt: validReminder(t.remindedAt) }));
    const notes = (Array.isArray(raw.notes) ? raw.notes : []).filter(n => n && typeof n.text === 'string').slice(0, 1000).map(n => ({ id: String(n.id), text: n.text.slice(0, 20000), updatedAt: number(n.updatedAt, 0, 1e15, now), pinned: !!n.pinned }));
    const water = raw.water?.day === localDay(now) ? { day: localDay(now), entries: (Array.isArray(raw.water.entries) ? raw.water.entries : []).filter(e => e && Number.isFinite(e.ml) && e.ml > 0 && e.ml <= 2000).slice(-200) } : d.water;
    const timer = { ...d.timer, ...raw.timer };
    timer.mode = timer.mode === 'break' ? 'break' : 'focus';
    timer.remaining = number(timer.remaining, 0, 180 * 60, settings.focusMinutes * 60);
    timer.endAt = Number.isFinite(timer.endAt) ? timer.endAt : null;
    timer.running = !!timer.running && timer.endAt !== null;
    timer.completed = number(timer.completed, 0, 10000, 0);
    if (timer.day !== localDay(now)) { timer.day = localDay(now); timer.completed = 0; }
    timer.taskId = typeof timer.taskId === 'string' ? timer.taskId : '';
    const reminders = { ...d.reminders, ...raw.reminders };
    if (!Number.isFinite(reminders.waterNext)) reminders.waterNext = d.reminders.waterNext;
    if (!reminders.mealsSeen || typeof reminders.mealsSeen !== 'object') reminders.mealsSeen = {};
    return { version: 1, tasks, notes, water, settings, reminders, timer };
  }
  function rollDay(state, now = Date.now()) {
    const day = localDay(now);
    if (state.water.day === day) return false;
    state.water = { day, entries: [] };
    state.reminders.mealsSeen = {};
    state.timer.completed = 0;
    state.timer.day = day;
    return true;
  }
  const totalWater = state => state.water.entries.reduce((sum, e) => sum + e.ml, 0);
  const secondsLeft = (timer, now = Date.now()) => timer.running ? Math.max(0, Math.ceil((timer.endAt - now) / 1000)) : timer.remaining;
  function tick(state, now = Date.now()) {
    let changed = rollDay(state, now);
    const events = [];
    if (state.timer.running && secondsLeft(state.timer, now) <= 0) {
      const wasFocus = state.timer.mode === 'focus';
      if (wasFocus) state.timer.completed++;
      state.timer.running = false;
      state.timer.mode = wasFocus ? 'break' : 'focus';
      state.timer.remaining = (wasFocus ? state.settings.breakMinutes : state.settings.focusMinutes) * 60;
      state.timer.endAt = null;
      events.push({ kind: 'timer', title: wasFocus ? 'Focus complete.' : 'Ready for another round?', detail: wasFocus ? 'Take a breath. Enjoy your break.' : 'Pick one thing. Make a little progress.', action: 'timer' });
      changed = true;
    }
    if (state.settings.enabledModules.includes('wellness')) {
      const { settings, reminders } = state;
      const time = new Date(now);
      const hour = time.getHours();
      if (settings.waterEnabled && hour >= settings.activeStart && hour < settings.activeEnd &&
          now >= reminders.waterNext && totalWater(state) < settings.waterTarget) {
        reminders.waterNext = now + settings.waterInterval * 60000;
        events.push({ kind: 'water', title: 'Time for a glass of water.' });
        changed = true;
      }
      const minute = String(hour).padStart(2, '0') + ':' + String(time.getMinutes()).padStart(2, '0');
      if (settings.mealsEnabled && settings.meals.includes(minute) && reminders.mealsSeen[minute] !== localDay(now)) {
        reminders.mealsSeen[minute] = localDay(now);
        events.push({ kind: 'meal', title: 'Time to eat.' });
        changed = true;
      }
    }
    for (const task of state.tasks) {
      const at = validReminder(task.reminderAt);
      if (!task.done && at && now >= at && task.remindedAt !== at) {
        task.remindedAt = at; changed = true;
        events.push({ kind:'task', key:task.id, taskId:task.id, title:'Time for your task.', detail:task.text, action:'task', overdue:now-at>60000 });
      }
    }
    return { changed, events };
  }
  const validReminder = value => typeof value === 'number' && Number.isFinite(value) && value > 0 && value < 8.64e15 ? value : null;
  function scheduleTask(task, value) {
    const at = value === null ? null : validReminder(value);
    if (value !== null && !at) throw new Error('Choose a valid reminder time.');
    task.reminderAt = at; task.remindedAt = null;
  }
  const cleanName = value => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 24) : '';
  function updateDurations(state, focus, rest) {
    if (!Number.isInteger(focus) || focus < 1 || focus > 180 || !Number.isInteger(rest) || rest < 1 || rest > 60) throw new Error('Focus: 1–180 minutes. Break: 1–60 minutes.');
    const current = state.timer.mode === 'break' ? 'breakMinutes' : 'focusMinutes';
    const previous = state.settings[current];
    state.settings.focusMinutes = focus; state.settings.breakMinutes = rest;
    if (!state.timer.running && state.settings[current] !== previous) { state.timer.remaining = state.settings[current] * 60; state.timer.endAt = null; }
  }
  return { modules, validReminder, scheduleTask, cleanName, updateDurations, defaults, hydrate, localDay, totalWater, secondsLeft, rollDay, tick };
});
