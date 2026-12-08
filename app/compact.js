window.VanotchCompact = (() => {
  const keys = Object.keys(window.VanotchCore.modules);
  const labels = window.VanotchCore.modules;
  function view({ state, module, selectedNote, icon, esc, formatTime, addSchedule, enabled = keys, wellness }) {
    const C = window.VanotchCore;
    const index = enabled.indexOf(module);
    let body;
    if (module === 'tray') body = window.VanotchFileTray.view(icon, esc, true);
    if (module === 'apps' || module === 'camera') body = window.VanotchExtras.view(module, true, icon);
    if (module === 'wellness') body = wellness();
    if (module === 'music') body = window.VanotchMusic.compactView(icon, esc);
    if (['calendar'].includes(module)) body = window.VanotchExtras.view(module,true,icon);
    if (module === 'tasks') {
      const today = state.tasks.filter(task => task.day === C.localDay());
      const next = today.find(task => !task.done), done = today.filter(task => task.done).length;
      body = `<section class="compact-tasks compact-page" aria-label="Compact tasks"><form id="task-form" class="compact-task-form"><input name="task" id="task-input" aria-label="New task" placeholder="Add task" maxlength="500" required autocomplete="off"><button type="button" class="task-add-schedule" data-action="toggle-add-schedule" aria-label="Schedule a task reminder">${icon('focus')}</button><button class="square" aria-label="Add task">${icon('plus')}</button></form>${addSchedule?'<label class="task-schedule">Remind me <input type="datetime-local" name="reminderAt" form="task-form" aria-label="Task reminder time"></label>':''}<div class="compact-task-bottom">${next ? `<div class="compact-task-row"><button class="task-check" data-action="check-task" data-id="${esc(next.id)}" aria-label="Complete: ${esc(next.text)}"></button><span class="compact-task-text" title="${esc(next.text)}">${esc(next.text)}</span></div>` : `<span class="compact-muted">${today.length ? 'All done' : 'No tasks yet'}</span>`}${next?.reminderAt?`<button class="compact-task-clock" data-action="schedule-task" data-id="${esc(next.id)}" title="Edit reminder">${esc(new Date(next.reminderAt).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</button>`:''}<span class="compact-counter">${done}/${today.length}</span><button class="text-button" data-expand-tab="tasks">View all ${icon('arrow')}</button></div></section>`;
    }
    if (module === 'notes') {
      const note = state.notes.find(item => item.id === selectedNote);
      const notes = [...state.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
      body = `<section class="compact-notes compact-page" aria-label="Compact notes"><textarea id="note-text" aria-label="Note text" maxlength="20000" placeholder="">${esc(note?.text || '')}</textarea><div class="compact-notes-footer"><select id="compact-note-choice" aria-label="Choose a note"><option value="">New note</option>${notes.map(item => `<option value="${esc(item.id)}" ${note?.id === item.id ? 'selected' : ''}>${esc((item.pinned ? '★ ' : '') + (item.text.split('\n')[0] || 'Untitled note').slice(0, 60))}</option>`).join('')}</select><span id="note-count" class="compact-muted">${note?.text.length || 0} characters</span><button class="text-button" data-action="new-note">${icon('plus')} New</button><button class="text-button" data-expand-tab="notes">All ${icon('arrow')}</button></div></section>`;
    }
    if (module === 'focus') {
      const timer = state.timer;
      const task = state.tasks.find(item => item.id === timer.taskId);
      body = `<section class="compact-focus compact-page" aria-label="Compact focus timer"><div class="compact-focus-main"><div><button id="compact-timer-time" class="compact-timer-time" data-expand-tab="focus" aria-label="Open focus timer">${formatTime(C.secondsLeft(timer))}</button><span class="compact-focus-summary">${timer.completed} sessions done${task ? ' · ' + esc(task.text) : ''}</span></div><div class="compact-focus-actions"><div class="compact-focus-modes">${[['focus', 'Focus'], ['break', 'Break']].map(([key, label]) => `<button data-action="timer-mode" data-value="${key}" aria-pressed="${timer.mode === key}" ${timer.running ? 'disabled' : ''}>${label}</button>`).join('')}</div><button class="compact-reset icon-button" data-action="reset-timer" aria-label="Reset timer">${icon('reset')}</button><button class="compact-timer-button" data-action="toggle-timer" aria-label="${timer.running ? 'Pause focus timer' : 'Start focus timer'}">${icon(timer.running ? 'pause' : 'play')}<span>${timer.running ? 'Pause' : 'Start'}</span></button></div></div>${durationForm(state)}</section>`;
    }
    const buttons = enabled.map(key => `<button type="button" data-compact-module="${key}" aria-label="Show ${labels[key]}" aria-current="${key === module ? 'page' : 'false'}" title="${labels[key]}">${icon(key === 'wellness' ? 'water' : key)}</button>`).join('');
    return `<div class="compact-navigation"><span class="compact-module-label" aria-live="polite">${labels[module]}</span><div class="compact-module-buttons" role="group" aria-label="Choose a module">${buttons}</div></div><div class="compact-viewport"><div class="compact-slide">${body}</div></div>`;
  }
  function durationForm(state) { return `<form id="duration-form" class="duration-form"><label>Focus <input type="number" name="focusMinutes" min="1" max="180" step="1" required value="${state.settings.focusMinutes}" aria-label="Focus duration (minutes)"> min</label><label>Break <input type="number" name="breakMinutes" min="1" max="60" step="1" required value="${state.settings.breakMinutes}" aria-label="Break duration (minutes)"> min</label><button class="secondary" type="submit">Save</button><span id="duration-feedback" role="status"></span></form>`; }
  return { durationForm, keys: Object.freeze(keys), view };
})();
