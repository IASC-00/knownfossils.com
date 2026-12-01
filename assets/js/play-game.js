// Dino Lane: an original lane battle. Plain canvas, no outside requests.
// Sprites are public-domain PhyloPic silhouettes shipped with the site (/assets/silhouettes/).
// faces: which way the silhouette's head points in its source file ("l" or "r").
(function () {
  var cv = document.getElementById("field"), ctx = cv.getContext("2d");
  var W = cv.width, H = cv.height, GROUND = H - 64, LEFT = 70, RIGHT = W - 70, BASE_HP = 400;
  var ERAS = ["Triassic", "Jurassic", "Cretaceous"];
  var SKY = [["#3b3024", "#8c6a3b"], ["#16302a", "#3f6b4f"], ["#0f1f33", "#2f5b6e"]];
  var UNITS = [
    { name: "Coelophysis", diet: "meat-eater", era: 0, cost: 40,  hp: 40,  dmg: 8,  speed: 1.2, range: 24, h: 36, faces: "r", img: "coelophysis-bauri.svg", top: "#fbeeC0", base: "#d8b867" },
    { name: "Allosaurus",  diet: "meat-eater", era: 1, cost: 120, hp: 120, dmg: 22, speed: 0.9, range: 34, h: 58, faces: "l", img: "allosaurus-fragilis.svg", top: "#ffb089", base: "#d9653c" },
    { name: "Triceratops", diet: "plant-eater", era: 2, cost: 220, hp: 260, dmg: 14, speed: 0.6, range: 28, h: 54, faces: "l", img: "triceratops-horridus.svg", top: "#ffe39a", base: "#d99a2b" }
  ];
  var ERA_AT = [0, 40, 90];
  var sprites = {}, state, last, buttonEls = [];

  function load(src) { return new Promise(function (ok, bad) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = bad; i.src = src; }); }
  // Silhouette filled with a vertical shade (light top, base colour lower down) so it reads as a body.
  function shade(img, h, top, base) {
    var c = document.createElement("canvas"), k = img.naturalWidth / img.naturalHeight;
    c.height = h; c.width = Math.round(h * k);
    var g = c.getContext("2d");
    g.drawImage(img, 0, 0, c.width, h);
    g.globalCompositeOperation = "source-in";
    var grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, top); grad.addColorStop(0.55, base); grad.addColorStop(1, shadeOf(base));
    g.fillStyle = grad; g.fillRect(0, 0, c.width, h);
    return c;
  }
  function solid(img, h, color) {
    var c = document.createElement("canvas"), k = img.naturalWidth / img.naturalHeight;
    c.height = h; c.width = Math.round(h * k);
    var g = c.getContext("2d");
    g.drawImage(img, 0, 0, c.width, h);
    g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, h);
    return c;
  }
  function shadeOf(hex) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) * 0.55, g = ((n >> 8) & 255) * 0.55, b = (n & 255) * 0.55;
    return "rgb(" + (r | 0) + "," + (g | 0) + "," + (b | 0) + ")";
  }

  function fresh() {
    return { t: 0, bones: 60, era: 0, units: [], dying: [], baseP: BASE_HP, baseE: BASE_HP, eBones: 60, eTimer: 0, over: false, msg: "", fx: [] };
  }
  function eraNow(s) { var e = 0; for (var i = 0; i < ERA_AT.length; i++) if (s.t >= ERA_AT[i]) e = i; return e; }
  function spawn(side, idx) {
    var u = UNITS[idx];
    state.units.push({ side: side, u: u, idx: idx, x: side === "p" ? LEFT : RIGHT, hp: u.hp, cool: 0, flash: 0, lunge: 0, walk: Math.random() * 6, alpha: 1 });
  }
  function fx(x, y, text, col) { state.fx.push({ x: x, y: y, text: text, col: col, t: 0 }); }

  function buildButtons() {
    var box = document.getElementById("buttons");
    UNITS.forEach(function (u, i) {
      var b = document.createElement("button");
      b.type = "button";
      var icon = document.createElement("img");
      icon.alt = "";
      icon.src = sprites[i].p.toDataURL();
      icon.style.height = "32px"; icon.style.width = "auto";
      b.appendChild(icon);
      var txt = document.createElement("span");
      txt.innerHTML = "<strong>" + u.name + "</strong> " + u.cost + " bones<small>" + u.diet + " · " + ERAS[u.era] + "</small>";
      b.appendChild(txt);
      b.onclick = function () { if (!state.over && state.bones >= u.cost && eraNow(state) >= u.era) { state.bones -= u.cost; spawn("p", i); } };
      box.appendChild(b); buttonEls.push(b);
    });
  }
  function updateButtons() {
    UNITS.forEach(function (u, i) { buttonEls[i].disabled = state.over || eraNow(state) < u.era || state.bones < u.cost; });
  }

  function step(dt) {
    if (state.over) return;
    state.t += dt;
    state.bones += 6 * dt;
    state.eBones += 5 * dt;
    state.era = eraNow(state);
    state.eTimer -= dt;
    if (state.eTimer <= 0) {
      state.eTimer = 2.2;
      for (var k = UNITS.length - 1; k >= 0; k--) {
        if (eraNow(state) >= UNITS[k].era && state.eBones >= UNITS[k].cost) { state.eBones -= UNITS[k].cost; spawn("e", k); break; }
      }
    }
    state.units.forEach(function (a) {
      a.flash = Math.max(0, a.flash - dt);
      a.lunge = Math.max(0, a.lunge - dt);
      var target = null, gap = Infinity;
      state.units.forEach(function (b) {
        if (b.side === a.side || b.hp <= 0) return;
        var d = Math.abs(a.x - b.x);
        if (d < gap) { gap = d; target = b; }
      });
      var baseX = a.side === "p" ? RIGHT : LEFT;
      var baseGap = Math.abs(a.x - baseX);
      var dir = a.side === "p" ? 1 : -1;
      if (target && gap <= a.u.range) {
        a.cool -= dt;
        if (a.cool <= 0) { target.hp -= a.u.dmg; target.flash = 0.14; target.recoil = 6; a.cool = 1; a.lunge = 0.25; fx(target.x, GROUND - target.u.h - 10, "-" + a.u.dmg, "#f4efe4"); }
      } else if (!target && baseGap <= a.u.range) {
        a.cool -= dt;
        if (a.cool <= 0) {
          if (a.side === "p") state.baseE -= a.u.dmg; else state.baseP -= a.u.dmg;
          a.cool = 1; a.lunge = 0.25;
          fx(baseX, GROUND - 120, "-" + a.u.dmg, "#f4efe4");
        }
      } else {
        var blocked = target && gap < a.u.range + 4 && (target.x - a.x) * dir > 0;
        if (!blocked) { a.x += dir * a.u.speed * 60 * dt; a.walk += dt * a.u.speed * 9; }
      }
    });
    var alive = [];
    state.units.forEach(function (a) { if (a.hp > 0) alive.push(a); else state.dying.push({ x: a.x, idx: a.idx, side: a.side, t: 0 }); });
    state.units = alive;
    state.dying.forEach(function (d) { d.t += dt; });
    state.dying = state.dying.filter(function (d) { return d.t < 0.5; });
    state.fx.forEach(function (f) { f.t += dt; f.y -= 30 * dt; });
    state.fx = state.fx.filter(function (f) { return f.t < 0.8; });
    if (state.baseP <= 0 || state.baseE <= 0) {
      state.over = true;
      state.msg = state.baseE <= 0 ? "Your lane holds. Start again for another round." : "The other side pushed through. Start again.";
    }
  }

  function sky(era) {
    var g = ctx.createLinearGradient(0, 0, 0, GROUND);
    g.addColorStop(0, SKY[era][0]); g.addColorStop(1, SKY[era][1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,240,200,0.14)"; ctx.beginPath(); ctx.arc(W * 0.5, GROUND * 0.4, 70, 0, Math.PI * 2); ctx.fill();
    [[1, 0.008, 0.02, 55, 30], [2, 0.012, 0.03, 34, 18]].forEach(function (L) {
      ctx.fillStyle = L[0] === 1 ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.38)";
      ctx.beginPath(); ctx.moveTo(0, GROUND);
      for (var x = 0; x <= W; x += 8) ctx.lineTo(x, GROUND - L[3] - L[4] * Math.sin(x * L[1] + L[0]) - 10 * Math.sin(x * L[2]));
      ctx.lineTo(W, GROUND); ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = "#1b1712"; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.strokeStyle = "rgba(244,239,228,0.18)"; ctx.setLineDash([10, 12]); ctx.beginPath();
    ctx.moveTo(0, GROUND + 22); ctx.lineTo(W, GROUND + 22); ctx.stroke(); ctx.setLineDash([]);
  }
  function base(x, col, label) {
    ctx.fillStyle = "#2a241c"; ctx.beginPath(); ctx.ellipse(x, GROUND + 4, 56, 26, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = col; ctx.fillRect(x - 3, GROUND - 120, 6, 120);
    ctx.beginPath(); ctx.moveTo(x + 3, GROUND - 120); ctx.lineTo(x + 36, GROUND - 106); ctx.lineTo(x + 3, GROUND - 92); ctx.fill();
    ctx.fillStyle = "rgba(244,239,228,0.7)"; ctx.font = "600 12px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(label, x, GROUND + 40); ctx.textAlign = "left";
  }
  function bar(x, y, frac, col, w) {
    w = w || 120; ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(x - 1, y - 1, w + 2, 8);
    ctx.fillStyle = col; ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 6);
  }
  // One unit at x, facing the way it fights. offset = lunge/recoil in px, bob = walk height.
  function body(x, idx, side, opts) {
    var u = UNITS[idx], s = sprites[idx];
    var spr = opts.hit ? s.hit : s.body;
    var wantRight = side === "p";
    var flip = (u.faces === "r") !== wantRight;
    var bob = opts.walking ? Math.abs(Math.sin(opts.walk)) * 3 : 0;
    var lunge = opts.lunge * (wantRight ? 1 : -1) * 8;
    var back = opts.recoil ? (wantRight ? -1 : 1) * opts.recoil : 0;
    ctx.save();
    ctx.globalAlpha = opts.alpha;
    // shadow on the ground
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(x, GROUND + 3, spr.width * 0.45, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(x + lunge + back, GROUND + 2 - bob);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(spr, -spr.width / 2, -spr.height);
    ctx.restore();
  }

  function draw() {
    sky(state.era);
    base(LEFT - 22, "#d9a441", "YOUR NEST");
    base(RIGHT + 22, "#c8553d", "OTHER SIDE");
    bar(LEFT - 56, 28, state.baseP / BASE_HP, "#d9a441", 110);
    bar(RIGHT - 54, 28, state.baseE / BASE_HP, "#c8553d", 110);
    state.dying.forEach(function (d) {
      body(d.x, d.idx, d.side, { alpha: 1 - d.t / 0.5, walking: false, lunge: 0, recoil: 0, hit: false });
    });
    state.units.forEach(function (a) {
      body(a.x, a.idx, a.side, {
        alpha: 1, walking: a.lunge === 0 && a.flash === 0 && a.walk > 0, walk: a.walk,
        lunge: a.lunge > 0 ? Math.sin((a.lunge / 0.25) * Math.PI) : 0,
        recoil: a.flash > 0 ? 6 * (a.flash / 0.14) : 0, hit: a.flash > 0
      });
      bar(a.x - 16, GROUND - a.u.h - 14, a.hp / a.u.hp, a.side === "p" ? "#d9a441" : "#c8553d", 32);
    });
    ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
    state.fx.forEach(function (f) { ctx.globalAlpha = 1 - f.t / 0.8; ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y); });
    ctx.globalAlpha = 1; ctx.textAlign = "left";
    if (state.over) {
      ctx.fillStyle = "rgba(16,22,20,0.75)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f4efe4"; ctx.font = "bold 24px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText(state.msg, W / 2, H / 2); ctx.textAlign = "left";
    }
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt); draw(); updateButtons();
    document.getElementById("bones").textContent = Math.floor(state.bones);
    document.getElementById("era").textContent = ERAS[state.era];
    document.getElementById("status").textContent = state.over ? state.msg : "";
    requestAnimationFrame(frame);
  }

  document.getElementById("restart").onclick = function () { state = fresh(); };
  Promise.all(UNITS.map(function (u) { return load("/assets/silhouettes/" + u.img); })).then(function (imgs) {
    UNITS.forEach(function (u, i) {
      sprites[i] = { body: shade(imgs[i], u.h, u.top, u.base), hit: solid(imgs[i], u.h, "#ffffff"), p: shade(imgs[i], u.h, u.top, u.base) };
    });
    state = fresh();
    buildButtons();
    last = performance.now();
    requestAnimationFrame(frame);
  });
})();
