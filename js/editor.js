/* DOM helper, board storage, JSON import/export and the in-page board editor. */
(function () {
  var G = window.G = window.G || {};
  var STORE_KEY = 'quizboard.board.v1';

  /* el('div', {className:'x', text:'hi', onclick:fn}, [children]) */
  G.el = function (tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (k === 'text') e.textContent = v;
        else if (k.indexOf('on') === 0) e[k] = v;
        else if (k === 'className' || k === 'value' || k === 'checked' || k === 'disabled') e[k] = v;
        else e.setAttribute(k, v);
      });
    }
    (kids || []).forEach(function (kid) {
      if (kid == null) return;
      e.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
    });
    return e;
  };
  G.clear = function (node) { while (node.firstChild) node.removeChild(node.firstChild); };

  /* ---- storage (localStorage can throw in private mode; always optional) ---- */
  G.loadBoard = function () {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (!G.validate(d)) return G.normalize(d);
      }
    } catch (e) { /* fall through to sample */ }
    return G.normalize(window.SAMPLE_GAME);
  };
  G.saveBoard = function (d) {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) { /* ignore */ }
  };
  G.resetBoard = function () {
    try { window.localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
    return G.normalize(window.SAMPLE_GAME);
  };

  /* ---- JSON import / export ---- */
  G.exportBoard = function (d) {
    var blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'quiz-board.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  };

  /* cb(errorString|null, normalizedBoard|null) */
  G.importBoard = function (file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var d;
      try { d = JSON.parse(String(reader.result)); } catch (e) { return cb('That file is not valid JSON.', null); }
      var err = G.validate(d);
      if (err) return cb(err, null);
      cb(null, G.normalize(d));
    };
    reader.onerror = function () { cb('Could not read that file.', null); };
    reader.readAsText(file);
  };

  /* ---- editor ---- */
  /* G.openEditor(container, board, onDone(newBoardOrNull)) */
  G.openEditor = function (root, board, onDone) {
    var el = G.el;
    var work = G.clone(board);
    var errBox = el('div', { className: 'error' });

    function field(label, value, onInput, wide) {
      var inp = el('input', { type: 'text', value: value, className: wide ? 'wide' : '' });
      inp.oninput = function () { onInput(inp.value); };
      return el('label', { className: 'field' }, [el('span', { text: label }), inp]);
    }

    /* Link box plus a thumbnail so a bad link is obvious while editing. */
    function imageField(obj, placeholder) {
      var inp = el('input', { type: 'text', placeholder: placeholder, value: obj.image || '', className: 'img' });
      var prev = el('span', { className: 'img-prev' });
      function show() {
        G.clear(prev);
        var u = inp.value.trim();
        if (!u) return;
        var im = el('img', { src: u, alt: '' });
        im.onerror = function () {
          G.clear(prev);
          prev.appendChild(el('span', { className: 'error', text: '✗ Link does not load. Use a direct link to the image/GIF file.' }));
        };
        prev.appendChild(im);
      }
      inp.oninput = function () { obj.image = inp.value; };
      inp.onchange = show;
      show();
      return el('div', { className: 'img-field' }, [inp, prev]);
    }

    /* Optional song snippet: YouTube link, start second, length in seconds. */
    function audioField(obj) {
      var inp = el('input', { type: 'text', placeholder: 'Song snippet: YouTube link (optional)', value: obj.audio || '', className: 'img' });
      var st = el('input', { type: 'number', min: '0', value: String(obj.start || 0), className: 'val', title: 'Start at (seconds)', 'aria-label': 'Start at (seconds)' });
      var dur = el('input', { type: 'number', min: '1', value: String(obj.duration || 15), className: 'val', title: 'Play for (seconds)', 'aria-label': 'Play for (seconds)' });
      var hint = el('span', { className: 'error' });
      inp.oninput = function () { obj.audio = inp.value; };
      inp.onchange = function () { hint.textContent = inp.value.trim() && !G.youtubeId(inp.value) ? '✗ Not a YouTube link.' : ''; };
      st.oninput = function () { obj.start = Math.max(0, Number(st.value) || 0); };
      dur.oninput = function () { obj.duration = Math.max(1, Number(dur.value) || 15); };
      return el('div', { className: 'img-field' }, [inp, el('span', { className: 'muted', text: 'start' }), st, el('span', { className: 'muted', text: 'secs' }), dur, hint]);
    }

    function render() {
      var old = root.querySelector('.screen-scroll');
      var top = old ? old.scrollTop : 0;
      G.clear(root);
      var wrap = el('div', { className: 'screen-scroll' });
      var page = el('div', { className: 'panel editor' });
      page.appendChild(el('h2', { text: 'Board editor' }));
      page.appendChild(field('Game title', work.title, function (v) { work.title = v; }, true));

      work.rounds.forEach(function (r, ri) {
        var rb = el('section', { className: 'round-block' });
        var head = el('div', { className: 'row edit-head' });
        head.appendChild(field('Round name', r.name, function (v) { r.name = v; }));
        var ddIn = el('input', { type: 'number', min: '0', max: '5', value: String(r.dailyDoubles) });
        ddIn.oninput = function () { r.dailyDoubles = Math.max(0, parseInt(ddIn.value, 10) || 0); };
        head.appendChild(el('label', { className: 'field' }, [el('span', { text: 'Gambling Time tiles' }), ddIn]));
        head.appendChild(el('button', {
          className: 'btn small danger', text: 'Delete round', disabled: work.rounds.length < 2,
          onclick: function () { work.rounds.splice(ri, 1); render(); }
        }));
        rb.appendChild(head);

        r.categories.forEach(function (cat, ci) {
          var cb = el('div', { className: 'cat-block' });
          var ch = el('div', { className: 'row edit-head' });
          ch.appendChild(field('Category', cat.name, function (v) { cat.name = v; }));
          ch.appendChild(el('button', {
            className: 'btn small danger', text: 'Delete category', disabled: r.categories.length < 2,
            onclick: function () { r.categories.splice(ci, 1); render(); }
          }));
          cb.appendChild(ch);

          cat.clues.forEach(function (q, qi) {
            var row = el('div', { className: 'clue-row' });
            var val = el('input', { type: 'number', value: String(q.value), className: 'val' });
            val.oninput = function () { q.value = Number(val.value) || 0; };
            var clueIn = el('textarea', { rows: '2', placeholder: 'Clue', className: 'txt' });
            clueIn.value = q.clue;
            clueIn.oninput = function () { q.clue = clueIn.value; };
            var ansIn = el('input', { type: 'text', placeholder: 'Answer', value: q.answer, className: 'ans' });
            ansIn.oninput = function () { q.answer = ansIn.value; };
            row.appendChild(val);
            row.appendChild(clueIn);
            row.appendChild(ansIn);
            row.appendChild(el('button', {
              className: 'btn small danger', text: '✕', disabled: cat.clues.length < 2,
              onclick: function () { cat.clues.splice(qi, 1); render(); }
            }));
            row.appendChild(imageField(q, 'Image/GIF link (optional) — direct link to the file, or a relative path like images/map.png'));
            row.appendChild(audioField(q));
            cb.appendChild(row);
          });
          cb.appendChild(el('button', {
            className: 'btn small', text: '+ Question', disabled: cat.clues.length >= 10,
            onclick: function () {
              var last = cat.clues[cat.clues.length - 1];
              var step = cat.clues.length > 1 ? last.value - cat.clues[cat.clues.length - 2].value : 200;
              cat.clues.push({ value: last.value + (step || 200), clue: '', answer: '' });
              render();
            }
          }));
          rb.appendChild(cb);
        });
        rb.appendChild(el('button', {
          className: 'btn small', text: '+ Category', disabled: r.categories.length >= 8,
          onclick: function () {
            var n = r.categories[0].clues.length;
            var clues = [];
            for (var k = 0; k < n; k++) clues.push({ value: r.categories[0].clues[k].value, clue: '', answer: '' });
            r.categories.push({ name: 'New category', clues: clues });
            render();
          }
        }));
        page.appendChild(rb);
      });

      page.appendChild(el('button', {
        className: 'btn', text: '+ Add round',
        onclick: function () {
          var copy = G.clone(work.rounds[work.rounds.length - 1]);
          copy.name = 'Round ' + (work.rounds.length + 1);
          copy.categories.forEach(function (c) {
            c.clues.forEach(function (q) { q.clue = ''; q.answer = ''; });
          });
          work.rounds.push(copy);
          render();
        }
      }));

      var fin = el('section', { className: 'round-block' });
      fin.appendChild(el('h3', { text: 'Final question' }));
      if (work.final) {
        var f = work.final;
        var fClue = el('textarea', { rows: '2', placeholder: 'Clue', className: 'txt' });
        fClue.value = f.clue;
        fClue.oninput = function () { f.clue = fClue.value; };
        var fAns = el('input', { type: 'text', placeholder: 'Answer', value: f.answer, className: 'ans' });
        fAns.oninput = function () { f.answer = fAns.value; };
        fin.appendChild(el('div', { className: 'row edit-head' }, [
          field('Category', f.category, function (v) { f.category = v; }),
          el('button', { className: 'btn small danger', text: 'Remove final question', onclick: function () { delete work.final; render(); } })
        ]));
        fin.appendChild(el('div', { className: 'clue-row' }, [fClue, fAns, imageField(f, 'Image/GIF link (optional)'), audioField(f)]));
      } else {
        fin.appendChild(el('button', {
          className: 'btn small', text: '+ Add final question',
          onclick: function () { work.final = { category: 'Final Question', clue: '', answer: '', image: '' }; render(); }
        }));
      }
      page.appendChild(fin);

      page.appendChild(errBox);
      page.appendChild(el('div', { className: 'row actions' }, [
        el('button', {
          className: 'btn primary', text: 'Save board',
          onclick: function () {
            var err = G.validate(work);
            if (err) { errBox.textContent = err; return; }
            onDone(G.normalize(work));
          }
        }),
        el('button', { className: 'btn', text: 'Cancel', onclick: function () { onDone(null); } })
      ]));
      wrap.appendChild(page);
      root.appendChild(wrap);
      wrap.scrollTop = top;
    }
    render();
  };
})();
