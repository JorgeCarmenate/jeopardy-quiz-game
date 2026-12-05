/* Game state and rules. No DOM access here. */
(function () {
  var G = window.G = window.G || {};
  var MAX_HISTORY = 50;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  G.clone = clone;

  /* Video id from a YouTube link (watch, youtu.be, embed, shorts), or null. */
  G.youtubeId = function (url) {
    var m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(String(url || ''));
    return m ? m[1] : null;
  };

  /* Optional song snippet: "audio" (YouTube link), "start" and "duration" in seconds. */
  function audioError(q) {
    if (q.audio != null && typeof q.audio !== 'string') return '"audio" must be a link (text).';
    if (q.audio && !G.youtubeId(q.audio)) return '"audio" must be a YouTube link.';
    if (q.start != null && (typeof q.start !== 'number' || !isFinite(q.start) || q.start < 0)) return '"start" must be a number of seconds.';
    if (q.duration != null && (typeof q.duration !== 'number' || !isFinite(q.duration) || q.duration <= 0)) return '"duration" must be more than 0 seconds.';
    return null;
  }

  /* Normalized song fields; empty when there is no audio link. */
  function audioFields(q) {
    var a = q.audio ? String(q.audio).trim() : '';
    return a ? { audio: a, start: q.start || 0, duration: q.duration || 15 } : { audio: '' };
  }

  function withAudio(out, src) {
    var a = audioFields(src);
    Object.keys(a).forEach(function (k) { out[k] = a[k]; });
    return out;
  }

  /* Returns an error string, or null if the board is usable. */
  G.validate = function (d) {
    if (!d || typeof d !== 'object') return 'Board must be a JSON object.';
    if (!Array.isArray(d.rounds) || !d.rounds.length) return 'Board needs at least one round.';
    for (var r = 0; r < d.rounds.length; r++) {
      var rd = d.rounds[r];
      var rl = 'Round ' + (r + 1);
      if (!rd || !Array.isArray(rd.categories) || !rd.categories.length) return rl + ' needs at least one category.';
      if (rd.categories.length > 8) return rl + ' has more than 8 categories.';
      for (var c = 0; c < rd.categories.length; c++) {
        var cat = rd.categories[c];
        var cl = rl + ', category ' + (c + 1);
        if (!cat || !Array.isArray(cat.clues) || !cat.clues.length) return cl + ' needs at least one clue.';
        if (cat.clues.length > 10) return cl + ' has more than 10 clues.';
        for (var i = 0; i < cat.clues.length; i++) {
          var q = cat.clues[i];
          var ql = cl + ', clue ' + (i + 1);
          if (!q || typeof q !== 'object') return ql + ' is invalid.';
          if (typeof q.value !== 'number' || !isFinite(q.value)) return ql + ' needs a numeric "value".';
          if (typeof q.clue !== 'string' || !q.clue.trim()) return ql + ' needs "clue" text.';
          if (typeof q.answer !== 'string') return ql + ' needs "answer" text.';
          if (q.image != null && typeof q.image !== 'string') return ql + ' "image" must be a link (text).';
          var ae = audioError(q);
          if (ae) return ql + ' ' + ae;
        }
      }
    }
    if (d.final != null) {
      if (typeof d.final !== 'object') return 'Final question is invalid.';
      if (typeof d.final.clue !== 'string' || !d.final.clue.trim()) return 'Final question needs "clue" text.';
      if (typeof d.final.answer !== 'string') return 'Final question needs "answer" text.';
      var fe = audioError(d.final);
      if (fe) return 'Final question ' + fe;
    }
    return null;
  };

  /* Returns a clean copy containing only the known fields. Call validate() first. */
  G.normalize = function (d) {
    var out = {
      title: String(d.title || 'Bootleg Jeopardy'),
      rounds: d.rounds.map(function (r, ri) {
        var dd = parseInt(r.dailyDoubles, 10);
        if (isNaN(dd)) dd = ri === 0 ? 1 : 2;
        return {
          name: String(r.name || 'Round ' + (ri + 1)),
          dailyDoubles: Math.max(0, dd),
          categories: r.categories.map(function (c) {
            return {
              name: String(c.name || ''),
              clues: c.clues.map(function (q) {
                return withAudio({ value: q.value, clue: q.clue, answer: q.answer, image: q.image ? String(q.image).trim() : '' }, q);
              })
            };
          })
        };
      })
    };
    if (d.final) {
      out.final = withAudio({ category: String(d.final.category || 'Final Question'), clue: d.final.clue, answer: d.final.answer, image: d.final.image ? String(d.final.image).trim() : '' }, d.final);
    }
    return out;
  };

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* Gambling Time tiles (dailyDoubles per round) go on random tiles. */
  function placeDailyDoubles(round) {
    var pool = [];
    round.categories.forEach(function (cat) {
      cat.clues.forEach(function (q) {
        q.used = false;
        q.dailyDouble = false;
        pool.push(q);
      });
    });
    shuffle(pool);
    for (var n = 0; n < round.dailyDoubles && pool.length; n++) pool.pop().dailyDouble = true;
  }

  G.state = null;

  G.newGame = function (data, teams) {
    var s = {
      title: data.title,
      rounds: clone(data.rounds),
      teams: teams.map(function (t) { return { name: t.name, color: t.color, score: 0 }; }),
      round: 0,
      active: Math.floor(Math.random() * teams.length),
      cur: null,
      pending: null,
      finalQ: data.final ? clone(data.final) : null,
      final: null,
      finished: false,
      history: []
    };
    s.rounds.forEach(placeDailyDoubles);
    G.state = s;
  };

  function snapshot() {
    var s = G.state;
    var h = s.history;
    s.history = [];
    h.push(JSON.stringify(s));
    s.history = h;
    if (h.length > MAX_HISTORY) h.shift();
  }

  G.undo = function () {
    var s = G.state;
    if (!s.history.length) return false;
    var h = s.history;
    var prev = JSON.parse(h.pop());
    prev.history = h;
    G.state = prev;
    return true;
  };

  G.currentRound = function () { return G.state.rounds[G.state.round]; };

  /* Wager cap for Daily Doubles and the final question: the team's score (positive or negative) or 1000, whichever is larger. */
  G.maxWager = function (team) {
    return Math.max(Math.abs(G.state.teams[team].score), 1000);
  };

  G.pick = function (c, i) {
    var s = G.state;
    var q = G.currentRound().categories[c].clues[i];
    if (s.cur || q.used) return;
    snapshot();
    s.cur = {
      c: c, i: i, dd: !!q.dailyDouble, value: q.value, wager: 0,
      phase: q.dailyDouble ? 'wager' : 'clue',
      revealed: false, tried: [], responder: s.active, result: null
    };
  };

  G.setWager = function (w) {
    var c = G.state.cur;
    if (!c || c.phase !== 'wager') return false;
    if (typeof w !== 'number' || isNaN(w) || w < 0 || w > G.maxWager(G.state.active)) return false;
    c.wager = Math.floor(w);
    c.phase = 'clue';
    return true;
  };

  G.reveal = function () {
    var c = G.state.cur;
    if (c && c.phase === 'clue') c.revealed = true;
  };

  G.setResponder = function (t) {
    var c = G.state.cur;
    if (!c || c.phase !== 'clue' || c.dd) return;
    c.responder = t;
  };

  /* Returns 'correct', 'wrong' (clue stays open; any team, including the same one, may answer again)
     or 'none' (Daily Double missed). Other clues end on a correct answer or "No answer". */
  G.mark = function (correct) {
    var s = G.state, c = s.cur;
    if (!c || c.phase !== 'clue') return null;
    var amount = c.dd ? c.wager : c.value;
    var team = s.teams[c.responder];
    if (correct) {
      team.score += amount;
      s.active = c.responder;
      c.result = 'correct';
      c.phase = 'done';
      c.revealed = true;
      return 'correct';
    }
    team.score -= amount;
    c.tried.push(c.responder);
    if (c.dd) {
      c.result = 'none';
      c.phase = 'done';
      c.revealed = true;
      return 'none';
    }
    c.responder = (c.responder + 1) % s.teams.length;
    return 'wrong';
  };

  G.skip = function () {
    var c = G.state.cur;
    if (!c || c.phase !== 'clue') return;
    c.result = 'none';
    c.phase = 'done';
    c.revealed = true;
  };

  G.cancelClue = function () { return G.undo(); };

  G.roundComplete = function () {
    return G.currentRound().categories.every(function (cat) {
      return cat.clues.every(function (q) { return q.used; });
    });
  };

  /* Close the finished clue. Sets pending='roundEnd' when the board is cleared. */
  G.close = function () {
    var s = G.state, c = s.cur;
    if (!c || c.phase !== 'done') return;
    G.currentRound().categories[c.c].clues[c.i].used = true;
    s.cur = null;
    if (G.roundComplete()) s.pending = 'roundEnd';
  };

  G.advanceRound = function () {
    var s = G.state;
    s.pending = null;
    if (s.round + 1 < s.rounds.length) s.round++;
    else if (s.finalQ) s.final = { phase: 'wager', wagers: s.teams.map(function () { return 0; }), results: s.teams.map(function () { return null; }), revealed: false };
    else s.finished = true;
  };

  /* Returns false if any wager is out of range. */
  G.setFinalWagers = function (wagers) {
    var f = G.state.final;
    if (!f || f.phase !== 'wager') return false;
    for (var t = 0; t < wagers.length; t++) {
      var w = wagers[t];
      if (typeof w !== 'number' || isNaN(w) || w < 0 || w > G.maxWager(t)) return false;
    }
    f.wagers = wagers.map(Math.floor);
    f.phase = 'clue';
    return true;
  };

  G.finalReveal = function () {
    var f = G.state.final;
    if (f && f.phase === 'clue') f.revealed = true;
  };

  G.finalMark = function (t, correct) {
    var f = G.state.final;
    if (f && f.phase === 'clue') f.results[t] = correct;
  };

  G.finalReady = function () {
    var f = G.state.final;
    return !!f && f.results.every(function (r) { return r !== null; });
  };

  /* Apply wagers (+ if correct, - if wrong) and end the game. */
  G.finishFinal = function () {
    var s = G.state, f = s.final;
    if (!G.finalReady()) return;
    s.teams.forEach(function (t, i) { t.score += f.results[i] ? f.wagers[i] : -f.wagers[i]; });
    s.final = null;
    s.finished = true;
  };

  G.adjust = function (t, delta) { G.state.teams[t].score += delta; };

  G.setActive = function (t) { G.state.active = t; };

  /* Teams sorted by score, with a shared rank for ties. */
  G.standings = function () {
    var list = G.state.teams.map(function (t, i) { return { idx: i, name: t.name, color: t.color, score: t.score }; });
    list.sort(function (a, b) { return b.score - a.score; });
    list.forEach(function (t, i) { t.rank = i > 0 && list[i - 1].score === t.score ? list[i - 1].rank : i + 1; });
    return list;
  };
})();
