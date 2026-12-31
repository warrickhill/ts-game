import assert from 'node:assert/strict';
import test from 'node:test';

process.env.SDL_VIDEODRIVER = 'dummy';

test('draws to a canvas and presents it to the window', async () => {
  const { Game } = await import('../dist/index.js');
  const game = new Game({ width: 32, height: 24, title: 'Test' });
  try {
    game.context.fillStyle = '#ff0000';
    game.context.fillRect(0, 0, 10, 10);
    assert.deepEqual([...game.context.getImageData(5, 5, 1, 1).data], [255, 0, 0, 255]);
    game.present();
  } finally {
    game.close();
  }
});

test('tracks keyboard and mouse state and clears held input on blur', async () => {
  const { default: sdl } = await import('@kmamal/sdl');
  const { Game } = await import('../dist/index.js');
  const game = new Game({ width: 32, height: 24 });
  const window = sdl.video.windows.at(-1);
  try {
    const key = { key: 'left', scancode: 80, shift: false, ctrl: false, alt: false, super: false, altgr: false, capslock: false, numlock: false };
    window.emit('keyDown', { type: 'keyDown', ...key, repeat: false });
    window.emit('mouseButtonDown', { type: 'mouseButtonDown', button: 1, x: 4, y: 7, touch: false, pen: false });
    assert.equal(game.isKeyDown('left'), true);
    assert.equal(game.isMouseButtonDown(1), true);
    assert.deepEqual(game.mouse, { x: 4, y: 7 });
    window.emit('keyUp', { type: 'keyUp', ...key });
    assert.equal(game.isKeyDown('left'), false);
    window.emit('blur', { type: 'blur' });
    assert.equal(game.isMouseButtonDown(1), false);
  } finally {
    game.close();
  }
});

test('runs frames with elapsed seconds and stops when closed', async () => {
  const { Game } = await import('../dist/index.js');
  const game = new Game({ width: 32, height: 24, fps: 60 });
  const deltas = [];
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      game.close();
      reject(new Error('game loop did not run'));
    }, 1000);
    game.run((dt) => {
      deltas.push(dt);
      if (deltas.length === 2) {
        game.close();
        clearTimeout(timeout);
        resolve();
      }
    });
  });
  assert.equal(deltas[0], 0);
  assert.ok(deltas[1] > 0 && deltas[1] < 1);
  assert.throws(() => game.run(() => {}), /closed/i);
});

test('a frame error stops the loop and is not swallowed', async () => {
  const { Game } = await import('../dist/index.js');
  const game = new Game({ width: 32, height: 24 });
  try {
    assert.throws(() => game.run(() => { throw new Error('frame failed'); }), /frame failed/);
    game.run(() => game.stop());
  } finally {
    game.close();
  }
});

test('rejects invalid window dimensions and frame rates', async () => {
  const { Game } = await import('../dist/index.js');
  assert.throws(() => new Game({ width: 0, height: 20 }), /width/i);
  assert.throws(() => new Game({ width: 20, height: 20, fps: 0 }), /fps/i);
});

test('demo displays FPS from frame time, including the first frame', async () => {
  const { Game } = await import('../dist/index.js');
  const originalRun = Game.prototype.run;
  const readouts = [];
  Game.prototype.run = function (frame) {
    const fillText = this.context.fillText.bind(this.context);
    this.context.fillText = (text, ...args) => {
      if (text.startsWith('FPS:')) readouts.push(text);
      return fillText(text, ...args);
    };
    try {
      frame(0);
      frame(0.02);
    } finally {
      this.close();
    }
  };
  try {
    await import('../dist/demo/index.js');
    assert.deepEqual(readouts, ['FPS: --', 'FPS: 50']);
  } finally {
    Game.prototype.run = originalRun;
  }
});
