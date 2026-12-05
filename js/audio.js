/* Synthesized sound effects (Web Audio). No audio files. */
(function () {
  var G = window.G = window.G || {};
  var ctx = null;
  var muted = false;

  function ensure() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { ctx = new C(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, vol) {
    var c = ensure();
    if (!c) return;
    var t = c.currentTime + start;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  var sounds = {
    pick: function () { tone(520, 0, 0.12, 'triangle'); tone(780, 0.08, 0.18, 'triangle'); },
    reveal: function () { tone(660, 0, 0.15, 'sine', 0.18); },
    correct: function () { tone(523, 0, 0.14, 'triangle'); tone(659, 0.12, 0.14, 'triangle'); tone(784, 0.24, 0.3, 'triangle'); },
    wrong: function () { tone(180, 0, 0.35, 'sawtooth', 0.15); tone(140, 0.18, 0.4, 'sawtooth', 0.15); },
    dd: function () {
      [392, 523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.11, 0.25, 'square', 0.1); });
    },
    round: function () {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.15, 0.35, 'triangle', 0.2); });
    },
    win: function () {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.16, 0.4, 'triangle', 0.2); });
    }
  };

  G.sfx = {
    play: function (name) {
      if (muted || !sounds[name]) return;
      try { sounds[name](); } catch (e) { /* audio is optional */ }
    },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; }
  };
})();
