/* KKLCSL Playground 2026 · 实验工坊的现场索引
   真实交互：首屏四态、16 张专辑年轮、网页标注本地演示、CPA 三档演示、项目索引筛选、放大层。 */

(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  let RINGS = [];

  /* ================================================================ CHROMATIC SIGNAL FIELD */

  function initSignalField() {
    const canvas = $("[data-signal]");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const colors = [
      [217, 255, 43], [217, 255, 43], [217, 255, 43],
      [43, 69, 255], [43, 69, 255],
    ];
    let W = 0, H = 0, dpr = 1, particles = [], raf = 0;
    let pointer = { x: -9999, y: -9999, hp: 0 };
    let started = performance.now();
    const clock = $("[data-signal-time]");
    const hint = $("[data-signal-hint]");
    let held = false;
    let holdCharge = 0;
    let releaseKick = 0;

    function fieldAngle(x, y, t) {
      const cx = W * .63, cy = H * .49;
      const dx = x - cx, dy = y - cy;
      const r = Math.sqrt(dx * dx + dy * dy) || 1;
      let a = Math.atan2(dy, dx) + Math.PI / 2;
      a += Math.sin(r / 52 - t * .00055) * 1.08;
      a += Math.sin((x + y * .45) / 280 + t * .00022) * .34;
      if (pointer.hp > 0) {
        const px = pointer.x - x, py = pointer.y - y;
        const pd = Math.sqrt(px * px + py * py);
        if (pd < 130 && pd > 1) a += Math.atan2(py, px) * (1 - pd / 130) * 1.8;
      }
      return a;
    }

    function makeParticle() {
      const c = colors[Math.floor(Math.random() * colors.length)];
      const inOrbit = Math.random() < .82;
      let px, py;
      if (inOrbit) {
        const ang = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(Math.random()) * Math.max(W, H) * .52;
        px = W * .63 + Math.cos(ang) * rr;
        py = H * .49 + Math.sin(ang) * rr * .41;
      } else {
        px = W * (.18 + Math.random() * .82);
        py = H * Math.random();
      }
      return {
        x: px,
        y: py,
        v: .55 + Math.random() * 1.5,
        life: 160 + Math.random() * 360,
        age: Math.random() * 200,
        w: .55 + Math.random() * 1.1,
        a: .26 + Math.random() * .55,
        rgb: c.join(","),
      };
    }

    function seedField() {
      const count = Math.min(4000, Math.max(760, Math.round(W * H / 300)));
      particles = Array.from({ length: count }, makeParticle);
    }

    function advance(t, paint) {
      if (paint) {
        ctx.fillStyle = "rgba(6, 8, 10, .065)";
        ctx.fillRect(0, 0, W, H);
      }
      if (held) holdCharge = Math.min(1, holdCharge + .018);
      const charge = held ? holdCharge : 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const a = fieldAngle(p.x, p.y, t);
        let nx = p.x + Math.cos(a) * p.v;
        let ny = p.y + Math.sin(a) * p.v;
        if (charge > .01) {
          const px = pointer.x - p.x, py = pointer.y - p.y;
          const pd = Math.sqrt(px * px + py * py) || 1;
          const gatherRadius = Math.min(360, Math.max(150, Math.min(W, H) * .32));
          if (pd < gatherRadius) {
            const reach = Math.sqrt(1 - pd / gatherRadius);
            const pull = charge * (.028 + .22 * reach);
            nx += px * pull - (py / pd) * (2.2 + 3.6 * charge) * charge * reach;
            ny += py * pull + (px / pd) * (2.2 + 3.6 * charge) * charge * reach;
          }
        }
        if (releaseKick > .01) {
          const rx = p.x - pointer.x, ry = p.y - pointer.y;
          const rd = Math.sqrt(rx * rx + ry * ry) || 1;
          nx += (rx / rd) * releaseKick * 14;
          ny += (ry / rd) * releaseKick * 14;
        }
        if (paint) {
          ctx.strokeStyle = "rgba(" + p.rgb + "," + p.a + ")";
          ctx.lineWidth = p.w;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(nx, ny);
          ctx.stroke();
        }
        p.x = nx; p.y = ny;
        if (!held) p.age++;
        if (!held && (p.age > p.life || p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20)) {
          particles[i] = makeParticle();
        }
      }
      if (!held && releaseKick > .01) releaseKick *= .88;
      if (pointer.hp > 0) pointer.hp--;
    }

    function drawStatic() {
      ctx.fillStyle = "#06080a";
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) advance(0, true);
    }

    function resize() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedField();
      ctx.fillStyle = "#06080a";
      ctx.fillRect(0, 0, W, H);
      if (reduce) drawStatic();
    }

    function loop(now) {
      if (reduce) return;
      advance(now - started, true);
      if (held) {
        ctx.save();
        const gatherRadius = Math.min(360, Math.max(150, Math.min(W, H) * .32));
        ctx.strokeStyle = "rgba(217, 255, 43, " + (.16 + .2 * holdCharge) + ")";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 7]);
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, gatherRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = "rgba(217, 255, 43, " + (.25 + .45 * holdCharge) + ")";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 18 + 36 * holdCharge, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(217, 255, 43, " + (.5 + .4 * holdCharge) + ")";
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2.5 + 2.5 * holdCharge, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (hint) {
        const text = held
          ? "GATHERING " + String(Math.round(holdCharge * 100)).padStart(2, "0") + "%"
          : "MOVE TO DISTURB · HOLD TO GATHER";
        if (hint.textContent !== text) hint.textContent = text;
      }
      if (clock) {
        const s = Math.floor((now - started) / 1000);
        clock.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, "0")).join(":");
      }
      raf = requestAnimationFrame(loop);
    }

    resize();
    const hero = canvas.closest(".hero");
    if (hero) {
      hero.addEventListener("pointermove", (e) => {
        const r = canvas.getBoundingClientRect();
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
        if (!held) pointer.hp = 22;
      });
      hero.addEventListener("pointerleave", () => { if (!held) pointer.hp = 0; });
      hero.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || e.target.closest("a,button")) return;
        const r = canvas.getBoundingClientRect();
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
        pointer.hp = 0;
        held = true;
        holdCharge = 0;
        hero.classList.add("is-gathering");
        if (hero.setPointerCapture) {
          try { hero.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });
      const endGather = () => {
        if (!held) return;
        held = false;
        if (holdCharge > .08) releaseKick = Math.max(releaseKick, holdCharge);
        holdCharge = 0;
        hero.classList.remove("is-gathering");
      };
      hero.addEventListener("pointerup", endGather);
      hero.addEventListener("pointercancel", endGather);
      window.addEventListener("blur", endGather);
    }
    window.addEventListener("resize", () => {
      cancelAnimationFrame(raf);
      resize();
      if (!reduce) raf = requestAnimationFrame(loop);
    });
    if (!reduce) raf = requestAnimationFrame(loop);
  }

  /* ================================================================ 全页环境粒子 */

  function initAmbientField() {
    const canvas = $("[data-ambient]");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1, dots = [], raf = 0;
    let lastY = window.scrollY || 0, speed = 0;
    let pm = { x: -9999, y: -9999 };

    function seed() {
      const n = Math.min(420, Math.max(120, Math.round(W * H / 5200)));
      dots = Array.from({ length: n }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        sp: .18 + Math.random() * .52,
        len: 2 + Math.random() * 9,
        w: .55 + Math.random() * 1.25,
        a: .11 + Math.random() * .28,
        g: Math.random() * Math.PI * 2,
        rgb: Math.random() < .56 ? "217,255,43" : "43,69,255",
      }));
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function frame(now) {
      const t = now * .0001;
      const sy = window.scrollY || 0;
      speed += (Math.abs(sy - lastY) - speed) * .08;
      lastY = sy;
      ctx.clearRect(0, 0, W, H);
      for (const d of dots) {
        let a = Math.sin((d.x / W) * 6 + t * .5 + d.g) * 1.2 + Math.cos((d.y / H) * 5 - t * .3) * .9;
        const qx = d.x - pm.x, qy = d.y - pm.y;
        const qd = Math.sqrt(qx * qx + qy * qy);
        if (qd < 170 && qd > 1) a += Math.atan2(qy, qx) * (1 - qd / 170) * .9;
        const v = d.sp * (1 + Math.min(speed * .02, 2));
        const nx = ((d.x + Math.cos(a) * v) % W + W) % W;
        const ny = ((d.y + Math.sin(a) * v) % H + H) % H;
        ctx.strokeStyle = "rgba(" + d.rgb + "," + d.a + ")";
        ctx.lineWidth = d.w;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - Math.cos(a) * d.len, d.y - Math.sin(a) * d.len);
        ctx.stroke();
        d.x = nx; d.y = ny;
      }
      raf = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", () => { cancelAnimationFrame(raf); resize(); if (!reduce) raf = requestAnimationFrame(frame); });
    window.addEventListener("pointermove", (e) => { pm.x = e.clientX; pm.y = e.clientY; });
    if (!reduce) raf = requestAnimationFrame(frame);
  }

  /* ================================================================ 首屏舞台 */

  const stage = $("[data-stage]");
  const projectButtons = $$("[data-k]");
  let currentProject = "imagora";

  const SHOTS = {
    imagora: {
      src: "assets/imagora-main.png",
      alt: "Imagora 的无限画布：提示词卡片、图片组与连线",
      name: "Imagora",
      note: "本机 AI 生图工作台，提示词与编排在同一张画布上",
      href: "https://github.com/Cogniform/imagora",
    },
    annotator: {
      src: "assets/annotator.png",
      alt: "网页标注：在页面里选中标题并写下批注",
      name: "网页标注",
      note: "在网页上圈出问题，就地写下批注",
      href: "https://github.com/cslkkl/dsh-web-annotator",
    },
    cpa: {
      src: "assets/cpa.png",
      alt: "CPA 切换器：演示账号卡与额度汇总",
      name: "CPA 切换器",
      note: "账号与额度，就在当前工作区",
      href: "https://github.com/cslkkl/dsh-cpa-switch",
    },
  };

  /* --- 首屏年轮：16 条真实凹槽 --- */
  function renderDial(rings) {
    if (!rings.length) {
      stage.innerHTML = '<div class="stage-empty">年轮数据未载入，其余作品仍可查看。</div>';
      return;
    }

    const dial = document.createElement("div");
    dial.className = "dial";
    dial.setAttribute("role", "group");
    dial.setAttribute("aria-label", "声之年轮：一张专辑一圈，可点选");

    const sorted = rings.slice().sort((a, b) => a.ring.r - b.ring.r);
    const OUTER = 7;
    const INNER = 30;
    const step = sorted.length > 1 ? (INNER - OUTER) / (sorted.length - 1) : 0;

    sorted.slice().reverse().forEach((ring, i) => {
      const g = document.createElement("div");
      g.className = "dial__groove";
      g.style.inset = `${(OUTER + step * i).toFixed(2)}%`;
      g.dataset.id = ring.id;
      g.setAttribute("role", "button");
      g.setAttribute("tabindex", "0");
      g.setAttribute("aria-pressed", "false");
      g.setAttribute("aria-label", `${ring.year} 年 ${ring.album}，${ring.tracks} 首`);
      dial.appendChild(g);
    });

    const center = document.createElement("div");
    center.className = "dial__center";
    center.innerHTML = '<strong data-dial-year>2000</strong><span data-dial-label>Jay · 10 首</span>';
    dial.appendChild(center);

    stage.innerHTML = "";
    stage.appendChild(dial);

    const yearEl = $("[data-dial-year]", dial);
    const labelEl = $("[data-dial-label]", dial);

    function select(id) {
      const picked = sorted.find((r) => r.id === id);
      if (!picked) return;
      $$(".dial__groove", dial).forEach((g) => {
        g.setAttribute("aria-pressed", String(g.dataset.id === id));
      });
      yearEl.textContent = String(picked.year);
      labelEl.textContent = `${picked.album} · ${picked.tracks} 首`;
    }

    dial.addEventListener("click", (e) => {
      if (e.target.closest(".dial__center")) return;
      const rect = dial.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      const radiusPct = (dist / (rect.width / 2)) * 50;
      let best = null;
      let bestDelta = Infinity;
      $$(".dial__groove", dial).forEach((g) => {
        const inset = parseFloat(g.style.inset);
        const grooveRadius = 50 - inset;
        const delta = Math.abs(grooveRadius - radiusPct);
        if (delta < bestDelta) { bestDelta = delta; best = g; }
      });
      if (best) select(best.dataset.id);
    });

    dial.addEventListener("keydown", (e) => {
      if (!["Enter", " ", "Spacebar"].includes(e.key)) return;
      const g = e.target.closest(".dial__groove");
      if (!g) return;
      e.preventDefault();
      select(g.dataset.id);
    });

    if (sorted.length) select(sorted[0].id);
  }

  function renderShot(key) {
    const shot = SHOTS[key];
    if (!shot) return;

    stage.innerHTML = `
      <figure class="stage-card">
        <button class="screen__zoom stage-card__zoom" type="button"
                data-zoom="${shot.src}" data-zoom-alt="${shot.alt}"
                aria-label="放大查看：${shot.alt}">
          <img src="${shot.src}" alt="${shot.alt}">
        </button>
        <figcaption class="stage-card__cap">
          <span class="stage-card__name">${shot.name}</span>
          <span class="stage-card__note">${shot.note}</span>
          <a class="stage-card__link" href="${shot.href}" target="_blank" rel="noopener">查看项目 ↗</a>
        </figcaption>
      </figure>`;

    bindZoom($(".screen__zoom", stage));
  }

  function renderStage(key) {
    if (key === "rings") renderDial(RINGS);
    else renderShot(key);
  }

  projectButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.k;
      if (key === currentProject) return;
      currentProject = key;
      projectButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      renderStage(key);
    });
  });

  /* ================================================================ 小刻度盘（相邻年份） */

  let miniIndex = 0;
  const miniHost = $("[data-minidial]");

  function renderMinidial() {
    if (!miniHost || !RINGS.length) return;

    const start = Math.max(0, Math.min(miniIndex - 1, RINGS.length - 3));
    const shown = RINGS.slice(start, start + 3);
    const insets = [8, 24, 40];

    miniHost.innerHTML = "";
    shown.forEach((ring, i) => {
      const g = document.createElement("div");
      g.className = "minidial__groove";
      g.style.inset = `${insets[i]}%`;
      g.dataset.id = ring.id;
      g.setAttribute("role", "button");
      g.setAttribute("tabindex", "0");
      g.setAttribute("aria-pressed", String(ring.id === RINGS[miniIndex].id));
      g.setAttribute("aria-label", `${ring.year} 年 ${ring.album}，${ring.tracks} 首`);
      miniHost.appendChild(g);
    });

    const center = document.createElement("div");
    center.className = "minidial__center";
    const cur = RINGS[miniIndex];
    center.innerHTML = `<strong>${cur.year}</strong><span>${cur.album}</span>`;
    miniHost.appendChild(center);

    $("[data-mini-year]").textContent = String(cur.year);
    $("[data-mini-album]").textContent = cur.album;
    $("[data-mini-tracks]").textContent = String(cur.tracks);
  }

  function pickMini(id) {
    const idx = RINGS.findIndex((r) => r.id === id);
    if (idx < 0) return;
    miniIndex = idx;
    renderMinidial();
  }

  if (miniHost) {
    miniHost.addEventListener("click", (e) => {
      const g = e.target.closest(".minidial__groove");
      if (g) pickMini(g.dataset.id);
    });
    miniHost.addEventListener("keydown", (e) => {
      if (!["Enter", " ", "Spacebar"].includes(e.key)) return;
      const g = e.target.closest(".minidial__groove");
      if (!g) return;
      e.preventDefault();
      pickMini(g.dataset.id);
    });
  }

  /* ================================================================ 标注演示 */

  const annot = $("[data-annot]");
  if (annot) {
    const targets = $$(".page__target", annot);
    const input = $("[data-comment-input]", annot);
    const buildBtn = $("[data-build]", annot);
    const hint = $("[data-annot-hint]", annot);
    const bubble = $("[data-comment]", annot);
    const bubbleText = $("[data-comment-text]", annot);
    const result = $("[data-context-result]", annot);
    const outTarget = $("[data-out-target]", annot);
    const outComment = $("[data-out-comment]", annot);
    const outJson = $("[data-out-json]", annot);

    const META = {
      title: { label: "标题", tag: "h4", selector: ".page__text--title" },
      body: { label: "正文", tag: "p", selector: ".page__text:not(.page__text--title)" },
    };
    let selected = null;

    function sync() {
      const text = input.value.trim();
      buildBtn.disabled = !(selected && text);
      if (!selected) hint.textContent = "独立演示 · 先选一处";
      else if (!text) hint.textContent = `已选中「${META[selected].label}」· 写下批注`;
      else hint.textContent = "独立演示 · 可以生成上下文了";
    }

    targets.forEach((btn) => {
      btn.addEventListener("click", () => {
        selected = btn.dataset.target;
        targets.forEach((t) => t.setAttribute("aria-pressed", String(t === btn)));
        result.hidden = true;
        bubble.hidden = true;
        sync();
        input.focus();
      });
    });

    input.addEventListener("input", () => {
      result.hidden = true;
      const v = input.value.trim();
      bubble.hidden = !v;
      if (v) bubbleText.textContent = v;
      sync();
    });

    buildBtn.addEventListener("click", () => {
      if (!selected) return;
      const meta = META[selected];
      const text = $(`[data-target-${selected}]`, annot).textContent.trim();
      const comment = input.value.trim();

      bubbleText.textContent = comment;
      bubble.hidden = false;

      outTarget.textContent = `${meta.label}（${meta.tag}）${text}`;
      outComment.textContent = comment;
      outJson.textContent = JSON.stringify(
        { 元素: meta.tag, 选择器: meta.selector, 文本: text, 批注: comment, 范围: "本地演示页" },
        null,
        2
      );
      result.hidden = false;
      hint.textContent = "已生成 · 仅本地文本";
    });

    sync();
  }

  /* ================================================================ CPA */

  const ACCOUNTS = {
    A: { name: "Demo Account A", balance: 12000, signed: true },
    B: { name: "Demo Account B", balance: 8600, signed: false },
    C: { name: "Demo Account C", balance: 56000, signed: true },
  };

  const cpa = $("[data-cpa]");
  if (cpa) {
    const nameEl = $("[data-account-name]", cpa);
    const statusEl = $("[data-account-status]", cpa);
    const balanceEl = $("[data-account-balance]", cpa);
    const btns = $$("[data-account]", cpa);
    const fmt = (n) => n.toLocaleString("en-US");

    function paint(key) {
      const acc = ACCOUNTS[key];
      nameEl.textContent = acc.name;
      statusEl.textContent = acc.signed ? "已启用 · 已签到" : "已启用 · 未签到";
      balanceEl.textContent = fmt(acc.balance);
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.account === key)));
    }

    btns.forEach((b) => b.addEventListener("click", () => paint(b.dataset.account)));
    paint("A");
  }

  /* ================================================================ 索引 */

  // 按技术密度排序：算法 / AI 系统 → Agent 工具 → 3D 与交互 → 数据 / 视频 → 游戏 → 商业设计
  const PROJECTS_INDEX = [
    { name: "代码安魂曲", desc: "六维健康分全由确定性算法算出，AI 写成交接单，在线可跑", credit: "个人作品", kind: "own", href: "http://110.41.59.97/requiem/", cta: "直接试用" },
    { name: "Imagora", desc: "AI 生图工作台：提示词、参考图与结果，在同一张无限画布编排", credit: "参与开发", kind: "contrib", href: "https://github.com/Cogniform/imagora", cta: "查看项目" },
    { name: "模型接线板", desc: "给每个子智能体逐人指定模型，热生效，不用重启", credit: "个人作品", kind: "own", href: "https://github.com/cslkkl/dsh-switchboard", cta: "查看项目" },
    { name: "Imagora Desk", desc: "把 AI 画布搬进 DeepSeek Harness：连线即参考关系", credit: "个人作品", kind: "own", href: "https://github.com/cslkkl/dsh-imagora-desk", cta: "查看项目" },
    { name: "SIROCCO 沙脊", desc: "纸墨风 3D 沙漠拉力：4 张手工地图、4 种模式，浏览器直接开", credit: "个人作品", kind: "own", href: "/sirocco/", cta: "直接试玩", self: true },
    { name: "网页标注", desc: "在真实网页上框选批注，生成结构化上下文", credit: "个人作品", kind: "own", href: "https://github.com/cslkkl/dsh-web-annotator", cta: "查看项目" },
    { name: "CPA 切换器", desc: "多账号的余额、签到与切换，在 DSH 里一键完成", credit: "个人作品", kind: "own", href: "https://github.com/cslkkl/dsh-cpa-switch", cta: "查看项目" },
    { name: "声之年轮", desc: "16 张专辑一年一圈的年轮可视化，真实数据可点选", credit: "个人作品", kind: "own", href: "https://github.com/cslkkl/discography-showcase", cta: "查看项目" },
    { name: "mv-code", desc: "一句歌名，用代码画出一支 MV，HyperFrames 渲染成片", credit: "个人作品", kind: "own", href: "https://github.com/cslkkl/mv-code", cta: "查看项目" },
    { name: "双刃战士 · 纵目", desc: "三星堆双人清版，单文件 HTML，零依赖，断网能打", credit: "个人作品", kind: "own", href: "https://github.com/cslkkl/double-blade-zongmu", cta: "查看项目" },
    { name: "SEC 线索研究", desc: "Form D 全量数据三层过滤、域名探测、打分排序", credit: "个人作品", kind: "own", href: "https://github.com/cslkkl/us-funding-lead-research", cta: "查看项目" },
    { name: "BuddyKey", desc: "多账号积分池做成具名 API Key 的本地网关，OpenAI 兼容", credit: "个人作品", kind: "own", href: "https://github.com/cslkkl/cpa-Buddykey", cta: "查看项目" },
    { name: "WorkBuddy Bridge", desc: "把 WorkBuddy 桌面 App 的模型接进 DSH，零配置直接用", credit: "上游贡献", kind: "contrib", href: "https://github.com/dsh-plugin-lab/dsh-workbuddy-bridge/pull/3", cta: "查看贡献" },
    { name: "KKL DESIGN · 商业设计代表作", desc: "18 件精选 / 55 件已交付 · 纸品、空间、屏幕、网页 4 大工艺链；从名片到空间墙，每一件都按 300 DPI 印刷标准做到能上机", credit: "商业接单", kind: "design", href: "portfolio/", cta: "看作品集", self: true },
  ];

  const projectList = $("[data-project-list]");
  if (projectList) {
    projectList.innerHTML = PROJECTS_INDEX.map((p, i) => `
      <a class="row" data-kind="${p.kind}" href="${p.href}"${p.self ? "" : ' target="_blank" rel="noopener"'}>
        <span class="row__no" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
        <strong class="row__name">${p.name}</strong>
        <span class="row__desc">${p.desc}</span>
        <span class="row__credit">${p.credit}</span>
        <span class="row__go">${p.cta} <span aria-hidden="true">↗</span></span>
      </a>`
    ).join("");

    const filters = $$("[data-filter]");
    const searchInput = $("[data-index-search]");
    const searchCount = $("[data-index-count]");
    let activeKind = "all";

    function applyIndexFilter() {
      const q = (searchInput?.value || "").trim().toLowerCase();
      let shown = 0;
      $$(".row", projectList).forEach((row) => {
        const kindOK = activeKind === "all" || row.dataset.kind === activeKind;
        const qOK = !q || row.textContent.toLowerCase().includes(q);
        row.hidden = !(kindOK && qOK);
        if (!row.hidden) shown++;
      });
      if (searchCount) searchCount.textContent = String(shown).padStart(2, "0") + " / " + PROJECTS_INDEX.length;
    }

    filters.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeKind = btn.dataset.filter;
        filters.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        applyIndexFilter();
      });
    });
    searchInput?.addEventListener("input", applyIndexFilter);
    applyIndexFilter();
  }

  /* ================================================================ 放大层 */

  const lightbox = $("[data-lightbox]");
  const lbImg = $("[data-lightbox-img]");
  const lbCap = $("[data-lightbox-cap]");
  const lbClose = $(".lightbox__close");
  let lastFocused = null;

  function onKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeLightbox();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      lbClose.focus();
    }
  }

  function openLightbox(src, alt) {
    if (!lightbox || !src) return;
    lastFocused = document.activeElement;
    lbImg.src = src;
    lbImg.alt = alt || "";
    lbCap.textContent = alt || "";
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lbClose.focus({ preventScroll: true });
    document.addEventListener("keydown", onKey);
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
    document.removeEventListener("keydown", onKey);
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus({ preventScroll: true });
  }

  function bindZoom(el) {
    if (!el || el.dataset.zoomBound === "1") return;
    el.dataset.zoomBound = "1";
    el.addEventListener("click", () => openLightbox(el.dataset.zoom, el.dataset.zoomAlt));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(el.dataset.zoom, el.dataset.zoomAlt);
      }
    });
  }

  $$("[data-zoom]").forEach(bindZoom);
  lightbox?.querySelectorAll("[data-lightbox-close]").forEach((el) => el.addEventListener("click", closeLightbox));

  /* ================================================================ 滚动动效 */

  function initScrollMotion() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) return;

    const docEl = document.documentElement;
    const progress = $(".scroll-progress i");
    const hero = $(".hero");
    const heroInner = $(".hero__inner");
    const manifesto = $("[data-manifesto-section]");
    const words = $$("[data-manifesto] span");
    const wordCount = $("[data-manifesto-count]");

    docEl.classList.add("has-motion");

    // 元素进入视口时逐级显现：标题从侧面进，卡片从下方进，数据块轻微放大
    const revealNodes = $$(
      ".chapter-head, .console__head, .console__body, .feature__copy, .piece, .facts > div, .game, .row, .about__no, .about h2, .about__body, .signal-card, .toy, .index-search"
    );
    revealNodes.forEach((el, i) => {
      el.setAttribute("data-reveal", i % 3 === 0 ? "left" : i % 3 === 1 ? "right" : "zoom");
      el.style.setProperty("--reveal-delay", `${Math.min((i % 6) * 55, 300)}ms`);
    });

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    revealNodes.forEach((el) => io.observe(el));

    // 图片层滚动视差（轻量：只动 transform）
    const parallax = $$(".feature__media, .game__shot, .piece .shot");
    parallax.forEach((el) => el.setAttribute("data-parallax", ""));

    let queued = false;
    function update() {
      queued = false;
      const sy = window.scrollY || window.pageYOffset;
      const max = docEl.scrollHeight - window.innerHeight;
      if (progress) progress.style.transform = `scaleX(${max > 0 ? Math.min(1, sy / max) : 0})`;

      if (hero && heroInner) {
        const q = Math.max(0, Math.min(1, sy / Math.max(1, hero.offsetHeight)));
        heroInner.style.transform = `translate3d(0, ${(q * 64).toFixed(1)}px, 0)`;
        heroInner.style.opacity = String(Math.max(0, 1 - q * .9));
      }

      if (manifesto) {
        const span = Math.max(1, manifesto.offsetHeight - window.innerHeight);
        const q = Math.max(0, Math.min(1, -manifesto.getBoundingClientRect().top / span));
        manifesto.style.setProperty("--p", q.toFixed(3));
        const lit = Math.max(0, Math.min(words.length, Math.floor(q * (words.length + 1.5) - .2)));
        words.forEach((w, i) => w.classList.toggle("is-on", i < lit));
        if (wordCount) wordCount.textContent = String(lit).padStart(2, "0");
      }

      const vh = window.innerHeight;
      revealNodes.forEach((el) => {
        if (el.classList.contains("is-in")) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * .93 && r.bottom > 0) el.classList.add("is-in");
      });
      parallax.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const offset = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.transform = `translate3d(0, ${(Math.max(-1, Math.min(1, offset)) * -22).toFixed(1)}px, 0)`;
      });
    }

    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* ================================================================ 章节里的小机关 */

  function initMagneticType() {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    $$(".chapter-head h2").forEach((h) => {
      const chars = Array.from(h.textContent.trim());
      h.textContent = "";
      chars.forEach((ch) => {
        const s = document.createElement("span");
        s.className = "mag-char";
        s.textContent = ch;
        h.appendChild(s);
      });
      const magHint = document.createElement("span");
      magHint.className = "mag-hint";
      magHint.textContent = "MOVE YOUR CURSOR INTO THE TYPE · 把鼠标移进来";
      h.appendChild(magHint);
      const spans = $$(".mag-char", h);
      h.addEventListener("pointermove", (e) => {
        const hr = h.getBoundingClientRect();
        spans.forEach((s) => {
          const cx = hr.left + s.offsetLeft + s.offsetWidth / 2;
          const cy = hr.top + s.offsetTop + s.offsetHeight / 2;
          const dx = e.clientX - cx, dy = e.clientY - cy;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 110) {
            const f = 1 - d / 110;
            s.style.transform = `translate(${(dx * f * .22).toFixed(1)}px, ${(dy * f * .22).toFixed(1)}px) rotate(${(dx * f * .07).toFixed(1)}deg)`;
            s.style.color = "var(--lime)";
          } else {
            s.style.transform = "";
            s.style.color = "";
          }
        });
      });
      h.addEventListener("pointerleave", () => spans.forEach((s) => { s.style.transform = ""; s.style.color = ""; }));
    });
  }

  function initSignalTuner() {
    const root = $("[data-tuner]");
    if (!root) return;
    const wave = $("[data-tuner-wave]", root);
    const input = $("[data-tuner-input]", root);
    const out = $("[data-tuner-readout]", root);
    if (!wave || !input) return;
    const ctx = wave.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, raf = 0;

    function resize() {
      const r = wave.getBoundingClientRect();
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      wave.width = Math.round(w * dpr);
      wave.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(now) {
      const v = Number(input.value);
      const freq = .016 + v * .0009;
      const amp = 7 + v * .2;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(240,242,236,.12)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
      for (let k = 0; k < 2; k++) {
        ctx.strokeStyle = k ? "rgba(43,69,255,.95)" : "rgba(217,255,43,.95)";
        ctx.lineWidth = k ? 1.2 : 1.6;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const env = Math.sin(Math.PI * x / w);
          const y = h / 2 + Math.sin(x * freq + now * .004 + k * 1.7) * amp * env
                    + Math.sin(x * freq * 2.3 - now * .003 + k) * amp * .22 * env;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    function loop(now) { draw(now); raf = requestAnimationFrame(loop); }
    function sync() {
      out.textContent = (Number(input.value) / 100).toFixed(2) + " Hz";
      if (reduce) draw(0);
    }
    input.addEventListener("input", sync);
    window.addEventListener("resize", () => { cancelAnimationFrame(raf); resize(); draw(0); if (!reduce) raf = requestAnimationFrame(loop); });
    resize();
    sync();
    if (!reduce) raf = requestAnimationFrame(loop);
  }

  function initScratch() {
    const root = $("[data-scratch]");
    if (!root) return;
    const cv = $("[data-scratch-canvas]", root);
    const readout = $("[data-scratch-readout]", root);
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let W = 0, H = 0, DPR = 1, drawing = false, moves = 0;

    function paint() {
      const r = cv.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      DPR = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#0a0d13";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(240,242,236,.09)";
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 22) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.fillStyle = "rgba(240,242,236,.42)";
      ctx.font = "10px monospace";
      ctx.fillText("SCRATCH AREA · HOLD + MOVE", 16, H - 14);
    }

    function erase(e) {
      const r = cv.getBoundingClientRect();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(e.clientX - r.left, e.clientY - r.top, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      if (++moves % 8 === 0) progress();
    }

    function progress() {
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < d.length; i += 64) { total++; if (d[i] < 90) clear++; }
      const pct = Math.round(clear / total * 100);
      if (readout) readout.textContent = pct + "%";
      root.classList.toggle("is-cleared", pct >= 78);
    }

    cv.addEventListener("pointerdown", (e) => { drawing = true; cv.setPointerCapture(e.pointerId); erase(e); });
    cv.addEventListener("pointermove", (e) => { if (drawing) erase(e); });
    const stop = () => { drawing = false; progress(); };
    cv.addEventListener("pointerup", stop);
    cv.addEventListener("pointercancel", stop);
    window.addEventListener("resize", () => { paint(); progress(); });
    paint();
  }

  /* ================================================================ 初始化 */

  initScrollMotion();
  initAmbientField();
  initSignalField();
  initMagneticType();
  initSignalTuner();
  initScratch();
  renderStage(currentProject);

  fetch("data/year-rings.json")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((data) => {
      RINGS = data.rings || [];
      renderMinidial();
      if (currentProject === "rings") renderStage(currentProject);
    })
    .catch(() => {
      $("[data-mini-album]").textContent = "未载入";
      if (currentProject === "rings") {
        stage.innerHTML = '<div class="stage-empty">年轮数据未载入，其余作品仍可查看。</div>';
      }
    });
})();
