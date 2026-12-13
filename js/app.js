/* FocusDesk – interactive features (jQuery) */
$(function () {
  var page = $('body').data('page');

  /* ---------- Language switcher (all pages) ---------- */
  var dict = {
    en: { home: 'Home', tasks: 'Tasks', schedule: 'Schedule', about: 'About Us', dashboard: 'Dashboard', calendar: 'Calendar', notes: 'Notes', meetings: 'Meetings', terms: 'Terms of Use', privacy: 'Privacy Policy' },
    fil: { home: 'Tahanan', tasks: 'Mga Gawain', schedule: 'Iskedyul', about: 'Tungkol sa Amin', dashboard: 'Dashboard', calendar: 'Kalendaryo', notes: 'Mga Tala', meetings: 'Mga Pulong', terms: 'Mga Tuntunin', privacy: 'Patakaran sa Privacy' }
  };
  function setLang(l) {
    $('[data-i18n]').each(function () { $(this).text(dict[l][$(this).data('i18n')]); });
    $('[data-lang]').removeClass('active').filter('[data-lang="' + l + '"]').addClass('active');
    $('#langBtn').text(l === 'fil' ? 'Filipino' : 'English');
    $('html').attr('lang', l === 'fil' ? 'fil' : 'en');
    try { localStorage.setItem('fd_lang', l); } catch (e) {}
  }
  $('[data-lang]').on('click', function () { setLang($(this).data('lang')); });
  try { var saved = localStorage.getItem('fd_lang'); if (saved && dict[saved]) setLang(saved); } catch (e) {}

  /* ---------- About page ---------- */
  if (page === 'about') {
    // Modal: team member profile
    $('#memberModal').on('show.bs.modal', function (e) {
      var b = $(e.relatedTarget);
      $('#memberImg').attr({ src: b.data('img'), alt: 'Photo of ' + b.data('name') });
      $('#memberName').text(b.data('name'));
      $('#memberRole').text(b.data('role'));
      $('#memberBio').text(b.data('bio'));
    });
    // Contact form validation + success modal
    $('#contactForm').on('submit', function (e) {
      e.preventDefault();
      var form = this;
      $(form).addClass('was-validated');
      if (!form.checkValidity()) return;
      $('#sentName').text($.trim($('#name').val()));
      new bootstrap.Modal($('#sentModal')[0]).show();
      form.reset();
      $(form).removeClass('was-validated');
    });
  }

  /* ---------- Schedule page: editable planner ---------- */
  if (page === 'schedule') {
    var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    var SAMPLE = {
      weekend: false,
      rows: [
        { time: '8:00 – 10:00', cells: ['Classes', 'Classes', 'Classes', 'Classes', 'Classes', '', ''] },
        { time: '10:00 – 12:00', cells: ['Study', 'Project', 'Study', 'Project', 'Review', '', ''] },
        { time: '1:00 – 3:00', cells: ['Project', 'Study', 'Project', 'Study', 'Plan next week', '', ''] },
        { time: '3:00 – 5:00', cells: ['Exercise', 'Rest', 'Exercise', 'Rest', 'Free time', '', ''] }
      ]
    };
    var data, draft, editing = false, dayFilter = 'all';
    var todayIdx = (new Date().getDay() + 6) % 7; // Mon=0 ... Sun=6

    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    try { data = JSON.parse(localStorage.getItem('fd_schedule')); } catch (e) { data = null; }
    if (!data || !data.rows) data = clone(SAMPLE);

    function esc(t) { return $('<div>').text(t).html(); }
    function visible(i) { return (i < 5 || (editing ? draft.weekend : data.weekend)) && (editing || dayFilter === 'all' || dayFilter === i); }

    function buildFilter() {
      var $f = $('#dayFilter').empty();
      $f.append('<button type="button" class="btn btn-outline-dark btn-sm' + (dayFilter === 'all' ? ' active' : '') + '" data-day="all">All</button>');
      $.each(DAYS, function (i, d) {
        if (i >= 5 && !data.weekend) return;
        $f.append('<button type="button" class="btn btn-outline-dark btn-sm' + (dayFilter === i ? ' active' : '') + '" data-day="' + i + '">' + d + '</button>');
      });
      $f.toggleClass('d-none', editing);
    }

    function render() {
      var src = editing ? draft : data, h = '<tr><th scope="col">Time</th>', i;
      for (i = 0; i < 7; i++) if (visible(i)) h += '<th scope="col"' + (i === todayIdx && !editing ? ' class="today-col"' : '') + '>' + DAYS[i] + '</th>';
      if (editing) h += '<th scope="col"><span class="visually-hidden">Remove</span></th>';
      $('#planner thead').html(h + '</tr>');

      var b = '';
      $.each(src.rows, function (r, row) {
        b += '<tr data-row="' + r + '">';
        b += editing
          ? '<th scope="row"><input type="text" class="form-control form-control-sm cell-in time-in" data-r="' + r + '" value="' + esc(row.time) + '" aria-label="Time slot ' + (r + 1) + '"></th>'
          : '<th scope="row">' + esc(row.time) + '</th>';
        for (i = 0; i < 7; i++) {
          if (!visible(i)) continue;
          if (editing) b += '<td><input type="text" class="form-control form-control-sm cell-in" data-r="' + r + '" data-c="' + i + '" value="' + esc(row.cells[i] || '') + '" aria-label="' + DAYS[i] + ' ' + esc(row.time) + '"></td>';
          else b += '<td class="' + (i === todayIdx ? 'today-col ' : '') + (row.cells[i] ? '' : 'empty-cell') + '">' + (row.cells[i] ? esc(row.cells[i]) : '&ndash;') + '</td>';
        }
        if (editing) b += '<td class="del-cell"><button type="button" class="btn btn-outline-danger btn-sm del-row" data-r="' + r + '" aria-label="Remove row ' + (r + 1) + '">&times;</button></td>';
        b += '</tr>';
      });
      if (!src.rows.length) b = '<tr><td colspan="9" class="text-muted">No time slots yet. Click "Add time slot" in edit mode.</td></tr>';
      $('#planner tbody').html(b);
      buildFilter();
    }

    function flash(msg) {
      $('#schedMsg').text(msg).removeClass('d-none');
      clearTimeout(flash.t);
      flash.t = setTimeout(function () { $('#schedMsg').addClass('d-none'); }, 3000);
    }
    function setEditing(on) {
      editing = on;
      $('#editBar').toggleClass('d-none', !on).toggleClass('d-flex', on);
      $('#viewBar').toggleClass('d-none', on);
      $('#plannerCaption').text(on ? 'Type in any box. Press "Save schedule" when you are done.' : 'Click "Edit my schedule" to type your own classes, work and activities. It is saved in your browser.');
      render();
    }

    $('#dayFilter').on('click', 'button', function () {
      var d = $(this).data('day');
      dayFilter = d === 'all' ? 'all' : Number(d);
      render();
    });
    $('#editBtn').on('click', function () {
      draft = clone(data); dayFilter = 'all';
      $('#weekendSwitch').prop('checked', !!draft.weekend);
      setEditing(true);
    });
    $('#planner').on('input', '.cell-in', function () {
      var r = $(this).data('r'), c = $(this).data('c');
      if (c === undefined) draft.rows[r].time = this.value; else draft.rows[r].cells[c] = this.value;
    });
    $('#planner').on('click', '.del-row', function () {
      draft.rows.splice($(this).data('r'), 1); render();
    });
    $('#addRowBtn').on('click', function () {
      draft.rows.push({ time: '', cells: ['', '', '', '', '', '', ''] }); render();
      $('#planner tbody tr:last .time-in').trigger('focus');
    });
    $('#weekendSwitch').on('change', function () { draft.weekend = this.checked; render(); });
    $('#cancelBtn').on('click', function () { setEditing(false); });
    $('#saveBtn').on('click', function () {
      data = clone(draft);
      $.each(data.rows, function (i, r) { r.time = $.trim(r.time) || 'Time slot'; });
      try { localStorage.setItem('fd_schedule', JSON.stringify(data)); } catch (e) {}
      if (dayFilter !== 'all' && dayFilter >= 5 && !data.weekend) dayFilter = 'all';
      setEditing(false);
      flash('Schedule saved.');
    });
    $('#resetBtn').on('click', function () { new bootstrap.Modal($('#resetModal')[0]).show(); });
    $('#confirmReset').on('click', function () {
      data = clone(SAMPLE); dayFilter = 'all';
      try { localStorage.removeItem('fd_schedule'); } catch (e) {}
      bootstrap.Modal.getInstance($('#resetModal')[0]).hide();
      render(); flash('Schedule reset to the sample week.');
    });
    $('#printBtn').on('click', function () { window.print(); });
    render();
  }

  /* ---------- Tasks page ---------- */
  if (page === 'tasks') {
    var tasks = FD.get('fd_tasks', []), filter = 'all', cat = 'all', pendingDelete = null, dragId = null, today = FD.iso();
    function save() { FD.set('fd_tasks', tasks); }
    var esc = FD.esc;
    function render() {
      var q = $.trim($('#search').val()).toLowerCase(), $list = $('#taskList').empty(), shown = 0;
      $.each(tasks, function (i, t) {
        if (filter === 'open' && t.done) return;
        if (filter === 'done' && !t.done) return;
        if (cat !== 'all' && (t.cat || 'other') !== cat) return;
        if (q && t.title.toLowerCase().indexOf(q) === -1) return;
        shown++;
        var late = !t.done && t.due && t.due < today, soon = !t.done && t.due === today;
        var due = t.due ? '<small class="' + (late ? 'text-danger fw-bold' : 'text-muted') + '">' + (late ? 'Overdue &ndash; ' : soon ? 'Due today &ndash; ' : 'Due ') + esc(t.due) + '</small> ' : '';
        $list.append(
          '<li class="task-item' + (t.done ? ' done' : '') + (late ? ' overdue' : '') + '" draggable="true" data-id="' + t.id + '">' +
          '<span class="drag-handle" aria-hidden="true" title="Drag to reorder">&#8942;&#8942;</span>' +
          '<input type="checkbox" class="form-check-input mt-0 toggle" aria-label="Mark done"' + (t.done ? ' checked' : '') + '>' +
          '<div class="title"><span>' + esc(t.title) + '</span><br>' + due + '<span class="badge bg-secondary-subtle text-secondary-emphasis">' + FD.cats[t.cat || 'other'] + '</span></div>' +
          '<span class="badge badge-' + t.priority + '">' + t.priority + '</span>' +
          '<button type="button" class="btn btn-sm btn-outline-secondary top" aria-label="Move to top" title="Move to top">&uarr;</button>' +
          '<button type="button" class="btn-close del" aria-label="Delete task"></button></li>');
      });
      $('#emptyMsg').toggleClass('d-none', shown > 0);
      var done = tasks.filter(function (t) { return t.done; }).length;
      $('#countDone').text(done); $('#countOpen').text(tasks.length - done);
    }
    $('#taskForm').on('submit', function (e) {
      e.preventDefault();
      var form = this; $(form).addClass('was-validated');
      if (!form.checkValidity() || !$.trim($('#title').val())) { $('#title').addClass('is-invalid'); return; }
      $('#title').removeClass('is-invalid');
      tasks.unshift({ id: Date.now(), title: $.trim($('#title').val()), priority: $('#priority').val(), cat: $('#category').val(), due: $('#due').val(), done: false });
      save(); render(); form.reset(); $(form).removeClass('was-validated'); $('#priority').val('medium');
    });
    $('#taskList').on('change', '.toggle', function () {
      var id = $(this).closest('li').data('id');
      $.each(tasks, function (i, t) { if (t.id === id) { t.done = !t.done; t.doneAt = t.done ? today : null; } });
      save(); render();
    });
    $('#taskList').on('click', '.top', function () {
      var id = $(this).closest('li').data('id'), i = tasks.findIndex(function (t) { return t.id === id; });
      tasks.unshift(tasks.splice(i, 1)[0]); save(); render();
    });
    $('#taskList').on('click', '.del', function () {
      pendingDelete = $(this).closest('li').data('id');
      $.each(tasks, function (i, t) { if (t.id === pendingDelete) $('#deleteName').text(t.title); });
      new bootstrap.Modal($('#deleteModal')[0]).show();
    });
    $('#confirmDelete').on('click', function () {
      tasks = tasks.filter(function (t) { return t.id !== pendingDelete; }); save(); render();
      bootstrap.Modal.getInstance($('#deleteModal')[0]).hide();
    });
    /* drag and drop ordering */
    $('#taskList').on('dragstart', 'li', function (e) { dragId = $(this).data('id'); $(this).addClass('dragging'); e.originalEvent.dataTransfer.effectAllowed = 'move'; e.originalEvent.dataTransfer.setData('text/plain', dragId); });
    $('#taskList').on('dragover', 'li', function (e) { e.preventDefault(); $(this).addClass('drag-over'); });
    $('#taskList').on('dragleave', 'li', function () { $(this).removeClass('drag-over'); });
    $('#taskList').on('dragend', 'li', function () { $('#taskList li').removeClass('dragging drag-over'); });
    $('#taskList').on('drop', 'li', function (e) {
      e.preventDefault();
      var target = $(this).data('id'); if (dragId === null || dragId === target) return;
      var from = tasks.findIndex(function (t) { return t.id === dragId; }), item = tasks.splice(from, 1)[0];
      tasks.splice(tasks.findIndex(function (t) { return t.id === target; }), 0, item);
      dragId = null; save(); render();
    });
    $('[data-filter]').on('click', function () { filter = $(this).data('filter'); $('[data-filter]').removeClass('active'); $(this).addClass('active'); render(); });
    $('#catFilter').on('change', function () { cat = this.value; render(); });
    $('#search').on('input', render);
    render();

    /* Focus timer with editable length + alarm sound */
    var minutes = 25;
    try { minutes = parseInt(localStorage.getItem('fd_minutes'), 10) || 25; } catch (e) {}
    var soundOn = true;
    try { soundOn = localStorage.getItem('fd_sound') !== 'off'; } catch (e) {}
    var total = minutes * 60, left = total, iv = null, endAt = 0, audioCtx = null, alarmIv = null;
    $('#minutesInput').val(minutes);
    $('#soundSwitch').prop('checked', soundOn);

    function getCtx() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    }
    function beep(at, freq) {
      var c = audioCtx, o = c.createOscillator(), g = c.createGain();
      o.type = 'square'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
      o.connect(g); g.connect(c.destination);
      o.start(at); o.stop(at + 0.25);
    }
    function ring() { // three quick beeps
      if (!getCtx()) return;
      var t0 = audioCtx.currentTime + 0.02;
      beep(t0, 880); beep(t0 + 0.3, 880); beep(t0 + 0.6, 1175);
    }
    function startAlarm() {
      stopAlarm();
      if (!$('#soundSwitch').prop('checked')) return;
      ring();
      var n = 0;
      alarmIv = setInterval(function () { ring(); if (++n >= 15) stopAlarm(); }, 1500);
    }
    function stopAlarm() { clearInterval(alarmIv); alarmIv = null; }

    function show() {
      var m = Math.floor(left / 60), s = left % 60;
      $('#timer').text((m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s);
      var pct = Math.round((total - left) / total * 100);
      $('#timerBar').css('width', pct + '%').parent().attr('aria-valuenow', pct);
      document.title = (iv ? '(' + $('#timer').text() + ') ' : '') + 'Tasks | FocusDesk';
    }
    function stop() { clearInterval(iv); iv = null; $('#timer').removeClass('running'); }
    function setMinutes(m) {
      stop(); minutes = m; total = left = m * 60;
      $('#minutesInput').val(m).removeClass('is-invalid');
      $('#presets button').removeClass('active').filter('[data-min="' + m + '"]').addClass('active');
      try { localStorage.setItem('fd_minutes', m); } catch (e) {}
      show();
    }
    function finish() {
      stop(); left = total; show();
      var S = FD.get('fd_sessions', []); S.push({ date: FD.iso(), min: minutes, ts: Date.now() }); FD.set('fd_sessions', S);
      $('#doneMin').text(minutes);
      startAlarm();
      new bootstrap.Modal($('#timerModal')[0]).show();
    }

    $('#startBtn').on('click', function () {
      if (iv) return;
      getCtx(); // unlock audio on user click
      endAt = Date.now() + left * 1000;
      $('#timer').addClass('running');
      iv = setInterval(function () {
        left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
        show();
        if (left <= 0) finish();
      }, 250);
    });
    $('#pauseBtn').on('click', function () { stop(); show(); });
    $('#resetBtn').on('click', function () { stop(); left = total; show(); });
    $('#timerForm').on('submit', function (e) {
      e.preventDefault();
      var v = parseInt($('#minutesInput').val(), 10);
      if (isNaN(v) || v < 1 || v > 180) { $('#minutesInput').addClass('is-invalid'); return; }
      setMinutes(v);
    });
    $('#presets').on('click', 'button', function () { setMinutes($(this).data('min')); });
    $('#soundSwitch').on('change', function () {
      try { localStorage.setItem('fd_sound', this.checked ? 'on' : 'off'); } catch (e) {}
      if (!this.checked) stopAlarm();
    });
    $('#testSound').on('click', function () { getCtx(); ring(); });
    $('#timerModal').on('hidden.bs.modal', stopAlarm);
    setMinutes(minutes);
  }
});
