/* YG DESIGN 作品集交互 */
(function () {
  "use strict";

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
    if (cover.ratio < 0.95 && cover.ratio >= 0.5) fit += " is-tall";
    if (i % 5 === 0 && cover.ratio > 1.9) b.className += " is-wide";
    b.innerHTML =
      '<div class="card__frame' + fit + '" style="background-image:url(' + cover.lqip + ')">' +
        '<span class="card__tag">' + item.catName + "</span>" +
        '<img src="img/' + cover.id + '.webp" alt="' + cover.alt + '" ' +
          'width="' + cover.w + '" height="' + cover.h + '" loading="lazy" decoding="async">' +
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

  function render(filter) {
    view = filter && filter !== "all"
      ? DATA.filter(function (d) { return d.category === filter; })
      : DATA.slice();

    grid.innerHTML = "";
    view.forEach(function (item, i) { grid.appendChild(cardEl(item, i)); });
    empty.hidden = view.length > 0;
  }

  /* ---------------- 筛选 ---------------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      chips.forEach(function (x) {
        x.classList.remove("is-on");
        x.setAttribute("aria-selected", "false");
      });
      c.classList.add("is-on");
      c.setAttribute("aria-selected", "true");
      render(c.getAttribute("data-filter"));
    });
  });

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

  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("is-stuck", y > 24);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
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

  /* ---------------- 启动 ---------------- */
  render("all");
})();
