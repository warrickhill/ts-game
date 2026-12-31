import { Game } from 'ts-game';

const game = new Game({ width: 640, height: 480, title: 'TS Game demo' });
let x = 300;
let y = 220;

game.run((dt) => {
  if (game.isKeyDown('escape')) {
    game.close();
    return;
  }

  const speed = 220 * dt;
  x += (Number(game.isKeyDown('right')) - Number(game.isKeyDown('left'))) * speed;
  y += (Number(game.isKeyDown('down')) - Number(game.isKeyDown('up'))) * speed;
  x = Math.max(0, Math.min(game.width - 40, x));
  y = Math.max(0, Math.min(game.height - 40, y));

  const ctx = game.context;
  ctx.fillStyle = '#172033';
  ctx.fillRect(0, 0, game.width, game.height);
  ctx.fillStyle = '#65d4b0';
  ctx.fillRect(x, y, 40, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText('Arrow keys to move | Esc to quit', 20, 32);
  ctx.fillText(`FPS: ${dt > 0 ? Math.round(1 / dt) : '--'}`, 20, 60);
});
