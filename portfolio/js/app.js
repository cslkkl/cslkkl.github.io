/* KKL DESIGN 作品集交互 */
(function () {
  "use strict";

  // 只有确认能跑动效时才启用"标题遮罩揭示"这类会隐藏内容的动画，
  // 避免 JS 出错或动效被禁时标题永久不可见。
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("js-motion");
  }

  var DATA = window.CASES || [];
  var grid = document.getElementById("grid");
  var empty = document.getElementById("empty");
  var sheet = document.getElementById("sheet");
  var stage = document.getElementById("sStage");
  var dots = document.getElementById("sDots");
  var elIdx = document.getElementById("sIdx");
  var elTotal = document.getElementById("sTotal");
  var elCat = document.getElementById("sCat");
  var elTitle = document.getElementById("sTitle");
  var elSum = document.getElementById("sSum");
  var elBody = document.getElementById("sBody");
  var elHl = document.getElementById("sHl");
  var elSpecs = document.getElementById("sSpecs");
  var elLink = document.getElementById("sLink");
  var btnPrev = document.getElementById("sPrev");
  var btnNext = document.getElementById("sNext");
  var btnClose = document.getElementById("sClose");
  var fCat = document.getElementById("fCat");
  var fScene = document.getElementById("fScene");
  var hit = document.getElementById("hit");

  var view = [];       // 当前筛选后的列表
  var cur = 0;         // 当前案例索引
  var shot = 0;        // 当前图索引

  /* ---------------- 卡片渲染 ---------------- */
  function cardEl(item, i) {
    var b = document.createElement("button");
    b.className = "card";
    b.type = "button";
    b.style.animationDelay = Math.min(i * 55, 520) + "ms";
    b.setAttribute("data-id", item.id);

    var first = item.images[0];
    var cover = item.images.filter(function (x) { return x.id === item.cover; })[0] || first;
    var fit = (cover.ratio > 2.1 || cover.ratio < 0.5) ? " is-fit" : "";
    // 竖图封面统一走竖框，横图走横框，避免宽框里左右留白
    if (item.portrait) fit += " is-tall";
    if (i % 5 === 0 && cover.ratio > 1.9) b.className += " is-wide";
    b.innerHTML =
      '<div class="card__frame' + fit + '" style="background-image:url(' + cover.lqip + ')">' +
        '<span class="card__tag">' + item.catName + "</span>" +
        '<img src="img/' + cover.id + '.webp" alt="' + cover.alt + '" ' +
          'width="' + cover.w + '" height="' + cover.h + '" loading="lazy" decoding="async">' +
        '<span class="card__spot" aria-hidden="true"></span>' +
      "</div>" +
      '<div class="card__foot">' +
        '<span class="card__meta">' +
          '<span class="card__t">' + item.title + "</span>" +
          '<span class="card__d">' + item.discipline + "</span>" +
        "</span>" +
        '<span class="card__go">看详情</span>' +
      "</div>";

    b.addEventListener("click", function () { open(i); });
    return b;
  }

  function render() {
    view = DATA.filter(function (d) {
      return (curCat === "all" || d.category === curCat) &&
             (curScene === "all" || d.scene === curScene);
    });

    // FLIP：先把现有卡片的位置记下来，重排后从旧位置滑到新位置
    var before = {};
    Array.prototype.forEach.call(grid.children, function (el) {
      before[el.getAttribute("data-id")] = el.getBoundingClientRect();
    });

    grid.innerHTML = "";
    view.forEach(function (item, i) { grid.appendChild(cardEl(item, i)); });
    empty.hidden = view.length > 0;
    hit.textContent = view.length
      ? "共 " + view.length + " 件"
      : "";

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && Object.keys(before).length) {
      Array.prototype.forEach.call(grid.children, function (el) {
        var id = el.getAttribute("data-id");
        var prev = before[id];
        if (!prev) return;                       // 新出现的卡片走自己的入场动画
        var now = el.getBoundingClientRect();
        var dx = prev.left - now.left;
        var dy = prev.top - now.top;
        if (!dx && !dy) return;                  // 位置没变就不动
        el.style.animation = "none";
        el.style.opacity = "1";
        el.style.transition = "none";
        el.style.transform = "translate(" + dx + "px," + dy + "px)";
        requestAnimationFrame(function () {
          el.style.transition = "transform 0.62s cubic-bezier(0.22, 1, 0.36, 1)";
          el.style.transform = "translate(0,0)";
        });
        el.addEventListener("transitionend", function done() {
          el.style.transition = "";
          el.style.transform = "";
          el.removeEventListener("transitionend", done);
        });
      });
    }
  }

  /* ---------------- 双轴筛选 ---------------- */
  var curCat = "all";
  var curScene = "all";

  function buildFilters() {
    var catOrder = ["all", "print", "wall", "screen", "web"];
    var catLabel = { all: "全部" };
    var catN = { all: DATA.length };
    DATA.forEach(function (d) {
      catLabel[d.category] = d.catName;
      catN[d.category] = (catN[d.category] || 0) + 1;
    });

    catOrder.forEach(function (k) {
      if (k !== "all" && !catN[k]) return;
      var b = document.createElement("button");
      b.className = "chip" + (k === "all" ? " is-on" : "");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", k === "all" ? "true" : "false");
      b.setAttribute("data-k", k);
      b.innerHTML = (catLabel[k] || k) + "<i>" + catN[k] + "</i>";
      b.addEventListener("click", function () {
        curCat = k;
        sync(this);
        render();
      });
      fCat.appendChild(b);
    });

    var sceneN = { all: DATA.length };
    var sceneLabel = { all: "全部" };
    DATA.forEach(function (d) {
      if (!d.scene) return;
      sceneLabel[d.scene] = d.sceneName || d.scene;
      sceneN[d.scene] = (sceneN[d.scene] || 0) + 1;
    });
    var sceneKeys = ["all"].concat(
      Object.keys(sceneN).filter(function (k) { return k !== "all"; })
    );

    sceneKeys.forEach(function (k) {
      var b = document.createElement("button");
      b.className = "chip" + (k === "all" ? " is-on" : "");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", k === "all" ? "true" : "false");
      b.setAttribute("data-k", k);
      b.innerHTML = (sceneLabel[k] || k) + "<i>" + sceneN[k] + "</i>";
      b.addEventListener("click", function () {
        curScene = k;
        sync(this);
        render();
      });
      fScene.appendChild(b);
    });

    function sync(el) {
      Array.prototype.forEach.call(
        el.parentNode.querySelectorAll(".chip"),
        function (x) {
          x.classList.remove("is-on");
          x.setAttribute("aria-selected", "false");
        }
      );
      el.classList.add("is-on");
      el.setAttribute("aria-selected", "true");
    }
  }

  /* ---------------- 详情 ---------------- */
  function drawShot() {
    var item = view[cur];
    var im = item.images[shot];
    stage.innerHTML =
      '<img src="img/' + im.id + '.webp" alt="' + im.alt + '" ' +
      'width="' + im.w + '" height="' + im.h + '" decoding="async">';

    dots.innerHTML = "";
    item.images.forEach(function (x, i) {
      var d = document.createElement("button");
      d.className = "dot" + (i === shot ? " is-on" : "");
      d.type = "button";
      d.textContent = "0" + (i + 1);
      d.setAttribute("role", "tab");
      d.setAttribute("aria-selected", i === shot ? "true" : "false");
      d.addEventListener("click", function () { shot = i; drawShot(); });
      dots.appendChild(d);
    });
  }

  function fill() {
    var item = view[cur];
    elIdx.textContent = ("0" + (cur + 1)).slice(-2);
    elTotal.textContent = view.length;
    elCat.textContent = item.catName + " · " + item.discipline;
    elTitle.textContent = item.title;
    elSum.textContent = item.summary;
    elBody.textContent = item.body;

    elHl.innerHTML = item.highlights
      .map(function (h) { return "<li>" + h + "</li>"; })
      .join("");

    elSpecs.innerHTML = item.specs
      .map(function (s) { return "<div><dt>" + s.k + "</dt><dd>" + s.v + "</dd></div>"; })
      .join("");

    if (item.link) {
      elLink.hidden = false;
      elLink.href = item.link;
    } else {
      elLink.hidden = true;
      elLink.removeAttribute("href");
    }

    btnPrev.disabled = cur === 0;
    btnNext.disabled = cur === view.length - 1;
    // 单张图的案例不用给页码点
    dots.hidden = item.images.length < 2;

    drawShot();
  }

  function open(i) {
    cur = i;
    shot = 0;
    fill();
    document.body.classList.add("is-locked");
    if (typeof sheet.showModal === "function") sheet.showModal();
    else sheet.setAttribute("open", "");
    document.querySelector(".media__stage").scrollTop = 0;
  }

  function close() {
    if (typeof sheet.close === "function") sheet.close();
    else sheet.removeAttribute("open");
    document.body.classList.remove("is-locked");
  }

  function step(n) {
    var next = cur + n;
    if (next < 0 || next >= view.length) return;
    cur = next;
    shot = 0;
    fill();
    document.querySelector(".media__stage").scrollTop = 0;
  }

  btnClose.addEventListener("click", close);
  btnPrev.addEventListener("click", function () { step(-1); });
  btnNext.addEventListener("click", function () { step(1); });
  sheet.addEventListener("close", function () {
    document.body.classList.remove("is-locked");
  });
  sheet.addEventListener("click", function (e) {
    if (e.target === sheet) close();
  });
  document.addEventListener("keydown", function (e) {
    if (!sheet.open) return;
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  /* ---------------- 导航 / 进度 ---------------- */
  var nav = document.getElementById("nav");
  var bar = document.querySelector("#progress i");
  var callbar = document.querySelector(".callbar");
  var contactEl = document.getElementById("contact");

  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("is-stuck", y > 24);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";

    // 手机联系条：离开首屏后出现；滚到联系区附近时收起，避免重复占位
    if (callbar) {
      var nearContact = false;
      if (contactEl) {
        var r = contactEl.getBoundingClientRect();
        nearContact = r.top < window.innerHeight * 0.75 && r.bottom > 0;
      }
      callbar.classList.toggle("is-on", y > 500 && !nearContact);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------- 首屏叠卡鼠标视差 ---------------- */
  var stack = document.querySelector(".hero__stack");
  if (stack && window.matchMedia("(hover: hover)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var cards = Array.prototype.slice.call(stack.querySelectorAll(".stack__card"));
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;

    stack.addEventListener("mousemove", function (e) {
      var r = stack.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    stack.addEventListener("mouseleave", function () {
      tx = 0; ty = 0;
      if (!raf) raf = requestAnimationFrame(loop);
    });

    function loop() {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      cards.forEach(function (c, i) {
        var d = (i + 1) * 9;
        c.style.transform =
          "translate3d(" + (-cx * d).toFixed(2) + "px," + (-cy * d).toFixed(2) + "px,0) " +
          "rotateY(" + (cx * 5).toFixed(2) + "deg) rotateX(" + (-cy * 5).toFixed(2) + "deg)";
      });
      if (Math.abs(cx - tx) > 0.001 || Math.abs(cy - ty) > 0.001) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    }
  }

  /* ---------------- 卡片：跟随光标的高光 ---------------- */
  (function spotlight() {
    if (!window.matchMedia("(hover: hover)").matches) return;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    grid.addEventListener("pointermove", function (e) {
      var frame = e.target.closest && e.target.closest(".card__frame");
      if (!frame) return;
      var r = frame.getBoundingClientRect();
      frame.style.setProperty("--mx", (e.clientX - r.left) + "px");
      frame.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  })();

  /* ---------------- 按钮磁吸 ---------------- */
  (function magnetic() {
    if (!window.matchMedia("(hover: hover)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    Array.prototype.forEach.call(document.querySelectorAll(".btn"), function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) / r.width;
        var dy = (e.clientY - r.top - r.height / 2) / r.height;
        btn.style.transform =
          "translate(" + (dx * 7).toFixed(2) + "px," + (dy * 5).toFixed(2) + "px)";
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.transform = "";
      });
    });
  })();

  /* ---------------- 滚动入场 ---------------- */
  var targets = Array.prototype.slice.call(document.querySelectorAll(".sec__head, .cell, .steps li, .contact > *"));
  targets.forEach(function (t) { t.classList.add("rise"); });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0 });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add("in"); });
  }

  // 兜底：深链直达或锚点跳转时，2.2 秒内没进过视口的元素直接显示，不留空白
  setTimeout(function () {
    targets.forEach(function (t) { t.classList.add("in"); });
  }, 2200);

  /* ---------------- 数字条滚动计数 ---------------- */
  (function countUp() {
    var els = Array.prototype.slice.call(document.querySelectorAll(".tape__row b"));
    if (!els.length) return;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    els.forEach(function (el) {
      el.dataset.target = el.textContent.trim();
    });

    function run(el) {
      var to = parseInt(el.dataset.target, 10);
      if (isNaN(to)) return;
      if (reduce) { el.textContent = to; return; }
      var from = 0, dur = 1100, t0 = 0;
      function tick(t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        // easeOutExpo：快到慢，末位稳稳停住
        var e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        el.textContent = Math.round(from + (to - from) * e);
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = to;
      }
      requestAnimationFrame(tick);
    }

    if ("IntersectionObserver" in window) {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            run(en.target);
            io2.unobserve(en.target);
          }
        });
      }, { threshold: 0.6 });
      els.forEach(function (el) { el.textContent = "0"; io2.observe(el); });
    }
  })();

  /* ---------------- 启动 ---------------- */
  buildFilters();
  render();
})();
