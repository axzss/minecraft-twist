// Everything the eye sees: the sky and its slow clouds, the block tiles with their shades, the
// shards' glow, the walker (hung from a ceiling when the drift is up), the aimed cell, the HUD
// (shards, drift meter, clock, hotbar) and the title, pause, win and lost cards.
import { BLOCKS, HOTBAR, SHARD, TURF } from './blocks.js';
import { PLAYER, SHARDS_TOTAL, SKY, TILE, VIEW, WALKER } from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { cellNoise } from './random.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** mm:ss for the HUD. */
export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Slow clouds behind the island, in world pixels, fixed for every visit. */
const CLOUDS = [
  { x: 120, y: 90, r: 110, a: 0.05 },
  { x: 620, y: 40, r: 150, a: 0.04 },
  { x: 1180, y: 130, r: 130, a: 0.055 },
  { x: 1720, y: 60, r: 170, a: 0.04 },
  { x: 2280, y: 110, r: 120, a: 0.05 },
];

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, SKY[0]);
  sky.addColorStop(0.45, SKY[1]);
  sky.addColorStop(0.75, SKY[2]);
  sky.addColorStop(1, SKY[3]);

  function drawSky(game, shakeX, shakeY) {
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const span = game.world.width * TILE;
    for (const cloud of CLOUDS) {
      const x = ((((cloud.x - game.camera.x * 0.3) % span) + span) % span) - 200 + shakeX * 0.4;
      g.fillStyle = `rgba(150, 200, 235, ${cloud.a})`;
      g.beginPath();
      g.ellipse(x, cloud.y + shakeY * 0.4, cloud.r, cloud.r * 0.34, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawTiles(game) {
    const { world, camera } = game;
    const x0 = Math.floor(camera.x / TILE);
    const y0 = Math.floor(camera.y / TILE);
    const cols = Math.ceil(VIEW.width / TILE) + 1;
    const rows = Math.ceil(VIEW.height / TILE) + 1;
    for (let y = y0; y <= y0 + rows; y += 1) {
      for (let x = x0; x <= x0 + cols; x += 1) {
        const id = world.get(x, y);
        if (id === 0) continue;
        const sx = Math.round(x * TILE - camera.x);
        const sy = Math.round(y * TILE - camera.y);
        if (id === SHARD) {
          drawShard(sx, sy, game.run.time, x, y);
          continue;
        }
        const block = BLOCKS[id];
        const shade = block.shades[Math.floor(cellNoise(x, y) * block.shades.length) % block.shades.length];
        g.fillStyle = shade;
        g.fillRect(sx, sy, TILE, TILE);
        // A darker seam under and right of every tile gives the rock its block grain.
        g.fillStyle = 'rgba(0, 0, 0, 0.16)';
        g.fillRect(sx, sy + TILE - 2, TILE, 2);
        g.fillRect(sx + TILE - 2, sy, 2, TILE);
        if (id === TURF) {
          g.fillStyle = 'rgba(190, 255, 220, 0.16)';
          g.fillRect(sx, sy, TILE, 3);
        }
        if (cellNoise(x + 7, y + 3) > 0.72) {
          g.fillStyle = 'rgba(255, 255, 255, 0.07)';
          g.fillRect(sx + 5, sy + 6, 4, 4);
          g.fillStyle = 'rgba(0, 0, 0, 0.10)';
          g.fillRect(sx + TILE - 11, sy + TILE - 12, 5, 4);
        }
      }
    }
  }

  /** A shard: a glowing diamond, breathing in and out. */
  function drawShard(sx, sy, time, x, y) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + cellNoise(x, y) * 6);
    const cx = sx + TILE / 2;
    const cy = sy + TILE / 2;
    const glow = g.createRadialGradient(cx, cy, 2, cx, cy, TILE * 1.5);
    glow.addColorStop(0, `rgba(110, 240, 255, ${0.34 + pulse * 0.22})`);
    glow.addColorStop(1, 'rgba(110, 240, 255, 0)');
    g.fillStyle = glow;
    g.fillRect(sx - TILE, sy - TILE, TILE * 3, TILE * 3);
    const r = 9 + pulse * 2;
    g.fillStyle = '#d8fbff';
    g.beginPath();
    g.moveTo(cx, cy - r);
    g.lineTo(cx + r * 0.72, cy);
    g.lineTo(cx, cy + r);
    g.lineTo(cx - r * 0.72, cy);
    g.closePath();
    g.fill();
    g.fillStyle = '#2ec8e6';
    g.beginPath();
    g.moveTo(cx, cy - r * 0.5);
    g.lineTo(cx + r * 0.34, cy);
    g.lineTo(cx, cy + r * 0.5);
    g.lineTo(cx - r * 0.34, cy);
    g.closePath();
    g.fill();
  }

  function drawWalker(game) {
    const { body } = game.player;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const px = body.x * TILE - game.camera.x;
    const py = body.y * TILE - game.camera.y;
    const step = body.grounded ? Math.sin(game.run.time * 14) * (Math.abs(body.vx) > 0.1 ? 2.4 : 0) : 0.8;

    g.save();
    g.translate(px + w / 2, py + h / 2);
    if (body.dir < 0) g.scale(1, -1);
    g.translate(-w / 2, -h / 2);

    // Pack and coat.
    g.fillStyle = WALKER.pack;
    g.fillRect(body.facing > 0 ? -5 : w - 3, 6, 8, h * 0.52);
    g.fillStyle = WALKER.coat;
    g.fillRect(2, 8, w - 4, h * 0.56);
    g.fillStyle = WALKER.coatDark;
    g.fillRect(2, h * 0.62, w - 4, 5);
    // Legs, swinging as the walker moves.
    g.fillStyle = WALKER.coatDark;
    g.fillRect(4, h - 12 + step, 5, 12);
    g.fillRect(w - 9, h - 12 - step, 5, 12);
    // Head and visor.
    g.fillStyle = WALKER.skin;
    g.fillRect(4, 1, w - 8, 10);
    g.fillStyle = '#20303f';
    g.fillRect(body.facing > 0 ? w - 9 : 5, 4, 5, 4);
    // The lamp: a small warm glow at the shoulder.
    g.fillStyle = WALKER.lamp;
    g.fillRect(body.facing > 0 ? w - 4 : -1, 12, 4, 5);
    g.restore();
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    const reachable = game.player.reaches(cell.x, cell.y);
    g.strokeStyle = reachable ? 'rgba(170, 245, 255, 0.95)' : 'rgba(255, 255, 255, 0.22)';
    g.lineWidth = 2;
    g.setLineDash([6, 4]);
    g.strokeRect(cell.x * TILE - game.camera.x + 1, cell.y * TILE - game.camera.y + 1, TILE - 2, TILE - 2);
    g.setLineDash([]);
  }

  function drawHud(game, best) {
    const { run, drift } = game;
    // A soft band behind the top row so white type reads over any rock.
    const band = g.createLinearGradient(0, 0, 0, 88);
    band.addColorStop(0, 'rgba(4, 9, 16, 0.55)');
    band.addColorStop(1, 'rgba(4, 9, 16, 0)');
    g.fillStyle = band;
    g.fillRect(0, 0, VIEW.width, 88);

    // Shards gathered, as pips beside a count.
    g.textAlign = 'left';
    g.font = `bold 13px ${FONT}`;
    g.fillStyle = 'rgba(196, 226, 236, 0.75)';
    g.fillText('SHARDS', 24, 30);
    g.font = `bold 26px ${FONT}`;
    g.fillStyle = '#ffffff';
    g.fillText(`${run.shards} / ${SHARDS_TOTAL}`, 24, 58);
    for (let i = 0; i < SHARDS_TOTAL; i += 1) {
      const cx = 122 + i * 20;
      const cy = 40;
      g.fillStyle = i < run.shards ? '#66e6ff' : 'rgba(255, 255, 255, 0.16)';
      g.beginPath();
      g.moveTo(cx, cy - 7);
      g.lineTo(cx + 5, cy);
      g.lineTo(cx, cy + 7);
      g.lineTo(cx - 5, cy);
      g.closePath();
      g.fill();
    }

    // The clock and the best time.
    g.textAlign = 'right';
    g.font = `bold 13px ${FONT}`;
    g.fillStyle = 'rgba(196, 226, 236, 0.75)';
    g.fillText('TIME', VIEW.width - 24, 30);
    g.font = `bold 26px ${FONT}`;
    g.fillStyle = '#ffffff';
    g.fillText(formatTime(run.time), VIEW.width - 24, 58);
    if (best > 0) {
      g.font = `13px ${FONT}`;
      g.fillStyle = 'rgba(196, 226, 236, 0.6)';
      g.fillText(`best ${formatTime(best)}`, VIEW.width - 24, 78);
    }

    // The drift meter: which way gravity pulls now, and how long it holds.
    const midX = VIEW.width / 2;
    const warn = drift.remaining() <= 4 && drift.state.turns >= 0 ? drift.warning : false;
    const pulse = 0.55 + 0.45 * Math.sin(run.time * 12);
    g.textAlign = 'center';
    g.font = `bold 15px ${FONT}`;
    g.fillStyle = warn ? `rgba(255, ${140 + pulse * 90}, 90, 1)` : 'rgba(219, 240, 250, 0.9)';
    const arrow = drift.state.dir > 0 ? '↓' : '↑';
    const word = drift.state.dir > 0 ? 'DRIFT PULLS DOWN' : 'DRIFT LIFTS UP';
    g.fillText(`${arrow}  ${word}`, midX, 26);
    const barW = 260;
    const barX = midX - barW / 2;
    g.fillStyle = 'rgba(255, 255, 255, 0.16)';
    g.fillRect(barX, 34, barW, 6);
    g.fillStyle = warn ? `rgba(255, ${120 + pulse * 100}, 80, 1)` : '#66e6ff';
    g.fillRect(barX, 34, barW * Math.min(1, drift.remaining() / 12), 6);
    if (warn) {
      g.font = `bold 17px ${FONT}`;
      g.fillStyle = `rgba(255, ${150 + pulse * 80}, 120, 1)`;
      g.fillText(`TURNS IN ${drift.remaining().toFixed(1)}s — ${drift.state.dir > 0 ? 'FALL UP' : 'FALL DOWN'}`, midX, 66);
    }

    drawHotbar(game);

    // Controls, small, along the bottom left.
    g.textAlign = 'left';
    g.font = `13px ${FONT}`;
    g.fillStyle = 'rgba(214, 236, 245, 0.55)';
    g.fillText('A / D walk   W jump   left click mine   right click set   1-3 block   P pause', 24, VIEW.height - 18);

    if (run.message && run.messageFor > 0) {
      g.textAlign = 'center';
      g.font = `bold 22px ${FONT}`;
      g.fillStyle = `rgba(255, 255, 255, ${Math.min(1, run.messageFor)})`;
      g.fillText(run.message, midX, 118);
    }
  }

  function drawHotbar(game) {
    const { run } = game;
    const size = 58;
    const gap = 10;
    const total = HOTBAR.length * size + (HOTBAR.length - 1) * gap;
    const y = VIEW.height - 96;
    HOTBAR.forEach((id, i) => {
      const x = VIEW.width / 2 - total / 2 + i * (size + gap);
      const chosen = i === run.slot;
      g.fillStyle = chosen ? 'rgba(20, 40, 54, 0.92)' : 'rgba(8, 16, 24, 0.72)';
      g.fillRect(x, y, size, size);
      g.fillStyle = BLOCKS[id].shades[2];
      g.fillRect(x + 12, y + 10, 34, 34);
      g.fillStyle = 'rgba(0, 0, 0, 0.22)';
      g.fillRect(x + 12, y + 40, 34, 4);
      g.strokeStyle = chosen ? '#7fe9ff' : 'rgba(255, 255, 255, 0.18)';
      g.lineWidth = chosen ? 3 : 2;
      g.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
      g.textAlign = 'left';
      g.font = `bold 11px ${FONT}`;
      g.fillStyle = 'rgba(255, 255, 255, 0.7)';
      g.fillText(String(i + 1), x + 6, y + 16);
      g.textAlign = 'right';
      g.font = `bold 14px ${FONT}`;
      g.fillStyle = run.pack[id] > 0 ? '#ffffff' : 'rgba(255, 120, 120, 0.9)';
      g.fillText(String(run.pack[id] ?? 0), x + size - 8, y + size - 8);
    });
  }

  function card(lines) {
    g.fillStyle = 'rgba(4, 8, 15, 0.72)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.textAlign = 'center';
    for (const line of lines) {
      g.font = `${line.bold ? 'bold ' : ''}${line.size}px ${FONT}`;
      g.fillStyle = line.color ?? '#eef6fb';
      g.fillText(line.text, line.x ?? VIEW.width / 2, line.y);
    }
  }

  /** Paint one frame of `game`; `mouse` is the aim in view pixels, `best` the best time kept. */
  function draw(game, mouse, best) {
    const { run } = game;
    const shake = run.shake > 0 ? Math.sin(run.time * 90) * run.shake * 7 : 0;
    const shakeX = shake;
    const shakeY = Math.cos(run.time * 71) * run.shake * 5;

    g.save();
    g.translate(shakeX, shakeY);
    drawSky(game, shakeX, shakeY);
    drawTiles(game);
    drawWalker(game);
    g.restore();

    if (run.mode === MODE_PLAY) {
      drawAim(game, mouse);
      drawHud(game, best);
    } else if (run.mode === MODE_TITLE) {
      card([
        { text: 'UPDRIFT', size: 92, bold: true, y: 178, color: '#ffe9a8' },
        { text: 'an island in the sky, where gravity is a tide', size: 24, y: 222, color: 'rgba(210, 234, 244, 0.85)' },
        { text: 'Gather the 8 shards buried in the rock and the hanging islands.', size: 20, y: 292 },
        { text: 'Every 12 seconds the drift turns: you fall up. Build a roof, or ride it.', size: 20, y: 324, color: '#7fe9ff' },
        { text: 'Mine the roof above your head to climb. Step into the open sky and you are gone.', size: 20, y: 356 },
        { text: 'A / D walk    W jump    left click mine    right click set    1-3 block', size: 17, y: 408, color: 'rgba(210, 234, 244, 0.7)' },
        { text: 'SPACE or CLICK to begin', size: 26, bold: true, y: 476, color: '#ffffff' },
        { text: best > 0 ? `best time ${formatTime(best)}` : '', size: 16, y: 512, color: 'rgba(210, 234, 244, 0.6)' },
      ]);
    } else if (run.mode === MODE_PAUSED) {
      drawHud(game, best);
      card([
        { text: 'PAUSED', size: 60, bold: true, y: 330 },
        { text: 'press P or SPACE to go on', size: 22, y: 384, color: 'rgba(210, 234, 244, 0.8)' },
      ]);
    } else if (run.mode === MODE_WON) {
      card([
        { text: 'ALL EIGHT SHARDS', size: 62, bold: true, y: 250, color: '#7fe9ff' },
        { text: 'The drift carries you home.', size: 26, y: 306, color: 'rgba(210, 234, 244, 0.85)' },
        { text: `TIME  ${formatTime(run.time)}`, size: 40, bold: true, y: 380 },
        { text: `${run.dug} blocks mined, ${run.placed} set${best > 0 ? `   ·   best ${formatTime(best)}` : ''}`, size: 18, y: 424, color: 'rgba(210, 234, 244, 0.7)' },
        { text: 'SPACE to drift again', size: 24, bold: true, y: 500, color: '#ffffff' },
      ]);
    } else if (run.mode === MODE_LOST) {
      card([
        { text: 'LOST TO THE DRIFT', size: 58, bold: true, y: 250, color: '#ff9a6b' },
        { text: run.lostTo, size: 24, y: 304, color: 'rgba(240, 220, 210, 0.85)' },
        { text: `${run.shards} of ${SHARDS_TOTAL} shards gathered in ${formatTime(run.time)}`, size: 26, y: 372 },
        { text: 'A roof over your head is the only thing between you and the sky.', size: 18, y: 414, color: 'rgba(210, 234, 244, 0.7)' },
        { text: 'SPACE to try the drift again', size: 24, bold: true, y: 500, color: '#ffffff' },
      ]);
    }
  }

  return { draw };
}
