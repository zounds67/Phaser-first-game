// touch-buttons.js: buttons on the screen, for playing on a phone or tablet (Game Builder Lab, 2026-11-26). Written
// for you, like phaser.min.js. index.html loads it before game.js, and has a place for the game (game) and for the
// buttons (pad-left and pad-right). ◀ and ▶ go on the left, and your own buttons on the right. Each button presses a
// key your game already reads (with createCursorKeys or addKey), so nothing else in your game changes.
//
//   touchButtons({ Jump: 'up', Fire: 'space', Charge: 'shift' });    in create: up to three big buttons, the biggest first
//   smallButtons({ Sky: 'B', Costume: 'C', Ground: 'G' });           up to three small ones on the left, above ◀ ▶
//
// There's always a small ↻ to start again, and when the game stops (he's hit), tapping it plays again. The buttons
// show on a touch screen, and with Phone view in the Lab. index.html's style puts them beside the game when the phone
// is sideways (landscape), and under it when it's upright (portrait).
(function () {
  'use strict';
  // The keys a button can press: the arrows, space, shift and enter, and any letter or digit, like 'B' or 'c'.
  const NAMED = { left: 37, up: 38, right: 39, down: 40, space: 32, shift: 16, enter: 13 };
  const codeOf = name => {
    const n = String(name).toLowerCase();
    if (Object.prototype.hasOwnProperty.call(NAMED, n)) return NAMED[n];
    return /^[a-z0-9]$/.test(n) ? n.toUpperCase().charCodeAt(0) : null;
  };

  // A game started after this file goes in the place index.html keeps for it, and fits the space the buttons leave.
  const games = [];
  if (window.Phaser && window.Phaser.Game) {
    const RealGame = window.Phaser.Game;
    const TouchGame = function (config) {
      if (!new.target) throw new TypeError("Class constructor Game cannot be invoked without 'new'");
      if (config && typeof config === 'object') {
        if (!config.parent && document.getElementById('game')) config.parent = 'game';
        if (!config.scale) config.scale = { mode: window.Phaser.Scale.FIT, autoCenter: window.Phaser.Scale.CENTER_BOTH };
      }
      const game = new RealGame(config);
      games.push(game);
      return game;
    };
    TouchGame.prototype = RealGame.prototype;
    window.Phaser.Game = TouchGame;
  }
  const running = () => games.length ? games : window.__labGame ? [window.__labGame] : [];
  const scenes = () => running().flatMap(game => game.scene ? game.scene.getScenes(true) : []);

  // Pressing a button presses its key in every running scene, the way Phaser does for a real key, so isDown and
  // JustDown work as they do with the keyboard.
  function press(code, down) {
    const event = { keyCode: code, timeStamp: performance.now(), altKey: false, ctrlKey: false, shiftKey: false, metaKey: false, location: 0 };
    for (const scene of scenes()) {
      const key = scene.input && scene.input.keyboard && scene.input.keyboard.keys[code];
      if (key) down ? key.onDown(event) : key.onUp(event);
    }
  }
  // Starting again: in the Lab, as R does; on its own page (GitHub Pages), the page loads again, a fresh game.
  function again() { if (typeof window.__labRestart === 'function') window.__labRestart(); else location.reload(); }

  // Which finger is on which button, and a button stays down while any finger is on it. A finger can slide from ◀ to
  // ▶, or between the big buttons, without lifting; the small ones don't slide, so a thumb on ◀ can't press Sky by
  // mistake. ↻ starts again when the finger lifts on it.
  const held = new Map();
  const isHeld = button => [...held.values()].includes(button);
  function down(button) { button.classList.add('down'); if (button.dataset.code) press(Number(button.dataset.code), true); }
  function up(button) { if (isHeld(button)) return; button.classList.remove('down'); if (button.dataset.code) press(Number(button.dataset.code), false); }
  function listen(pad) {
    if (pad.dataset.listening) return;
    pad.dataset.listening = 'yes';
    pad.addEventListener('pointerdown', e => {
      const button = e.target.closest('.touch-button');
      if (!button) return;
      e.preventDefault();
      // Keep hearing this finger even when it slides off the button (a finger the browser can't capture still works).
      try { pad.setPointerCapture(e.pointerId); } catch (err) { /* not capturable: still works on the button */ }
      held.set(e.pointerId, button);
      down(button);
    });
    pad.addEventListener('pointermove', e => {
      const was = held.get(e.pointerId);
      if (!was || !was.dataset.group) return;
      const under = document.elementFromPoint(e.clientX, e.clientY), now = under && under.closest('.touch-button');
      if (now && now !== was && now.dataset.group === was.dataset.group) { held.set(e.pointerId, now); up(was); down(now); }
    });
    const lift = e => {
      const button = held.get(e.pointerId);
      if (!button) return;
      held.delete(e.pointerId);
      up(button);
      if (e.type === 'pointerup' && button.dataset.action === 'again') again();
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, lift);
    pad.addEventListener('contextmenu', e => e.preventDefault());
  }
  // Whenever the game's place changes size (the phone turned, the buttons appeared, Phone view in the Lab), the game
  // fits it again. Phaser has to be told to measure the place first: on its own it can keep the old size.
  const fit = () => { for (const game of games) if (game.isBooted && game.canvas && game.scale) { game.scale.getParentBounds(); game.scale.refresh(); } };
  const refit = () => { for (const wait of [0, 60, 300]) setTimeout(fit, wait); };
  window.addEventListener('resize', refit);
  window.addEventListener('orientationchange', refit);
  if (window.screen && screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', refit);
  const place = document.getElementById('game');
  if (place && window.ResizeObserver) new ResizeObserver(refit).observe(place);
  // Leaving the page lets go of every button, so the dude doesn't keep running.
  window.addEventListener('blur', () => { for (const [id, button] of held) { held.delete(id); up(button); } });

  // When the game stops (hitBomb pauses the physics: he's hit), "Tap to play again" covers it, and a tap starts again.
  let tapAgain = null;
  setInterval(() => {
    if (!tapAgain) return;
    const over = document.body.classList.contains('touch-ready') && scenes().some(s => s.physics && s.physics.world && s.physics.world.isPaused);
    tapAgain.hidden = !over;
  }, 300);

  function button(label, key, kind, group) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'touch-button ' + kind;
    b.textContent = label;
    if (key) { b.dataset.key = key; b.dataset.code = String(codeOf(key)); }
    if (group) b.dataset.group = group;
    return b;
  }
  function check(buttons, what, most) {
    if (!buttons || typeof buttons !== 'object' || Array.isArray(buttons)) throw new Error(what + " needs { } with your buttons inside, like " + what + "({ Jump: 'up' }).");
    const mine = Object.entries(buttons);
    if (mine.length < 1 || mine.length > most) throw new Error(what + ' has room for 1 to ' + most + ' buttons, and you gave it ' + mine.length + '.');
    for (const [label, key] of mine) {
      if (codeOf(key) === null) throw new Error("The button " + label + " presses '" + key + "', and that isn't a key " + what + " knows. Use 'up', 'space', 'shift', 'enter', or a letter like 'B'.");
    }
    return mine;
  }
  // The left side: the small buttons (two rows of two, ↻ last), then ◀ and ▶ under them, their size unchanged.
  function leftSide() {
    const left = document.getElementById('pad-left'), right = document.getElementById('pad-right');
    if (!left || !right) throw new Error('The buttons need their places in index.html: pad-left and pad-right.');
    if (!left.querySelector('.arrows')) {
      const small = document.createElement('div'), arrows = document.createElement('div');
      small.className = 'small-buttons';
      arrows.className = 'arrows';
      small.append(Object.assign(button('↻', null, 'small', null), { title: 'Start again' }));
      small.lastChild.dataset.action = 'again';
      arrows.append(button('◀', 'left', 'arrow', 'arrows'), button('▶', 'right', 'arrow', 'arrows'));
      left.replaceChildren(small, arrows);
      listen(left);
      listen(right);
    }
    if (!tapAgain && place) {
      tapAgain = document.createElement('button');
      tapAgain.type = 'button';
      tapAgain.className = 'tap-again';
      tapAgain.textContent = 'Tap to play again';
      tapAgain.hidden = true;
      tapAgain.addEventListener('click', again);
      place.append(tapAgain);
    }
    document.body.classList.add('touch-ready');
    refit();
    return { left, right };
  }

  window.touchButtons = function (buttons) {
    const mine = check(buttons, 'touchButtons', 3), { right } = leftSide();
    right.replaceChildren(...mine.map(([label, key], i) => button(label, key, 'round b' + (i + 1), 'right')));
  };
  window.smallButtons = function (buttons) {
    const mine = check(buttons, 'smallButtons', 3), { left } = leftSide(), small = left.querySelector('.small-buttons');
    small.replaceChildren(...mine.map(([label, key]) => button(label, key, 'small', null)), small.lastChild);
  };
})();
