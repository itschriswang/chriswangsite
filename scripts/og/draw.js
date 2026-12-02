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

  function draw() {
    const card = window.CARD;
    const c = document.getElementById('c');
    const ctx = c.getContext('2d');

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
  Promise.all(['400 112px "CW Chisel"', '700 88px "IBM Plex Sans"', '600 40px "IBM Plex Sans"', '600 22px "IBM Plex Sans"'].map((f) => document.fonts.load(f)))
    .then(draw).catch(draw);
})();
