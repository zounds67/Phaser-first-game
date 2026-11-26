// touch-buttons.js: buttons on the screen, for playing on a phone or tablet (Game Builder Lab, 2026-11-26). Written
// for you, like phaser.min.js. index.html loads it before game.js, and has a place for the game (game) and for the
// buttons (pad-left and pad-right). ◀ and ▶ go on the left, and your own buttons on the right. Each button presses a
// key your game already reads (with createCursorKeys or addKey), so nothing else in your game changes.
//
//   touchButtons({ Jump: 'up', Fire: 'space', Charge: 'shift' });    in create: up to three buttons, the biggest first
//
// The buttons show on a touch screen, and with Phone view in the Lab. index.html's style puts them beside the game
// when the phone is sideways (landscape), and under it when it's upright (portrait).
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

  // Pressing a button presses its key in every running scene, the way Phaser does for a real key, so isDown and
  // JustDown work as they do with the keyboard.
  function press(code, down) {
    const event = { keyCode: code, timeStamp: performance.now(), altKey: false, ctrlKey: false, shiftKey: false, metaKey: false, location: 0 };
    for (const game of games.length ? games : window.__labGame ? [window.__labGame] : []) {
      for (const scene of game.scene ? game.scene.getScenes(true) : []) {
        const key = scene.input && scene.input.keyboard && scene.input.keyboard.keys[code];
        if (key) down ? key.onDown(event) : key.onUp(event);
      }
    }
  }

  // Which finger is on which button. A finger can slide from one button to the next on the same side (◀ to ▶)
  // without lifting, and a button stays down while any finger is on it.
  const held = new Map();
  const isHeld = button => [...held.values()].includes(button);
  function down(button) { button.classList.add('down'); press(Number(button.dataset.code), true); }
  function up(button) { if (isHeld(button)) return; button.classList.remove('down'); press(Number(button.dataset.code), false); }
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
      if (!was) return;
      const under = document.elementFromPoint(e.clientX, e.clientY), now = under && under.closest('.touch-button');
      if (now && now !== was && pad.contains(now)) { held.set(e.pointerId, now); up(was); down(now); }
    });
    const lift = e => { const button = held.get(e.pointerId); if (!button) return; held.delete(e.pointerId); up(button); };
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

  function button(label, key, kind) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'touch-button ' + kind;
    b.textContent = label;
    b.dataset.key = key;
    b.dataset.code = String(codeOf(key));
    return b;
  }

  window.touchButtons = function (buttons) {
    const left = document.getElementById('pad-left'), right = document.getElementById('pad-right');
    if (!left || !right) throw new Error('touchButtons needs the places for the buttons in index.html: pad-left and pad-right.');
    if (!buttons || typeof buttons !== 'object' || Array.isArray(buttons)) throw new Error("touchButtons needs { } with your buttons inside, like touchButtons({ Jump: 'up' }).");
    const mine = Object.entries(buttons);
    if (mine.length < 1 || mine.length > 3) throw new Error('touchButtons has room for 1 to 3 buttons on the right, and you gave it ' + mine.length + '.');
    for (const [label, key] of mine) {
      if (codeOf(key) === null) throw new Error("The button " + label + " presses '" + key + "', and that isn't a key touchButtons knows. Use 'up', 'space', 'shift', 'enter', or a letter like 'B'.");
    }
    left.replaceChildren(button('◀', 'left', 'arrow'), button('▶', 'right', 'arrow'));
    right.replaceChildren(...mine.map(([label, key], i) => button(label, key, 'round b' + (i + 1))));
    listen(left);
    listen(right);
    document.body.classList.add('touch-ready');
    refit();
  };
})();
