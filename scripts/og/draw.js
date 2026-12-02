/* Browser-side renderer for the share thumbnails. Runs inside headless
   Chromium; reads the card spec from window.CARD and paints a 1200x630
   canvas (#c). One draw routine, one look, so every page's card is a
   sibling of the others: a headline in my own lettering, a chip row and
   the carbon mesh, nothing more. See scripts/og/cards.mjs for the specs and
   scripts/og/generate.mjs for the harness. */
(function () {
  const W = 1200, H = 630;
  const INK = '#F4F6EE';
  const DIM = '#C2CAB6';
  const BG = '#171C13';
  const LIME = '#C9E04A';
  const MATCHA = '#B5C42B';

  // Two faces, as on the site: the headline in my own lettering, the rest in IBM Plex Sans.
  const HAND = '"CW Chisel", "IBM Plex Sans", sans-serif';
  const SANS = '"IBM Plex Sans", sans-serif';

  // Category accents, cycled for the chips and the mesh highlight nodes.
  const PAL = ['#635BFF', '#FF9500', '#B5C42B', '#FF3B60', '#22B8CF', '#A46BD8'];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }


  function drawMesh(ctx, seed, excludeX, excludeY) {
    const rnd = mulberry32(seed >>> 0);
    const X0 = 636, X1 = 1188, Y0 = 58, Y1 = 512, N = 30;
    const nodes = [];
    let guard = 0;
    while (nodes.length < N && guard++ < 6000) {
      const x = X0 + rnd() * (X1 - X0);
      const y = Y0 + rnd() * (Y1 - Y0);
      if (x < excludeX && y < excludeY) continue;
      nodes.push({ x, y });
    }
    const accents = ['#635BFF', '#22B8CF', '#FF3B60', '#A46BD8', '#FF9500'];
    nodes.forEach((n, i) => {
      n.big = i % 4 === 0;
      n.col = i % 6 === 2 ? accents[(i / 3) % accents.length | 0] : MATCHA;
    });

    const LINK = 168;
    ctx.save();
    ctx.lineWidth = 1;
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
        const d = Math.hypot(dx, dy);
        if (d > LINK) continue;
        const a = 0.16 * (1 - d / LINK);
        ctx.strokeStyle = `rgba(181,196,43,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(nodes[i].x, nodes[i].y);
        ctx.lineTo(nodes[j].x, nodes[j].y);
        ctx.stroke();
      }
    }
    nodes.forEach((n) => {
      const r = n.big ? 4.6 : 2.8;
      ctx.globalAlpha = n.col === MATCHA ? (n.big ? 0.62 : 0.34) : 0.7;
      ctx.fillStyle = n.col;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();
      if (n.big) {
        ctx.globalAlpha = n.col === MATCHA ? 0.16 : 0.2;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r + 5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
  }

  function chipsWidth(ctx, chips) {
    ctx.font = `600 22px ${SANS}`;
    return chips.reduce((w, label) => w + 22 + ctx.measureText(label).width + 30, -30);
  }

  // Chips: what the tool covers, no personal numbers. Colours cycle PAL.
  function drawChips(ctx, chips, x, cy) {
    ctx.font = `600 22px ${SANS}`;
    chips.forEach((label, i) => {
      ctx.fillStyle = PAL[i % PAL.length];
      ctx.beginPath();
      ctx.arc(x + 7, cy - 7, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.fillText(label, x + 22, cy);
      x += 22 + ctx.measureText(label).width + 30;
    });
  }

  // The Year in Carbon card ('wrapped') wears the reveal's look rather than
  // the shared one, because the page it previews is a Wrapped parody: the
  // --night ground with the story's colour wash, the lime "Carbon Wrapped"
  // badge, the headline in the story's wide face, pill chips, and on the
  // right a swarm of carbon dots in the category colours (dots mean carbon,
  // as on the cover), where the other cards draw the mesh.
  const WIDE = '"Special Gothic Expanded One", "IBM Plex Sans", sans-serif';
  function wash(ctx) {
    ctx.fillStyle = '#12120E';
    ctx.fillRect(0, 0, W, H);
    const band = (cx, cy, rx, ry, rot, col, a) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = a; ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    };
    band(140, 660, 700, 190, -0.28, '#D0F055', 0.42);
    band(1160, 0, 640, 170, 0.24, '#6F6CEA', 0.45);
    band(1120, 680, 520, 150, -0.1, '#E85398', 0.3);
  }
  function swarm(ctx, seed, cx, cy, radius) {
    const rnd = mulberry32(seed);
    const n = 900;
    const GA = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const r = radius * Math.sqrt((i + 0.5) / n) * (0.92 + rnd() * 0.16);
      const a = i * GA;
      const x = cx + Math.cos(a) * r + (rnd() - 0.5) * 6;
      const y = cy + Math.sin(a) * r + (rnd() - 0.5) * 6;
      // Contiguous runs per category, so the disc forms arcs, as the field does.
      const col = PAL[Math.min(PAL.length - 1, Math.floor((i / n) * PAL.length))];
      const pr = 1.4 + rnd() * 2.4;
      ctx.globalAlpha = 0.55 + rnd() * 0.45;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, y, pr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawWrapped(ctx, card) {
    wash(ctx);
    swarm(ctx, card.meshSeed, 1012, 315, 186);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.letterSpacing = '0px';
    // The badge.
    ctx.font = `400 24px ${WIDE}`;
    const tag = card.badge.toUpperCase();
    const tw = ctx.measureText(tag).width;
    ctx.fillStyle = '#D0F055';
    ctx.beginPath(); ctx.roundRect(72, 118, tw + 32, 46, 8); ctx.fill();
    ctx.fillStyle = '#12120E';
    ctx.fillText(tag, 88, 150);
    // The headline, the second line in lime naming the page.
    ctx.font = `400 68px ${WIDE}`;
    ctx.fillStyle = INK;
    ctx.fillText(card.headline[0], 68, 268);
    ctx.fillStyle = '#D0F055';
    ctx.fillText(card.headline[1], 68, 350);
    // Pill chips, as the reveal's chips are.
    ctx.font = `600 22px ${SANS}`;
    let x = 72;
    card.chips.forEach((label, i) => {
      const w = ctx.measureText(label).width + 50;
      ctx.strokeStyle = 'rgba(244,246,238,0.3)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(x, 420, w, 44, 22); ctx.stroke();
      ctx.fillStyle = PAL[i % PAL.length];
      ctx.beginPath(); ctx.arc(x + 20, 442, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = INK; ctx.fillText(label, x + 33, 450);
      x += w + 10;
    });
  }

  function draw() {
    const card = window.CARD;
    const c = document.getElementById('c');
    const ctx = c.getContext('2d');
    if (card.kind === 'wrapped') { drawWrapped(ctx, card); window.__done = true; return; }

    // Surface + a warm lime bloom top-right, a faint indigo one bottom-left.
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);
    let g = ctx.createRadialGradient(1010, -30, 0, 1010, -30, 760);
    g.addColorStop(0, 'rgba(181,196,43,0.15)');
    g.addColorStop(1, 'rgba(181,196,43,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    g = ctx.createRadialGradient(80, 660, 0, 80, 660, 560);
    g.addColorStop(0, 'rgba(99,91,255,0.09)');
    g.addColorStop(1, 'rgba(99,91,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // Every card carries three things and nothing else: a headline, a chip
    // row, and the carbon mesh on the right. A page card's headline is two
    // lines of Plex Sans bold, the second in lime naming the page, as the
    // site's titles are set. The profile card (Home and Work) sets my name in
    // my own lettering, the one place it appears, with my role under it, as
    // the home hero does.
    const profile = card.kind === 'profile';
    const hSize = profile ? 112 : 88;
    const headFont = profile ? `400 ${hSize}px ${HAND}` : `700 ${hSize}px ${SANS}`;
    const headTrack = profile ? '0px' : `${(-0.018 * hSize).toFixed(1)}px`;
    ctx.font = headFont; ctx.letterSpacing = headTrack;
    const lines = profile ? [card.name] : card.headline;
    let textW = Math.max(...lines.map((t) => ctx.measureText(t).width));
    if (profile) {
      ctx.font = `600 40px ${SANS}`;
      textW = Math.max(textW, ctx.measureText(card.role).width);
    }
    ctx.letterSpacing = '0px';
    textW = Math.max(textW, chipsWidth(ctx, card.chips));
    // The mesh keeps to the right of the widest line of text, top to bottom.
    drawMesh(ctx, card.meshSeed, card.excludeX == null ? Math.min(900, 74 + textW + 50) : card.excludeX, H);
    ctx.font = headFont; ctx.letterSpacing = headTrack;

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    if (profile) {
      ctx.fillStyle = INK;
      ctx.fillText(card.name, 66, 268);
      ctx.font = `600 40px ${SANS}`; ctx.letterSpacing = '0px';
      ctx.fillStyle = DIM;
      ctx.fillText(card.role, 72, 338);
      drawChips(ctx, card.chips, 74, 432);
    } else {
      ctx.fillStyle = INK;
      ctx.fillText(card.headline[0], 68, 250);
      ctx.fillStyle = LIME;
      ctx.fillText(card.headline[1], 68, 345);
      ctx.letterSpacing = '0px';
      drawChips(ctx, card.chips, 74, 452);
    }
    window.__done = true;
  }

  // A face only used on a canvas is never requested by the page, so load each
  // one by name before drawing rather than trusting document.fonts.ready.
  Promise.all(['400 68px "Special Gothic Expanded One"', '400 112px "CW Chisel"', '700 88px "IBM Plex Sans"', '600 40px "IBM Plex Sans"', '600 22px "IBM Plex Sans"'].map((f) => document.fonts.load(f)))
    .then(draw).catch(draw);
})();
