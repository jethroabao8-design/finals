/* FocusDesk – shared features: theme, reminders, dashboard, calendar, notes, backup */
var FD = {
  get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  iso: function (d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },
  esc: function (t) { return $('<div>').text(t == null ? '' : t).html(); },
  priv: function (k) { return k === 'fd_users' || k === 'fd_session'; },
  streak: function (T, S) { var act = {}; T.forEach(function (t) { if (t.done && t.doneAt) act[t.doneAt] = 1; }); S.forEach(function (s) { act[s.date] = 1; }); var n = 0, d = new Date(); if (!act[FD.iso(d)]) d.setDate(d.getDate() - 1); while (act[FD.iso(d)]) { n++; d.setDate(d.getDate() - 1); } return n; },
  fmt: function (iso) { return new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); },
  cats: { school: 'School', personal: 'Personal', project: 'Projects', exam: 'Exams & Quizzes', other: 'Other' },
  days: function (n) { var a = [], d; for (var i = n - 1; i >= 0; i--) { d = new Date(); d.setDate(d.getDate() - i); a.push(FD.iso(d)); } return a; }
};
$(function () {
  var page = $('body').data('page'), today = FD.iso();
  var tasks = function () { return FD.get('fd_tasks', []); };

  /* ----- Dark mode (saved, all pages) ----- */
  function theme(t) {
    $('html').attr('data-bs-theme', t);
    $('#themeBtn').text(t === 'dark' ? '\u2600 Light' : '\u263E Dark').attr('aria-pressed', t === 'dark');
  }
  theme(FD.get('fd_theme', 'dark'));
  $('#themeBtn').on('click', function () {
    var t = $('html').attr('data-bs-theme') === 'dark' ? 'light' : 'dark';
    FD.set('fd_theme', t); theme(t);
  });


  /* ----- Profile menu (all pages) ----- */
  var session = FD.get('fd_session', null);
  (function () {
    var $nav = $('.site-nav .navbar-nav'); if (!$nav.length) return;
    var e = FD.esc, av, items;
    if (session) {
      av = '<span class="avatar">' + e((session.name || session.email || '?').trim().charAt(0).toUpperCase()) + '</span>';
      items = '<li><span class="dropdown-item-text"><strong class="d-block">' + e(session.name) + '</strong><small class="text-muted">' + e(session.email) + '</small></span></li><li><hr class="dropdown-divider"></li>' +
        '<li><button type="button" class="dropdown-item" data-bs-toggle="modal" data-bs-target="#profileModal">My profile</button></li>' +
        '<li><a class="dropdown-item" href="dashboard.html">Dashboard</a></li><li><a class="dropdown-item" href="meetings.html">Meetings</a></li><li><hr class="dropdown-divider"></li>' +
        '<li><button type="button" class="dropdown-item" id="logoutBtn">Log out</button></li>';
    } else {
      av = '<span class="avatar avatar-guest" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg></span>';
      items = '<li><span class="dropdown-item-text small text-muted">You are browsing as a guest.</span></li><li><hr class="dropdown-divider"></li><li><a class="dropdown-item" href="login.html">Log in</a></li><li><a class="dropdown-item" href="login.html#register">Register</a></li>';
    }
    $nav.append('<li class="nav-item dropdown ms-xl-2 mt-2 mt-xl-0"><button type="button" id="profileBtn" class="profile-btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Profile menu">' + av + '</button><ul class="dropdown-menu dropdown-menu-end">' + items + '</ul></li>');
    if (session) {
      var T0 = tasks(), S0 = FD.get('fd_sessions', []);
      $('body').append('<div class="modal fade" id="profileModal" tabindex="-1" aria-labelledby="profileTitle" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content">' +
        '<div class="modal-header"><h2 class="modal-title fs-4" id="profileTitle">My profile</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>' +
        '<div class="modal-body"><div class="text-center mb-3"><div class="avatar avatar-lg mx-auto">' + e((session.name || '?').trim().charAt(0).toUpperCase()) + '</div></div>' +
        '<form id="profileForm" novalidate><label for="pName" class="form-label">Name</label><input id="pName" class="form-control mb-1" value="' + e(session.name) + '" required><div class="invalid-feedback">Please enter a name.</div>' +
        '<label for="pEmail" class="form-label mt-3">Email or phone</label><input id="pEmail" class="form-control" value="' + e(session.email) + '" readonly>' + (session.provider && session.provider !== 'password' ? '<div class="form-text">Signed in with ' + (session.provider === 'apple' ? 'Apple' : 'Google') + '</div>' : '') + '</form>' +
        '<div class="row g-2 text-center mt-3"><div class="col-4"><div class="mini-stat"><div class="stat-num fs-4">' + T0.filter(function (t) { return t.done; }).length + '</div><small class="text-muted">Done</small></div></div><div class="col-4"><div class="mini-stat"><div class="stat-num fs-4">' + T0.filter(function (t) { return !t.done; }).length + '</div><small class="text-muted">Open</small></div></div><div class="col-4"><div class="mini-stat"><div class="stat-num fs-4">' + S0.reduce(function (a, s) { return a + s.min; }, 0) + '</div><small class="text-muted">Focus min</small></div></div></div></div>' +
        '<div class="modal-footer"><button type="button" class="btn btn-ghost btn-sm" data-bs-dismiss="modal">Close</button><button type="button" id="pSave" class="btn btn-main btn-sm">Save name</button></div></div></div></div>');
      $('#pSave').on('click', function () {
        var n = $.trim($('#pName').val()); if (!n) { $('#pName').addClass('is-invalid'); return; }
        session.name = n; FD.set('fd_session', session);
        var U = FD.get('fd_users', {}), uk = session.key || session.email; if (U[uk]) { U[uk].name = n; FD.set('fd_users', U); }
        location.reload();
      });
    }
    $('#logoutBtn').on('click', function () { try { localStorage.removeItem('fd_session'); } catch (x) {} location.reload(); });
  })();

  /* ----- Home: progress statistics ----- */
  if (page === 'index') {
    var HT = tasks(), HS = FD.get('fd_sessions', []), hDone = HT.filter(function (t) { return t.done; }).length;
    var hp = HT.length ? Math.round(hDone / HT.length * 100) : 0;
    $('#homeRing').get(0).style.setProperty('--p', hp); $('#homeRing').attr('aria-label', 'Task progress ' + hp + '%');
    $('#hPct').text(hp); $('#hTotal').text(HT.length); $('#hDone').text(hDone); $('#hPending').text(HT.length - hDone);
    $('#hFocus').text(HS.filter(function (s) { return s.date === today; }).reduce(function (a, s) { return a + s.min; }, 0));
    var hs = FD.streak(HT, HS); $('#hStreak').text(hs).next().text(hs === 1 ? ' day' : ' days');
    var hd = FD.days(7), hv = hd.map(function (d) { return HT.filter(function (t) { return t.doneAt === d; }).length; }), hm = Math.max.apply(null, hv.concat([1])), hh = '';
    hd.forEach(function (d, i) { hh += '<div class="bar-col"><span class="bar-val">' + hv[i] + '</span><div class="bar" style="height:' + Math.round(hv[i] / hm * 100) + '%"></div><span class="bar-lbl">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(d + 'T00:00:00').getDay()] + '</span></div>'; });
    $('#hChart').html(hh).attr('aria-label', 'Tasks completed in the last 7 days: ' + hv.join(', '));
    var nowStr = FD.iso() + ' ' + ('0' + new Date().getHours()).slice(-2) + ':' + ('0' + new Date().getMinutes()).slice(-2);
    var nm = FD.get('fd_meetings', []).filter(function (m) { return !m.done && (m.date + ' ' + m.start) >= nowStr; }).sort(function (a, b) { return (a.date + a.start) < (b.date + b.start) ? -1 : 1; })[0];
    if (nm) $('#hMeet').html('<a href="meetings.html">' + FD.esc(nm.title) + '</a><div class="small text-muted">' + FD.fmt(nm.date) + ', ' + FD.esc(nm.start) + '</div>');
  }

  /* ----- Meetings & weekly briefing ----- */
  if (page === 'meetings') {
    var M = FD.get('fd_meetings', null), mf = 'all', e2 = FD.esc;
    if (M === null) {
      var d2 = new Date(); d2.setDate(d2.getDate() + 1);
      M = [{ id: 1, title: 'Weekly briefing with team', topic: 'Priorities and blockers for the week', date: today, start: '09:00', end: '09:30', done: false },
           { id: 2, title: 'Sprint planning', topic: 'Define tasks for the next sprint', date: FD.iso(d2), start: '14:00', end: '15:00', done: false }];
      FD.set('fd_meetings', M);
    }
    function msave() { FD.set('fd_meetings', M); }
    function key(m) { return m.date + ' ' + m.start; }
    function span(m) { return m.start + (m.end ? ' - ' + m.end : ''); }
    function weekBounds() { var d = new Date(), off = (d.getDay() + 6) % 7, a = new Date(d), b; a.setDate(d.getDate() - off); b = new Date(a); b.setDate(a.getDate() + 6); return [FD.iso(a), FD.iso(b)]; }
    function mrender() {
      var list = M.slice().sort(function (a, b) { return key(a) < key(b) ? -1 : 1; }).filter(function (m) { return mf === 'all' || (mf === 'done' ? m.done : !m.done); });
      $('#meetList').html(list.map(function (m) {
        var missed = !m.done && m.date < today, st = m.done ? ['Done', 'badge-low'] : missed ? ['Missed', 'badge-high'] : ['Planned', 'badge-medium'];
        return '<li class="meet-item ' + (m.done ? 'is-done' : missed ? 'is-missed' : 'is-planned') + '" data-id="' + m.id + '"><div class="meet-time">' + e2(m.start) + '</div>' +
          '<div class="meet-body"><small class="text-muted">' + (e2(m.topic) || 'Meeting') + '</small><div class="meet-title">' + e2(m.title) + '</div><small class="text-muted">' + FD.fmt(m.date) + ' &middot; ' + e2(span(m)) + '</small></div>' +
          '<span class="badge ' + st[1] + '">' + st[0] + '</span><button type="button" class="btn btn-ghost btn-sm m-toggle">' + (m.done ? 'Reopen' : 'Mark done') + '</button><button type="button" class="btn-close m-del" aria-label="Delete meeting ' + e2(m.title) + '"></button></li>';
      }).join(''));
      $('#meetEmpty').toggleClass('d-none', list.length > 0);
      briefing();
    }
    function briefing() {
      var w = weekBounds(), T = tasks(), S = FD.get('fd_sessions', []);
      var wm = M.filter(function (m) { return m.date >= w[0] && m.date <= w[1]; }).sort(function (a, b) { return key(a) < key(b) ? -1 : 1; });
      var due = T.filter(function (t) { return !t.done && t.due && t.due >= w[0] && t.due <= w[1]; }), late = T.filter(function (t) { return !t.done && t.due && t.due < today; });
      var done = T.filter(function (t) { return t.done; }).length, fm = S.filter(function (s) { return s.date >= w[0] && s.date <= w[1]; }).reduce(function (a, s) { return a + s.min; }, 0);
      $('#weekRange').text(FD.fmt(w[0]) + ' \u2013 ' + FD.fmt(w[1]));
      $('#mWeek').text(wm.length); $('#mDoneC').text(wm.filter(function (m) { return m.done; }).length); $('#mDue').text(due.length); $('#mLate').text(late.length);
      var now = today + ' ' + ('0' + new Date().getHours()).slice(-2) + ':' + ('0' + new Date().getMinutes()).slice(-2);
      var nx = M.filter(function (m) { return !m.done && key(m) >= now; }).sort(function (a, b) { return key(a) < key(b) ? -1 : 1; })[0];
      $('#nextMeet').html(nx ? 'Next up: <strong>' + e2(nx.title) + '</strong> &ndash; ' + FD.fmt(nx.date) + ', ' + e2(span(nx)) : 'No upcoming meetings planned.');
      var L = ['FocusDesk weekly briefing', FD.fmt(w[0]) + ' - ' + FD.fmt(w[1]), '', 'Meetings (' + wm.length + ')'];
      if (!wm.length) L.push('- None this week');
      wm.forEach(function (m) { L.push('- ' + FD.fmt(m.date) + ', ' + span(m) + ': ' + m.title + (m.topic ? ' (' + m.topic + ')' : '') + (m.done ? ' [done]' : '')); });
      L.push('', 'Tasks due this week (' + due.length + ')'); if (!due.length) L.push('- None');
      due.forEach(function (t) { L.push('- ' + t.title + ' (due ' + FD.fmt(t.due) + ', ' + t.priority + ')'); });
      L.push('', 'Overdue (' + late.length + ')'); if (!late.length) L.push('- None');
      late.forEach(function (t) { L.push('- ' + t.title + ' (was due ' + FD.fmt(t.due) + ')'); });
      L.push('', 'Progress: ' + done + ' of ' + T.length + ' tasks completed. Focus time this week: ' + fm + ' min.');
      $('#briefText').val(L.join('\n'));
    }
    $('#mDate').val(today);
    $('#mEnd, #mStart').on('input', function () { var s = $('#mStart').val(), en = $('#mEnd').val(); $('#mEnd')[0].setCustomValidity(en && s && en <= s ? 'bad' : ''); });
    $('#meetForm').on('submit', function (ev) {
      ev.preventDefault(); $('#mEnd').trigger('input');
      if (!this.checkValidity()) { $(this).addClass('was-validated'); return; }
      M.push({ id: Date.now(), title: $.trim($('#mTitle').val()), topic: $.trim($('#mTopic').val()), date: $('#mDate').val(), start: $('#mStart').val(), end: $('#mEnd').val(), done: false });
      msave(); this.reset(); $('#mDate').val(today); $(this).removeClass('was-validated'); mrender();
    });
    $('#meetList').on('click', '.m-toggle', function () { var id = $(this).closest('li').data('id'); M.forEach(function (m) { if (m.id === id) m.done = !m.done; }); msave(); mrender(); });
    $('#meetList').on('click', '.m-del', function () { var id = $(this).closest('li').data('id'); if (confirm('Delete this meeting?')) { M = M.filter(function (m) { return m.id !== id; }); msave(); mrender(); } });
    $('#mFilter').on('click', 'button', function () { mf = $(this).data('mf'); $('#mFilter button').removeClass('active'); $(this).addClass('active'); mrender(); });
    $('#copyBrief').on('click', function () {
      var txt = $('#briefText').val(), ok = function () { $('#copyMsg').text('Copied to clipboard.'); }, no = function () { $('#briefText').trigger('select'); $('#copyMsg').text('Press Ctrl+C to copy.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, no); else { $('#briefText').trigger('select'); try { document.execCommand('copy') ? ok() : no(); } catch (x) { no(); } }
    });
    mrender();
  }

  /* ----- Log in / Register ----- */
  if (page === 'login') {
    var U = function () { return FD.get('fd_users', {}); };
    var RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, PROV = { google: 'Google', apple: 'Apple' }, reset = null;
    function ident(type, val) {
      val = $.trim(val);
      if (type === 'phone') { var d = val.replace(/\D/g, ''); return (/^\+?[\d\s().-]+$/.test(val) && d.length >= 7 && d.length <= 15) ? { key: 'tel:' + d, display: val.replace(/\s+/g, ' '), type: 'phone' } : null; }
      val = val.toLowerCase(); return RE_EMAIL.test(val) ? { key: val, display: val, type: 'email' } : null;
    }
    function methodOf(id) { return $('.method-toggle[data-for="' + id + '"] .active').data('method') || 'email'; }
    function hash(s) {
      if (window.crypto && crypto.subtle && window.TextEncoder) return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
      var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return $.Deferred().resolve('x' + h).promise();
    }
    function newSalt() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
    function msg(t, ok) { $('#authMsg').attr('class', 'alert alert-' + (ok ? 'success' : 'danger')).text(t); }
    function modal(id) { return bootstrap.Modal.getOrCreateInstance(document.getElementById(id)); }
    function login(name, d, provider) {
      FD.set('fd_session', { name: name, email: d.display, key: d.key, provider: provider });
      msg('Welcome, ' + name + '! Redirecting...', true); setTimeout(function () { location.href = 'index.html'; }, 800);
    }
    function show() {
      var s = FD.get('fd_session', null);
      $('#authIn').toggleClass('d-none', !s); $('#authOut').toggleClass('d-none', !!s);
      if (s) { $('#authName').text(s.name); $('#authEmail').text(s.email + (s.provider && s.provider !== 'password' ? ' \u00B7 ' + PROV[s.provider] : '')); $('#authAvatar').text((s.name || '?').trim().charAt(0).toUpperCase()); }
    }
    show();
    if (location.hash === '#register') bootstrap.Tab.getOrCreateInstance($('#tabReg')[0]).show();
    $('#authTabs button').on('click', function () { $('#authMsg').addClass('d-none'); });

    /* show / hide password */
    $(document).on('click', '.pw-toggle', function () {
      var $b = $(this), $i = $b.closest('.pw-wrap').find('input'), on = $i.attr('type') === 'password';
      $i.attr('type', on ? 'text' : 'password'); $b.toggleClass('on', on).attr({ 'aria-pressed': on, 'aria-label': on ? 'Hide password' : 'Show password' });
    });
    /* email / phone switch */
    $('.method-toggle button').on('click', function () {
      var $g = $(this).parent(), m = $(this).data('method'), id = $g.data('for'), $in = $('#' + id);
      $g.find('button').removeClass('active').attr('aria-pressed', 'false'); $(this).addClass('active').attr('aria-pressed', 'true');
      $in.attr(m === 'phone' ? { type: 'tel', autocomplete: 'tel', placeholder: '+63 912 345 6789', inputmode: 'tel' } : { type: 'email', autocomplete: 'email', placeholder: 'you@example.com' }).val('')[0].setCustomValidity('');
      $('#' + id + 'Lbl').text(m === 'phone' ? 'Phone number' : 'Email');
      $in.nextAll('.invalid-feedback').first().text(m === 'phone' ? 'Please enter a valid phone number (7-15 digits).' : 'Please enter a valid email.');
    });
    $('#lContact, #rContact, #fContact').on('input', function () { this.setCustomValidity(''); });
    function checkContact(id) { var d = ident(methodOf(id), $('#' + id).val()); $('#' + id)[0].setCustomValidity(d ? '' : 'bad'); return d; }
    $('#rPass2, #rPass').on('input', function () { $('#rPass2')[0].setCustomValidity($('#rPass2').val() !== $('#rPass').val() ? 'mismatch' : ''); });
    $('#fPass2, #fPass').on('input', function () { $('#fPass2')[0].setCustomValidity($('#fPass2').val() !== $('#fPass').val() ? 'mismatch' : ''); });

    /* register */
    $('#regForm').on('submit', function (ev) {
      ev.preventDefault(); $('#rPass2').trigger('input'); var d = checkContact('rContact');
      if (!this.checkValidity() || !d) { $(this).addClass('was-validated'); return; }
      var users = U(), name = $.trim($('#rName').val());
      if (users[d.key]) { msg('That ' + (d.type === 'phone' ? 'phone number' : 'email') + ' is already registered. Try logging in.', false); return; }
      var salt = newSalt();
      hash(salt + $('#rPass').val()).then(function (h) {
        users[d.key] = { name: name, salt: salt, hash: h, type: d.type, contact: d.display }; FD.set('fd_users', users); login(name, d, 'password');
      });
    });
    /* log in */
    $('#loginForm').on('submit', function (ev) {
      ev.preventDefault(); var d = checkContact('lContact');
      if (!this.checkValidity() || !d) { $(this).addClass('was-validated'); return; }
      var u = U()[d.key];
      if (u && u.provider) { msg('This account uses ' + PROV[u.provider] + ' sign-in. Use the "Continue with ' + PROV[u.provider] + '" button.', false); return; }
      if (!u) { msg('Incorrect login details. Check your ' + (d.type === 'phone' ? 'phone number' : 'email') + ' and password.', false); return; }
      hash(u.salt + $('#lPass').val()).then(function (h) {
        if (h !== u.hash) { msg('Incorrect login details. Check your ' + (d.type === 'phone' ? 'phone number' : 'email') + ' and password.', false); return; }
        login(u.name, { key: d.key, display: u.contact || d.display }, 'password');
      });
    });

    /* Google / Apple (simulated) */
    var provider = 'google';
    $('.social-btn').on('click', function () {
      provider = $(this).data('provider'); $('#socialMsg').addClass('d-none'); $('#socialForm').removeClass('was-validated')[0].reset(); $('#sEmail')[0].setCustomValidity('');
      $('#socialTitle').text('Continue with ' + PROV[provider]);
      $('#sEmailLbl').text(provider === 'google' ? 'Gmail address' : 'Apple ID (email)');
      $('#sEmail').attr('placeholder', provider === 'google' ? 'yourname@gmail.com' : 'you@icloud.com');
      $('#sEmailFb').text(provider === 'google' ? 'Please enter a valid Gmail address (@gmail.com).' : 'Please enter a valid Apple ID email.');
      modal('socialModal').show();
    });
    $('#sEmail').on('input', function () { this.setCustomValidity(''); });
    $('#socialForm').on('submit', function (ev) {
      ev.preventDefault(); var em = $.trim($('#sEmail').val()).toLowerCase(), ok = RE_EMAIL.test(em) && (provider !== 'google' || /@(gmail|googlemail)\.com$/.test(em));
      $('#sEmail')[0].setCustomValidity(ok ? '' : 'bad');
      if (!ok) { $(this).addClass('was-validated'); return; }
      var users = U(), u = users[em];
      if (u && !u.provider) { $('#socialMsg').removeClass('d-none').text('That email is registered with a password. Close this window and log in with your password.'); return; }
      if (u && u.provider !== provider) { $('#socialMsg').removeClass('d-none').text('That email is linked to ' + PROV[u.provider] + ' sign-in. Use the ' + PROV[u.provider] + ' button.'); return; }
      var name = u ? u.name : em.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      if (!u) { users[em] = { name: name, provider: provider, type: 'email', contact: em }; FD.set('fd_users', users); }
      modal('socialModal').hide(); login(name, { key: em, display: em }, provider);
    });

    /* forgot password (demo: no email/SMS service, so the code is shown on screen) */
    function fpStep(n) { $('#fpForm1').toggleClass('d-none', n !== 1); $('#fpForm2').toggleClass('d-none', n !== 2); }
    function fpMsg(t, kind) { $('#fpMsg').attr('class', 'alert alert-' + kind).text(t); }
    $('#forgotLink').on('click', function (ev) {
      ev.preventDefault(); reset = null; fpStep(1); $('#fpMsg').addClass('d-none'); $('#fpForm1, #fpForm2').removeClass('was-validated');
      $('#fpForm2')[0].reset(); $('#fpForm2 .pw-toggle.on').trigger('click');
      var m = methodOf('lContact'); $('.method-toggle[data-for="fContact"] [data-method="' + m + '"]').trigger('click'); $('#fContact').val($('#lContact').val());
      modal('forgotModal').show();
    });
    $('#fpBack').on('click', function () { reset = null; $('#fpMsg').addClass('d-none'); fpStep(1); });
    $('#fpForm1').on('submit', function (ev) {
      ev.preventDefault(); var d = checkContact('fContact');
      if (!this.checkValidity() || !d) { $(this).addClass('was-validated'); return; }
      var u = U()[d.key], word = d.type === 'phone' ? 'phone number' : 'email';
      if (!u) { fpMsg('We could not find an account with that ' + word + '.', 'danger'); return; }
      if (u.provider) { fpMsg('That account signs in with ' + PROV[u.provider] + ', so there is no password to reset. Use the "Continue with ' + PROV[u.provider] + '" button.', 'warning'); return; }
      var a = new Uint32Array(1); if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else a[0] = Math.floor(Math.random() * 4e9);
      var code = ('000000' + (a[0] % 1000000)).slice(-6);
      reset = { key: d.key, code: code, exp: Date.now() + 10 * 60000, tries: 0 };
      $('#fpMsg').addClass('d-none');
      $('#fpCode').html('Demo mode: this site cannot send ' + (d.type === 'phone' ? 'SMS' : 'email') + ', so your reset code is <strong class="fs-5" id="fpCodeVal">' + code + '</strong>. It expires in 10 minutes.');
      fpStep(2); $('#fCode').trigger('focus');
    });
    $('#fpForm2').on('submit', function (ev) {
      ev.preventDefault(); $('#fPass2').trigger('input');
      var codeOk = /^\d{6}$/.test($('#fCode').val()); $('#fCode')[0].setCustomValidity(codeOk ? '' : 'bad');
      if (!this.checkValidity()) { $(this).addClass('was-validated'); return; }
      if (!reset || Date.now() > reset.exp) { reset = null; fpStep(1); fpMsg('That code has expired. Request a new one.', 'danger'); return; }
      if ($.trim($('#fCode').val()) !== reset.code) {
        reset.tries++; if (reset.tries >= 5) { reset = null; fpStep(1); fpMsg('Too many wrong codes. Request a new one.', 'danger'); } else fpMsg('That code is not right. ' + (5 - reset.tries) + ' tries left.', 'danger'); return;
      }
      var users = U(), u = users[reset.key], salt = newSalt(), key = reset.key, shown = u.contact || '';
      hash(salt + $('#fPass').val()).then(function (h) {
        u.salt = salt; u.hash = h; FD.set('fd_users', users); reset = null; modal('forgotModal').hide();
        bootstrap.Tab.getOrCreateInstance($('#tabLogin')[0]).show();
        $('.method-toggle[data-for="lContact"] [data-method="' + (key.indexOf('tel:') === 0 ? 'phone' : 'email') + '"]').trigger('click'); $('#lContact').val(shown); $('#lPass').val('');
        msg('Password updated. Log in with your new password.', true);
      });
    });

    $('#authLogout').on('click', function () { try { localStorage.removeItem('fd_session'); } catch (x) {} $('#authMsg').addClass('d-none'); show(); location.reload(); });
  }

  /* ----- Reminders: in-page toast + browser notifications ----- */
  function due() {
    return tasks().filter(function (t) { return !t.done && t.due && t.due <= today; });
  }
  function bell() {
    var p = window.Notification ? Notification.permission : 'unsupported';
    $('#bellBtn').text(p === 'granted' ? '\uD83D\uDD14 On' : '\uD83D\uDD14 Alerts').toggleClass('d-none', p === 'unsupported');
  }
  $('#bellBtn').on('click', function () {
    if (!window.Notification) return;
    if (Notification.permission === 'default') Notification.requestPermission().then(function () { bell(); remind(true); });
    else if (Notification.permission === 'denied') alert('Notifications are blocked. Enable them in your browser site settings.');
    else remind(true);
  });
  function remind(force) {
    var d = due(); if (!d.length) return;
    var over = d.filter(function (t) { return t.due < today; }).length, now = d.length - over;
    var msg = (over ? over + ' overdue' : '') + (over && now ? ' and ' : '') + (now ? now + ' due today' : '');
    if (window.Notification && Notification.permission === 'granted') {
      var seen = FD.get('fd_notified', {});
      d.forEach(function (t) {
        var k = t.id + '|' + today;
        if (!seen[k] || force) { seen[k] = 1; new Notification('FocusDesk reminder', { body: t.title + (t.due < today ? ' is overdue' : ' is due today') }); }
      });
      FD.set('fd_notified', seen);
    }
    if (!sessionStorage.getItem('fd_toast') || force) {
      sessionStorage.setItem('fd_toast', 1);
      if (!$('#toastBox').length) $('body').append('<div id="toastBox" class="toast-container position-fixed bottom-0 end-0 p-3"></div>');
      var $t = $('<div class="toast text-bg-warning" role="alert"><div class="d-flex"><div class="toast-body"><strong>Reminder:</strong> ' + msg + '. <a href="tasks.html" class="text-dark fw-bold">View tasks</a></div><button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div></div>').appendTo('#toastBox');
      new bootstrap.Toast($t[0], { delay: 8000 }).show();
    }
  }
  bell(); remind(false); setInterval(function () { remind(false); }, 60000);

  /* ----- Dashboard ----- */
  if (page === 'dashboard') {
    var T = tasks(), S = FD.get('fd_sessions', []);
    var done = T.filter(function (t) { return t.done; }).length;
    $('#sTotal').text(T.length); $('#sDone').text(done); $('#sPending').text(T.length - done);
    var dueToday = T.filter(function (t) { return t.due === today; }), doneToday = T.filter(function (t) { return t.done && t.doneAt === today; });
    var base = dueToday.length + doneToday.filter(function (t) { return t.due !== today; }).length;
    var comp = dueToday.filter(function (t) { return t.done; }).length + doneToday.filter(function (t) { return t.due !== today; }).length;
    var pct = base ? Math.round(comp / base * 100) : (T.length ? Math.round(done / T.length * 100) : 0);
    $('#sPct').text(pct + '%'); $('#pctBar').css('width', pct + '%').parent().attr('aria-valuenow', pct);
    $('#pctNote').text(base ? comp + ' of ' + base + ' tasks for today' : 'No tasks due today (showing overall progress)');

    function chart() {
      var m = $('#chartMetric').val(), ds = FD.days(7), vals = ds.map(function (d) {
        return m === 'tasks' ? T.filter(function (t) { return t.doneAt === d; }).length : S.filter(function (s) { return s.date === d; }).reduce(function (a, s) { return a + s.min; }, 0);
      }), mx = Math.max.apply(null, vals.concat([1])), h = '';
      ds.forEach(function (d, i) {
        var dt = new Date(d + 'T00:00:00');
        h += '<div class="bar-col"><span class="bar-val">' + vals[i] + '</span><div class="bar" style="height:' + Math.round(vals[i] / mx * 100) + '%"></div><span class="bar-lbl">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()] + '</span></div>';
      });
      $('#chart').html(h).attr('aria-label', 'Last 7 days: ' + vals.join(', '));
    }
    $('#chartMetric').on('change', chart); chart();

    var week = 7, up = T.filter(function (t) { return !t.done && t.due; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; }).filter(function (t) { return t.due <= FD.iso(new Date(Date.now() + 7 * 864e5)); });
    $('#deadlines').html(up.length ? up.map(function (t) {
      var tag = t.due < today ? '<span class="badge bg-danger">Overdue</span>' : t.due === today ? '<span class="badge bg-warning text-dark">Today</span>' : '<span class="badge bg-secondary">' + t.due + '</span>';
      return '<li class="d-flex justify-content-between align-items-center py-2 border-bottom"><span>' + FD.esc(t.title) + '</span>' + tag + '</li>';
    }).join('') : '<li class="text-muted py-2">Nothing due in the next 7 days. 🎉</li>');

    var wk = FD.days(7), mins = function (arr) { return arr.reduce(function (a, s) { return a + s.min; }, 0); };
    $('#fTotal').text(mins(S)); $('#fToday').text(mins(S.filter(function (s) { return s.date === today; })));
    $('#fWeek').text(mins(S.filter(function (s) { return wk.indexOf(s.date) > -1; })));
    $('#fPomo').text(S.filter(function (s) { return s.min >= 25; }).length); $('#fCount').text(S.length);
    $('#history').html(S.length ? S.slice(-8).reverse().map(function (s) { return '<li class="py-1 border-bottom small">' + s.date + ' &ndash; ' + s.min + ' min</li>'; }).join('') : '<li class="text-muted small">No focus sessions yet. Finish a timer on the Tasks page.</li>');

    var active = {}; T.forEach(function (t) { if (t.done && t.doneAt) active[t.doneAt] = 1; }); S.forEach(function (s) { active[s.date] = 1; });
    var streak = 0, d = new Date(); if (!active[FD.iso(d)]) d.setDate(d.getDate() - 1);
    while (active[FD.iso(d)]) { streak++; d.setDate(d.getDate() - 1); }
    $('#streak').text(streak);
    var tm = mins(S), badges = [
      ['\uD83C\uDF31', 'First Step', 'Complete 1 task', done >= 1], ['\u2B50', 'Getting Going', 'Complete 5 tasks', done >= 5],
      ['\uD83C\uDFC6', 'Task Master', 'Complete 25 tasks', done >= 25], ['\uD83D\uDD25', 'On Fire', '3-day streak', streak >= 3],
      ['\uD83D\uDC8E', 'Unstoppable', '7-day streak', streak >= 7], ['\u23F1', 'Focused', 'Finish 1 focus session', S.length >= 1],
      ['\uD83C\uDF45', 'Pomodoro Pro', 'Finish 10 sessions', S.length >= 10], ['\uD83E\uDDE0', 'Deep Work', '100 focus minutes', tm >= 100]];
    $('#badges').html(badges.map(function (b) {
      return '<div class="col-6 col-md-3"><div class="badge-card ' + (b[3] ? 'unlocked' : 'locked') + '"><div class="fs-2">' + b[0] + '</div><strong>' + b[1] + '</strong><div class="small">' + b[2] + '</div><div class="small fw-bold">' + (b[3] ? 'Unlocked' : 'Locked') + '</div></div></div>';
    }).join(''));

    /* Backup & restore */
    $('#exportBtn').on('click', function () {
      var o = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf('fd_') === 0 && !FD.priv(k)) o[k] = localStorage.getItem(k); }
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'FocusDesk', saved: new Date().toISOString(), data: o }, null, 2)], { type: 'application/json' }));
      a.download = 'focusdesk-backup-' + today + '.json'; a.click(); URL.revokeObjectURL(a.href);
      $('#backupMsg').attr('class', 'alert alert-success py-2 mt-3').text('Backup downloaded (tasks, schedule, notes, sessions, settings).');
    });
    $('#importFile').on('change', function () {
      var f = this.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () {
        try {
          var j = JSON.parse(r.result); if (!j.data) throw 0;
          Object.keys(j.data).forEach(function (k) { if (k.indexOf('fd_') === 0 && !FD.priv(k)) localStorage.setItem(k, j.data[k]); });
          $('#backupMsg').attr('class', 'alert alert-success py-2 mt-3').text('Backup restored. Reloading...'); setTimeout(function () { location.reload(); }, 900);
        } catch (e) { $('#backupMsg').attr('class', 'alert alert-danger py-2 mt-3').text('That file is not a valid FocusDesk backup.'); }
      };
      r.readAsText(f); this.value = '';
    });
  }

  /* ----- Monthly calendar ----- */
  if (page === 'calendar') {
    var cur = new Date(); cur.setDate(1);
    function cal() {
      var y = cur.getFullYear(), m = cur.getMonth(), T = tasks(), first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate(), h = '';
      $('#monthLbl').text(cur.toLocaleString('en', { month: 'long', year: 'numeric' }));
      for (var i = 0; i < first; i++) h += '<div class="cal-cell blank"></div>';
      for (var d = 1; d <= n; d++) {
        var iso = FD.iso(new Date(y, m, d)), L = T.filter(function (t) { return t.due === iso; });
        h += '<button type="button" class="cal-cell' + (iso === today ? ' today' : '') + '" data-date="' + iso + '" aria-label="' + iso + ', ' + L.length + ' tasks"><span class="cal-num">' + d + '</span>' +
          L.slice(0, 2).map(function (t) { return '<span class="cal-task ' + (t.done ? 'done' : t.due < today ? 'late' : '') + '">' + FD.esc(t.title) + '</span>'; }).join('') +
          (L.length > 2 ? '<span class="cal-more">+' + (L.length - 2) + ' more</span>' : '') + '</button>';
      }
      $('#calGrid').html(h);
    }
    $('#prevM').on('click', function () { cur.setMonth(cur.getMonth() - 1); cal(); });
    $('#nextM').on('click', function () { cur.setMonth(cur.getMonth() + 1); cal(); });
    $('#todayM').on('click', function () { cur = new Date(); cur.setDate(1); cal(); });
    $('#calGrid').on('click', '.cal-cell:not(.blank)', function () {
      var iso = $(this).data('date'), L = tasks().filter(function (t) { return t.due === iso; });
      $('#dayTitle').text(new Date(iso + 'T00:00:00').toDateString());
      $('#dayList').html(L.length ? L.map(function (t) { return '<li class="py-2 border-bottom">' + (t.done ? '\u2705 ' : '\u2B1C ') + FD.esc(t.title) + ' <span class="badge badge-' + t.priority + '">' + t.priority + '</span></li>'; }).join('') : '<li class="text-muted">No tasks due this day.</li>');
      new bootstrap.Modal($('#dayModal')[0]).show();
    });
    cal();
  }

  /* ----- Quick notes ----- */
  if (page === 'notes') {
    var notes = FD.get('fd_notes', []), editId = null;
    function nrender() {
      var q = $.trim($('#nSearch').val()).toLowerCase(), sub = $('#nFilter').val(), subs = {};
      notes.forEach(function (n) { subs[n.subject] = 1; });
      $('#nFilter').html('<option value="">All subjects</option>' + Object.keys(subs).map(function (s) { return '<option' + (s === sub ? ' selected' : '') + '>' + FD.esc(s) + '</option>'; }).join(''));
      $('#subjList').html(Object.keys(subs).map(function (s) { return '<option value="' + FD.esc(s) + '">'; }).join(''));
      var L = notes.filter(function (n) { return (!sub || n.subject === sub) && (!q || (n.title + n.text).toLowerCase().indexOf(q) > -1); });
      $('#nList').html(L.length ? L.map(function (n) {
        return '<div class="col-md-6"><div class="panel h-100"><div class="d-flex justify-content-between"><span class="badge bg-primary">' + FD.esc(n.subject) + '</span><small class="text-muted">' + n.date + '</small></div><h3 class="mt-2">' + FD.esc(n.title) + '</h3><p class="note-text">' + FD.esc(n.text) + '</p><button class="btn btn-ghost btn-sm me-1 n-edit" data-id="' + n.id + '">Edit</button><button class="btn btn-outline-danger btn-sm n-del" data-id="' + n.id + '">Delete</button></div></div>';
      }).join('') : '<p class="text-muted">No notes found. Add your first note.</p>');
    }
    $('#noteForm').on('submit', function (e) {
      e.preventDefault(); $(this).addClass('was-validated'); if (!this.checkValidity()) return;
      var o = { title: $.trim($('#nTitle').val()), subject: $.trim($('#nSubject').val()) || 'General', text: $.trim($('#nText').val()), date: today };
      if (editId) { notes.forEach(function (n) { if (n.id === editId) $.extend(n, o); }); } else { o.id = Date.now(); notes.unshift(o); }
      FD.set('fd_notes', notes); editId = null; this.reset(); $(this).removeClass('was-validated'); $('#nSave').text('Save note'); $('#nCancel').addClass('d-none'); nrender();
    });
    $('#nList').on('click', '.n-edit', function () {
      var id = $(this).data('id'); notes.forEach(function (n) { if (n.id === id) { $('#nTitle').val(n.title); $('#nSubject').val(n.subject); $('#nText').val(n.text); } });
      editId = id; $('#nSave').text('Update note'); $('#nCancel').removeClass('d-none'); $('#nTitle').trigger('focus'); window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    $('#nCancel').on('click', function () { editId = null; $('#noteForm')[0].reset(); $('#nSave').text('Save note'); $(this).addClass('d-none'); });
    $('#nList').on('click', '.n-del', function () { var id = $(this).data('id'); if (confirm('Delete this note?')) { notes = notes.filter(function (n) { return n.id !== id; }); FD.set('fd_notes', notes); nrender(); } });
    $('#nSearch,#nFilter').on('input change', nrender); nrender();
  }
});
