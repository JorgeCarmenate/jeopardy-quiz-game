/* Screens: setup, board, clue overlay, round end, winner. */
(function () {
  var G = window.G;
  var el = G.el, clear = G.clear;
  var app = document.getElementById('app');
  var overlay = document.getElementById('overlay');
  var COLORS = ['#e63946', '#2a9d8f', '#f4a261', '#8e6cff', '#3aa0ff', '#ff6fb5'];

  var board = G.loadBoard();
  var setup = { teams: ['Team 1', 'Team 2', 'Team 3'], message: '' };
  var mode = 'setup'; // setup | game | editor

  /* ---------- fullscreen (Safari needs the webkit prefix) ---------- */
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function toggleFullscreen() {
    var root = document.documentElement;
    try {
      if (fsElement()) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else {
        var req = root.requestFullscreen || root.webkitRequestFullscreen;
        if (req) req.call(root);
      }
    } catch (e) { /* fullscreen is optional */ }
  }

  function toggleMute(btn) {
    var m = G.sfx.toggleMute();
    if (btn) btn.textContent = m ? '🔇 Sound off' : '🔊 Sound on';
  }

  function money(n) { return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US'); }

  /* ---------- setup ---------- */
  function showSetup() {
    mode = 'setup';
    stopSnippet();
    overlay.className = 'overlay hidden';
    clear(overlay);
    clear(app);
    var wrap = el('div', { className: 'screen-scroll' });
    var panel = el('div', { className: 'panel setup' });
    panel.appendChild(el('h1', { text: board.title }));
    panel.appendChild(el('p', { className: 'muted', text: board.rounds.length + ' round(s) loaded. Add 2–6 teams and start.' }));

    var list = el('div', { className: 'team-list' });
    setup.teams.forEach(function (name, i) {
      var inp = el('input', { type: 'text', value: name, maxlength: '24', 'aria-label': 'Team ' + (i + 1) + ' name' });
      inp.oninput = function () { setup.teams[i] = inp.value; };
      list.appendChild(el('div', { className: 'team-row' }, [
        el('span', { className: 'swatch', style: 'background:' + COLORS[i % COLORS.length] }),
        inp,
        el('button', {
          className: 'btn small danger', text: '✕', disabled: setup.teams.length <= 2,
          onclick: function () { setup.teams.splice(i, 1); showSetup(); }
        })
      ]));
    });
    panel.appendChild(list);
    panel.appendChild(el('button', {
      className: 'btn small', text: '+ Add team', disabled: setup.teams.length >= 6,
      onclick: function () { setup.teams.push('Team ' + (setup.teams.length + 1)); showSetup(); }
    }));

    panel.appendChild(el('button', { className: 'btn primary big', text: 'Start game', onclick: startGame }));

    var file = el('input', { type: 'file', accept: '.json,application/json', className: 'hidden' });
    file.onchange = function () {
      if (!file.files || !file.files[0]) return;
      G.importBoard(file.files[0], function (err, d) {
        if (err) { setup.message = 'Import failed: ' + err; } else {
          board = d; G.saveBoard(board); setup.message = 'Board imported.';
        }
        showSetup();
      });
    };
    panel.appendChild(el('div', { className: 'row tools' }, [
      el('button', { className: 'btn', text: 'Edit board', onclick: openEditor }),
      el('button', { className: 'btn', text: 'Import JSON', onclick: function () { file.click(); } }),
      el('button', { className: 'btn', text: 'Export JSON', onclick: function () { G.exportBoard(board); } }),
      el('button', {
        className: 'btn', text: 'Reset to sample',
        onclick: function () { board = G.resetBoard(); setup.message = 'Sample board restored.'; showSetup(); }
      }),
      file
    ]));
    panel.appendChild(el('div', { className: 'row tools' }, [
      el('button', { className: 'btn', text: '⛶ Fullscreen (F)', onclick: toggleFullscreen }),
      el('button', { className: 'btn', text: G.sfx.isMuted() ? '🔇 Sound off' : '🔊 Sound on', onclick: function (e) { toggleMute(e.currentTarget); } })
    ]));
    if (setup.message) panel.appendChild(el('p', { className: 'notice', text: setup.message }));
    panel.appendChild(el('p', { className: 'muted small', text: 'During play — Space: reveal / continue · C: correct · X: wrong · S: no answer · 1–6: pick team · P: play song · F: fullscreen · M: mute · Esc: cancel clue' }));
    wrap.appendChild(panel);
    app.appendChild(wrap);
  }

  function openEditor() {
    mode = 'editor';
    clear(app);
    G.openEditor(app, board, function (d) {
      if (d) { board = d; G.saveBoard(board); setup.message = 'Board saved.'; }
      showSetup();
    });
  }

  function startGame() {
    var teams = setup.teams.map(function (n, i) {
      return { name: n.trim() || 'Team ' + (i + 1), color: COLORS[i % COLORS.length] };
    });
    imgCache = {};
    G.newGame(board, teams);
    mode = 'game';
    G.sfx.play('round');
    render();
  }

  /* ---------- game ---------- */
  function render() {
    if (mode !== 'game') return;
    var s = G.state;
    if (s.finished) { showEnd(); return; }
    renderBoard();
    renderOverlay();
  }

  function renderBoard() {
    var s = G.state, r = G.currentRound();
    clear(app);
    var muteBtn = el('button', { className: 'btn small', text: G.sfx.isMuted() ? '🔇 Sound off' : '🔊 Sound on', onclick: function (e) { toggleMute(e.currentTarget); } });
    app.appendChild(el('header', { className: 'topbar' }, [
      el('div', { className: 'title', text: s.title }),
      el('div', { className: 'roundname', text: r.name }),
      el('div', { className: 'controls' }, [
        el('button', { className: 'btn small', text: '↶ Undo clue', disabled: !s.history.length, onclick: function () { G.undo(); render(); } }),
        muteBtn,
        el('button', { className: 'btn small', text: '⛶ Fullscreen', onclick: toggleFullscreen }),
        el('button', { className: 'btn small', text: 'Menu', onclick: function () { if (window.confirm('End this game and return to setup?')) showSetup(); } })
      ])
    ]));

    var rows = 0;
    r.categories.forEach(function (c) { rows = Math.max(rows, c.clues.length); });
    var grid = el('div', { className: 'board' });
    grid.style.gridTemplateColumns = 'repeat(' + r.categories.length + ', minmax(0, 1fr))';
    grid.style.gridTemplateRows = 'auto repeat(' + rows + ', minmax(0, 1fr))';
    r.categories.forEach(function (c) { grid.appendChild(el('div', { className: 'cat', text: c.name })); });
    for (var i = 0; i < rows; i++) {
      for (var c = 0; c < r.categories.length; c++) {
        var q = r.categories[c].clues[i];
        if (!q) { grid.appendChild(el('div', { className: 'tile empty' })); continue; }
        (function (c, i, q) {
          grid.appendChild(el('button', {
            className: 'tile' + (q.used ? ' used' : ''),
            text: q.used ? '' : money(q.value),
            disabled: q.used,
            'aria-label': r.categories[c].name + ' ' + q.value,
            onclick: function () { G.sfx.play('pick'); G.pick(c, i); if (G.state.cur && G.state.cur.dd) G.sfx.play('dd'); render(); }
          }));
        })(c, i, q);
      }
    }
    app.appendChild(grid);

    var bar = el('footer', { className: 'scorebar' });
    s.teams.forEach(function (t, ti) {
      bar.appendChild(el('div', {
        className: 'team' + (ti === s.active ? ' active' : '') + (t.score < 0 ? ' neg' : ''),
        style: 'border-top-color:' + t.color
      }, [
        el('button', { className: 'team-main', onclick: function () { G.setActive(ti); render(); }, title: 'Give this team control of the board' }, [
          el('span', { className: 'tname', text: t.name }),
          el('span', { className: 'tscore', text: money(t.score) })
        ]),
        el('div', { className: 'adj' }, [
          el('button', { className: 'btn tiny', text: '−100', onclick: function () { G.adjust(ti, -100); render(); } }),
          el('button', { className: 'btn tiny', text: '+100', onclick: function () { G.adjust(ti, 100); render(); } })
        ])
      ]));
    });
    app.appendChild(bar);
  }

  /* Optional clue picture; a broken link is hidden rather than shown as a broken icon. */
  var imgCache = {};
  function imageError(url) {
    return el('div', { className: 'img-error', text: 'Image could not be loaded (' + url + '). The link must point directly to the image or GIF file.' });
  }
  function appendImage(box, url) {
    if (!url) return;
    var img = imgCache[url];
    if (!img) {
      img = imgCache[url] = el('img', { className: 'clue-img', src: url, alt: '' });
      img.onerror = function () {
        img.failed = true;
        if (img.parentNode) img.parentNode.replaceChild(imageError(url), img);
      };
    }
    box.appendChild(img.failed ? imageError(url) : img);
  }

  /* ---------- song snippets: one hidden, persistent YouTube player (render() rebuilds the overlay) ---------- */
  var yt = { player: null, ready: false, loading: false, queue: null };

  /* Looks up the message box at call time: render() replaces the overlay after every click. */
  function audioFailed(code) {
    var msg = overlay.querySelector('.audio-msg');
    if (!msg) return;
    msg.textContent = window.location.protocol === 'file:' || code === 153
      ? 'YouTube will not play when this page is opened as a file. Serve it over http (e.g. run "python -m http.server" in this folder and open http://localhost:8000).'
      : 'Song could not be played (no internet, or the video blocks embedding). Try another upload.';
  }
  document.body.appendChild(el('div', { className: 'yt-host', 'aria-hidden': 'true' }, [el('div', { id: 'yt-player' })]));

  /* Runs fn(player) once the YouTube API is ready; fn may be null to just preload. */
  function withPlayer(fn) {
    if (yt.ready) { if (fn) fn(yt.player); return; }
    if (fn) yt.queue = fn;
    if (yt.loading) return;
    yt.loading = true;
    window.onYouTubeIframeAPIReady = function () {
      yt.player = new window.YT.Player('yt-player', {
        width: '200', height: '200',
        playerVars: { playsinline: 1, controls: 0, disablekb: 1 },
        events: {
          onReady: function () { yt.ready = true; var f = yt.queue; yt.queue = null; if (f) f(yt.player); },
          onError: function (e) { audioFailed(e && e.data); }
        }
      });
    };
    var sc = document.createElement('script');
    sc.src = 'https://www.youtube.com/iframe_api';
    sc.onerror = function () { yt.loading = false; audioFailed(); };
    document.head.appendChild(sc);
  }

  function stopSnippet() {
    yt.queue = null;
    if (yt.ready) { try { yt.player.stopVideo(); } catch (e) { /* ignore */ } }
  }

  function playAudio(src) {
    var msg = overlay.querySelector('.audio-msg');
    if (msg) msg.textContent = '';
    var start = src.start || 0;
    withPlayer(function (p) {
      p.loadVideoById({ videoId: G.youtubeId(src.audio), startSeconds: start, endSeconds: start + (src.duration || 15) });
    });
    if (window.location.protocol === 'file:') audioFailed();
  }

  /* The clue or final question whose song button is currently on screen, or null. */
  function audioSource() {
    var s = G.state;
    if (s.final) return s.final.phase === 'clue' && s.finalQ.audio ? s.finalQ : null;
    if (s.pending === 'roundEnd' || !s.cur || s.cur.phase === 'wager') return null;
    var q = G.currentRound().categories[s.cur.c].clues[s.cur.i];
    return q.audio ? q : null;
  }

  function appendAudio(box, q) {
    if (!q.audio) return;
    box.appendChild(el('div', { className: 'row actions' }, [
      el('button', { className: 'btn big', text: '▶ Play song (P)', onclick: function () { playAudio(q); } })
    ]));
    box.appendChild(el('div', { className: 'img-error audio-msg' }));
    withPlayer(null);
  }

  function sizeClass(text) {
    var n = text.length;
    return n > 160 ? 'xs' : n > 90 ? 'sm' : n > 45 ? 'md' : 'lg';
  }

  function renderOverlay() {
    var s = G.state, cur = s.cur;
    clear(overlay);
    if (!audioSource()) stopSnippet();
    if (s.final) { renderFinal(); return; }
    if (s.pending === 'roundEnd') { renderRoundEnd(); return; }
    if (!cur) { overlay.className = 'overlay hidden'; return; }
    overlay.className = 'overlay';

    var cat = G.currentRound().categories[cur.c];
    var q = cat.clues[cur.i];
    var box = el('div', { className: 'clue-box' + (cur.dd ? ' dd' : '') });
    box.appendChild(el('div', { className: 'clue-head' }, [
      el('span', { text: cat.name }),
      el('span', { className: 'gold', text: cur.dd ? 'GAMBLING TIME' : money(q.value) })
    ]));

    if (cur.phase === 'wager') {
      var t = s.teams[s.active];
      var max = G.maxWager(s.active);
      var inp = el('input', { type: 'number', min: '0', max: String(max), value: String(Math.min(max, 1000)), className: 'wager-input', 'aria-label': 'Wager' });
      var err = el('div', { className: 'error' });
      var lock = function () {
        var w = parseInt(inp.value, 10);
        if (!G.setWager(w)) { err.textContent = 'Enter a wager from 0 to ' + money(max) + '.'; return; }
        render();
      };
      inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); lock(); } };
      box.appendChild(el('div', { className: 'wager' }, [
        el('div', { className: 'who', text: t.name + ', place your wager' }),
        el('div', { className: 'muted', text: 'Current score ' + money(t.score) + ' · maximum wager ' + money(max) }),
        inp, err,
        el('div', { className: 'row actions' }, [
          el('button', { className: 'btn primary big', text: 'Lock in wager', onclick: lock }),
          el('button', { className: 'btn', text: 'Cancel', onclick: cancel })
        ])
      ]));
      overlay.appendChild(box);
      setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) { /* ignore */ } }, 0);
      return;
    }

    appendImage(box, q.image);
    appendAudio(box, q);
    box.appendChild(el('div', { className: 'clue-text ' + sizeClass(q.clue), text: q.clue }));
    box.appendChild(el('div', { className: 'answer' + (cur.revealed ? '' : ' hidden-answer'), text: cur.revealed ? q.answer : 'Answer hidden' }));

    var status;
    if (cur.phase === 'done') {
      status = cur.result === 'correct' ? s.teams[cur.responder].name + ' got it!' : 'Nobody scored.';
    } else if (cur.dd) {
      status = s.teams[cur.responder].name + ' is answering for ' + money(cur.wager);
    } else {
      status = s.teams[cur.responder].name + ' is answering' + (cur.tried.length ? ' (another try)' : '');
    }
    box.appendChild(el('div', { className: 'status', text: status }));

    if (cur.phase === 'clue') {
      if (!cur.dd) {
        var chips = el('div', { className: 'chips' });
        s.teams.forEach(function (t, ti) {
          chips.appendChild(el('button', {
            className: 'chip' + (ti === cur.responder ? ' sel' : ''),
            style: 'border-color:' + t.color,
            text: (ti + 1) + '. ' + t.name,
            onclick: function () { G.setResponder(ti); render(); }
          }));
        });
        box.appendChild(chips);
      }
      box.appendChild(el('div', { className: 'row actions' }, [
        el('button', { className: 'btn good big', text: '✓ Correct (C)', onclick: function () { mark(true); } }),
        el('button', { className: 'btn bad big', text: '✗ Wrong (X)', onclick: function () { mark(false); } }),
        el('button', { className: 'btn', text: cur.revealed ? 'Answer shown' : 'Reveal answer (Space)', disabled: cur.revealed, onclick: reveal }),
        el('button', { className: 'btn', text: 'No answer (S)', onclick: skip }),
        el('button', { className: 'btn', text: 'Cancel clue (Esc)', onclick: cancel })
      ]));
    } else {
      box.appendChild(el('div', { className: 'row actions' }, [
        el('button', { className: 'btn primary big', text: 'Back to board (Space)', onclick: closeClue })
      ]));
    }
    overlay.appendChild(box);
  }

  function renderRoundEnd() {
    var s = G.state;
    var last = s.round + 1 >= s.rounds.length;
    overlay.className = 'overlay';
    var box = el('div', { className: 'clue-box inter' });
    box.appendChild(el('h2', { text: G.currentRound().name + ' complete' }));
    var list = el('ol', { className: 'standings' });
    G.standings().forEach(function (t) {
      list.appendChild(el('li', {}, [
        el('span', { text: t.rank + '. ' + t.name }),
        el('span', { className: 'gold', text: money(t.score) })
      ]));
    });
    box.appendChild(list);
    box.appendChild(el('div', { className: 'row actions' }, [
      el('button', {
        className: 'btn primary big', text: last ? (s.finalQ ? 'Final question (Space)' : 'See final results (Space)') : 'Start ' + s.rounds[s.round + 1].name + ' (Space)',
        onclick: advance
      })
    ]));
    overlay.appendChild(box);
  }

  function renderFinal() {
    var s = G.state, f = s.final, q = s.finalQ;
    overlay.className = 'overlay';
    var box = el('div', { className: 'clue-box dd' });
    box.appendChild(el('div', { className: 'clue-head' }, [
      el('span', { text: q.category }),
      el('span', { className: 'gold', text: 'FINAL QUESTION' })
    ]));

    if (f.phase === 'wager') {
      var inputs = [];
      var err = el('div', { className: 'error' });
      var rows = el('div', { className: 'final-wagers' });
      s.teams.forEach(function (t, ti) {
        var max = G.maxWager(ti);
        var inp = el('input', { type: 'number', min: '0', max: String(max), value: String(f.wagers[ti]), 'aria-label': t.name + ' wager' });
        inputs.push(inp);
        rows.appendChild(el('div', { className: 'final-row', style: 'border-left-color:' + t.color }, [
          el('span', { className: 'fname', text: t.name }),
          el('span', { className: 'muted', text: money(t.score) + ' · max ' + money(max) }),
          inp
        ]));
      });
      var lock = function () {
        var w = inputs.map(function (i) { return i.value === '' ? NaN : parseInt(i.value, 10); });
        if (!G.setFinalWagers(w)) { err.textContent = 'Each wager must be a whole number from 0 up to that team\'s maximum.'; return; }
        G.sfx.play('dd');
        render();
      };
      box.appendChild(el('div', { className: 'wager' }, [
        el('div', { className: 'who', text: 'Place your final wagers' }),
        el('div', { className: 'muted', text: 'Each team may wager up to its score (positive or negative) or $1,000, whichever is larger.' }),
        rows, err,
        el('div', { className: 'row actions' }, [el('button', { className: 'btn primary big', text: 'Lock in wagers', onclick: lock })])
      ]));
      overlay.appendChild(box);
      return;
    }

    appendImage(box, q.image);
    appendAudio(box, q);
    box.appendChild(el('div', { className: 'clue-text ' + sizeClass(q.clue), text: q.clue }));
    box.appendChild(el('div', { className: 'answer' + (f.revealed ? '' : ' hidden-answer'), text: f.revealed ? q.answer : 'Answer hidden' }));
    var marks = el('div', { className: 'final-wagers' });
    s.teams.forEach(function (t, ti) {
      var r = f.results[ti];
      marks.appendChild(el('div', { className: 'final-row', style: 'border-left-color:' + t.color }, [
        el('span', { className: 'fname', text: t.name }),
        el('span', { className: 'muted', text: 'wagered ' + money(f.wagers[ti]) }),
        el('button', { className: 'btn small' + (r === true ? ' good' : ''), text: '✓ Correct', onclick: function () { G.finalMark(ti, true); render(); } }),
        el('button', { className: 'btn small' + (r === false ? ' bad' : ''), text: '✗ Wrong', onclick: function () { G.finalMark(ti, false); render(); } })
      ]));
    });
    box.appendChild(marks);
    box.appendChild(el('div', { className: 'row actions' }, [
      el('button', { className: 'btn', text: f.revealed ? 'Answer shown' : 'Reveal answer (Space)', disabled: f.revealed, onclick: finalReveal }),
      el('button', { className: 'btn primary big', text: 'Finish game', disabled: !G.finalReady(), onclick: finishFinal })
    ]));
    overlay.appendChild(box);
  }

  function finalReveal() { G.finalReveal(); G.sfx.play('reveal'); render(); }
  function finishFinal() { G.finishFinal(); G.sfx.play('win'); render(); }

  function mark(correct) {
    var res = G.mark(correct);
    if (res === 'correct') G.sfx.play('correct'); else if (res) G.sfx.play('wrong');
    render();
  }
  function reveal() { G.reveal(); G.sfx.play('reveal'); render(); }
  function skip() { G.skip(); render(); }
  function cancel() { G.cancelClue(); render(); }
  function closeClue() { G.close(); if (G.state.pending) G.sfx.play('round'); render(); }
  function advance() { G.advanceRound(); if (G.state.finished) G.sfx.play('win'); else G.sfx.play('round'); render(); }

  /* ---------- winner ---------- */
  function showEnd() {
    stopSnippet();
    overlay.className = 'overlay hidden';
    clear(overlay);
    clear(app);
    var st = G.standings();
    var top = st.filter(function (t) { return t.rank === 1; });
    var wrap = el('div', { className: 'screen-scroll end' });
    var conf = el('div', { className: 'confetti', 'aria-hidden': 'true' });
    for (var i = 0; i < 70; i++) {
      var p = el('i');
      p.style.left = Math.random() * 100 + '%';
      p.style.background = COLORS[i % COLORS.length];
      p.style.animationDelay = (Math.random() * 3).toFixed(2) + 's';
      p.style.animationDuration = (3 + Math.random() * 3).toFixed(2) + 's';
      conf.appendChild(p);
    }
    wrap.appendChild(conf);
    var panel = el('div', { className: 'panel' });
    panel.appendChild(el('h1', { text: top.length > 1 ? "It's a tie!" : top[0].name + ' wins!' }));
    if (top.length > 1) panel.appendChild(el('p', { className: 'gold big-text', text: top.map(function (t) { return t.name; }).join(' & ') }));
    var list = el('ol', { className: 'standings' });
    st.forEach(function (t) {
      list.appendChild(el('li', { style: 'border-left-color:' + t.color }, [
        el('span', { text: t.rank + '. ' + t.name }),
        el('span', { className: 'gold', text: money(t.score) })
      ]));
    });
    panel.appendChild(list);
    panel.appendChild(el('div', { className: 'row actions' }, [
      el('button', { className: 'btn primary big', text: 'Play again', onclick: showSetup })
    ]));
    wrap.appendChild(panel);
    app.appendChild(wrap);
  }

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'f') { toggleFullscreen(); return; }
    if (k === 'm') { G.sfx.toggleMute(); if (mode === 'game') render(); else if (mode === 'setup') showSetup(); return; }
    if (mode !== 'game' || G.state.finished) return;
    var s = G.state, cur = s.cur;

    if (k === 'p') { var src = audioSource(); if (src) playAudio(src); return; }
    if (s.final) {
      if (k === ' ' && s.final.phase === 'clue' && !s.final.revealed) { e.preventDefault(); finalReveal(); }
      return;
    }
    if (s.pending === 'roundEnd') {
      if (k === ' ' || k === 'Enter') { e.preventDefault(); advance(); }
      return;
    }
    if (!cur) {
      if (k >= '1' && k <= '6' && +k <= s.teams.length) { G.setActive(+k - 1); render(); }
      return;
    }
    if (cur.phase === 'clue') {
      if (k === 'c') mark(true);
      else if (k === 'x') mark(false);
      else if (k === 's') skip();
      else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (!cur.revealed) reveal(); }
      else if (k >= '1' && k <= '6' && +k <= s.teams.length) { G.setResponder(+k - 1); render(); }
      else if (k === 'Escape') cancel();
    } else if (cur.phase === 'done') {
      if (k === ' ' || k === 'Enter') { e.preventDefault(); closeClue(); }
    } else if (cur.phase === 'wager' && k === 'Escape') cancel();
  });

  showSetup();
})();
