/* =====================================================================
   script.js — การทำงานของหน้าเว็บ (ปกติไม่ต้องแก้)
   1) ช่องรูปภาพ (slot)   2) เมนูหลัก   3) สไลด์ข่าว
   4) แนะนำหน่วยงาน       5) ผู้ใช้งาน/ออกจากระบบ   6) อื่นๆ
   ===================================================================== */
(function () {
  "use strict";

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- 1) ช่องรูปภาพ: ถ้าไม่มีไฟล์รูป ให้ซ่อน <img> แล้วโชว์กรอบประ ---------- */
  function markImage(img) {
    const slot = img.closest(".slot");
    if (!slot) return;
    const ok = img.complete && img.naturalWidth > 0;
    img.hidden = !ok && img.complete;       // โหลดเสร็จแต่เสีย -> ซ่อน
    slot.classList.toggle("has-img", ok);
  }
  // 'load' / 'error' ไม่ bubble จึงฟังแบบ capture
  document.addEventListener("load",  e => { if (e.target.tagName === "IMG") markImage(e.target); }, true);
  document.addEventListener("error", e => { if (e.target.tagName === "IMG") { e.target.hidden = true; e.target.closest(".slot")?.classList.remove("has-img"); } }, true);
  $$(".slot img").forEach(markImage);

  /* ---------- ลิงก์ที่ยังไม่ได้ใส่ปลายทาง (href="#") ไม่ต้องเด้งขึ้นบนสุด ---------- */
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href="#"]');
    if (a) e.preventDefault();
  });

  /* ---------- 2) เมนูหลัก ---------- */
  const navToggle = $("#navToggle");
  const navList   = $("#navList");
  const mq        = window.matchMedia("(min-width: 1101px)");

  function closeAllMenus(except) {
    $$(".nav-item.open").forEach(li => {
      if (li !== except) { li.classList.remove("open"); $(".nav-top", li).setAttribute("aria-expanded", "false"); }
    });
  }
  navToggle.addEventListener("click", () => {
    const open = navList.classList.toggle("show");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  $$(".nav-top").forEach(btn => {
    btn.addEventListener("click", e => {
      e.stopPropagation();
      const li = btn.parentElement;
      const willOpen = !li.classList.contains("open");
      closeAllMenus(li);
      li.classList.toggle("open", willOpen);
      btn.setAttribute("aria-expanded", String(willOpen));
    });
  });
  document.addEventListener("click", () => closeAllMenus());
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeAllMenus(); } });
  // เลือกเมนูแล้วพับเมนูมือถือเก็บ
  $$(".dropdown a").forEach(a => a.addEventListener("click", () => {
    closeAllMenus();
    if (!mq.matches) { navList.classList.remove("show"); navToggle.setAttribute("aria-expanded", "false"); }
  }));
  mq.addEventListener("change", () => { navList.classList.remove("show"); closeAllMenus(); });

  /* ---------- 3) สไลด์ข่าว ---------- */
  (function slider() {
    const root = $("#slider");
    if (!root) return;
    const track  = $(".slides", root);
    const slides = $$(".slide", root);
    const dotsEl = $("#dots");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let index = 0, timer = null;

    slides.forEach((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "ไปยังสไลด์ที่ " + (i + 1));
      b.addEventListener("click", () => { go(i); restart(); });
      dotsEl.appendChild(b);
    });
    const dots = $$("button", dotsEl);

    function go(i) {
      index = (i + slides.length) % slides.length;
      track.style.transform = "translateX(" + (-100 * index) + "%)";
      slides.forEach((s, k) => s.setAttribute("aria-hidden", String(k !== index)));
      dots.forEach((d, k) => d.classList.toggle("on", k === index));
    }
    function start()   { if (!reduce) timer = setInterval(() => go(index + 1), 5000); }
    function stop()    { clearInterval(timer); }
    function restart() { stop(); start(); }

    $(".s-prev", root).addEventListener("click", () => { go(index - 1); restart(); });
    $(".s-next", root).addEventListener("click", () => { go(index + 1); restart(); });
    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", start);
    root.addEventListener("focusin", stop);
    root.addEventListener("focusout", start);

    // ปัดนิ้วบนมือถือ
    let x0 = null;
    root.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); restart(); }
      x0 = null;
    });

    go(0); start();
  })();

  /* ---------- 4) แนะนำหน่วยงาน (จากโปรเจกต์เดิม) ---------- */
  (function departments() {
    if (typeof departmentsData === "undefined") return;
    const select = $("#department");
    const card   = $("#info-card");
    const hint   = $("#dept-hint");
    if (!select) return;

    function show(key) {
      const data = departmentsData[key];
      if (!data) { card.hidden = true; hint.hidden = false; return; }

      $("#dept-title").textContent = data.title;
      const img = $("#dept-img");
      img.hidden = false;
      img.closest(".slot").classList.remove("has-img");
      img.src = data.image;

      const ul = $("#dept-duties");
      ul.replaceChildren(...data.duties.map(t => { const li = document.createElement("li"); li.textContent = t; return li; }));

      const tbody = $("#dept-table");
      tbody.replaceChildren(...data.staff.map(p => {
        const tr = document.createElement("tr");
        const tdPos = document.createElement("td"); tdPos.textContent = p.position;
        const tdName = document.createElement("td"); tdName.textContent = p.name;
        const tdTel = document.createElement("td");
        const a = document.createElement("a");
        a.href = "tel:" + p.phone.replace(/[^0-9+]/g, "");
        a.textContent = p.phone.trim();
        tdTel.appendChild(a);
        tr.append(tdPos, tdName, tdTel);
        return tr;
      }));

      card.hidden = false;
      hint.hidden = true;
    }

    select.addEventListener("change", () => show(select.value));

    // เมนู "ส่วนงาน" -> เลือกหน่วยงานให้อัตโนมัติ
    $$("a[data-dept]").forEach(a => a.addEventListener("click", () => {
      select.value = a.dataset.dept;
      show(a.dataset.dept);
    }));
  })();

  /* ---------- 5) ผู้ใช้งาน (login จำลองด้วย localStorage) ---------- */
  (function auth() {
    const area = $("#authArea");
    if (!area) return;
    let user = null;
    try { user = localStorage.getItem("loggedInUser"); } catch (e) { /* บล็อกการเก็บข้อมูล */ }
    if (!user) return;   // ยังไม่ล็อกอิน: คงปุ่ม "เข้าสู่ระบบ / สมัครใช้งาน" ไว้

    area.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = "user-menu-wrapper";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "user-profile-btn";
    btn.setAttribute("aria-haspopup", "true");
    btn.setAttribute("aria-expanded", "false");

    const avatar = document.createElement("span");
    avatar.className = "user-avatar";
    avatar.textContent = Array.from(user)[0] || "U";
    const name = document.createElement("span");
    name.className = "user-name";
    name.textContent = user;
    const arrow = document.createElement("span");
    arrow.className = "arrow";
    arrow.textContent = "▼";
    btn.append(avatar, name, arrow);

    const dd = document.createElement("div");
    dd.className = "user-dropdown";
    const out = document.createElement("button");
    out.type = "button";
    out.className = "logout-btn";
    out.textContent = "ออกจากระบบ";
    dd.appendChild(out);
    wrap.append(btn, dd);
    area.appendChild(wrap);

    btn.addEventListener("click", e => {
      e.stopPropagation();
      const open = dd.classList.toggle("show");
      btn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", () => { dd.classList.remove("show"); btn.setAttribute("aria-expanded", "false"); });
    out.addEventListener("click", () => {
      try { localStorage.removeItem("loggedInUser"); } catch (e) {}
      alert("ออกจากระบบเรียบร้อยแล้ว");
      window.location.href = "login.html";
    });
  })();

  /* ---------- 6) อื่นๆ: ปีลิขสิทธิ์ (พ.ศ.) และปุ่มกลับขึ้นบน ---------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear() + 543);

  const toTop = $("#toTop");
  if (toTop) {
    const onScroll = () => { toTop.hidden = window.scrollY < 600; };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
})();
