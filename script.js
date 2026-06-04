(() => {
  "use strict";

  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const storage = {
    get(key) {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, val) {
      try { localStorage.setItem(key, val); } catch {}
    }
  };

  // Email regex (адекватний для фронтенду)
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

  document.addEventListener("DOMContentLoaded", () => {
    // 1) Sticky header (додаємо клас при скролі)
    const header = qs(".header");
    const onScrollHeader = () => {
      if (!header) return;
      header.classList.toggle("header--scrolled", window.scrollY > 10);
    };
    onScrollHeader();
    window.addEventListener("scroll", onScrollHeader, { passive: true });

    // 2) Slider (Splide) — будь-яка секція
    if (window.Splide) {
      const sliderEl = qs(".splide");
      if (sliderEl) {
        const splide = new Splide(sliderEl, {
          type: "loop",
          perPage: 1,
          gap: "12px",
          autoplay: true,
          interval: 3500,
          pauseOnHover: true,
          pagination: true,
          arrows: true,
          drag: true,
          breakpoints: {
            768: { perPage: 1 },
            1024: { perPage: 2 }
          }
        });
        splide.mount();
      }
    }

    // 3) Cookie Bar (закриття/прийняття -> localStorage)
    const cookieBar = qs("#cookieBar");
    const cookieAccept = qs("#cookieAccept");
    const cookieClose = qs("#cookieClose");
    const COOKIE_KEY = "cookie_bar_closed";

    if (cookieBar) {
      const closed = storage.get(COOKIE_KEY) === "1";
      if (!closed) cookieBar.hidden = false;

      const closeCookie = (mode) => {
        storage.set(COOKIE_KEY, "1");
        if (mode) storage.set("cookie_choice", mode); // "accepted" або "closed"
        cookieBar.hidden = true;
      };

      cookieAccept?.addEventListener("click", () => closeCookie("accepted"));
      cookieClose?.addEventListener("click", () => closeCookie("closed"));
    }

    // 4) Go TOP (з’являється після 1-го екрану)
    const goTop = qs("#goTop");
    const hero = qs(".hero");
    if (goTop) {
      const showBtn = (show) => goTop.classList.toggle("is-visible", !!show);

      if (hero && "IntersectionObserver" in window) {
        const io = new IntersectionObserver(
          (entries) => {
            const isHeroVisible = entries[0]?.isIntersecting;
            showBtn(!isHeroVisible);
          },
          { threshold: 0.01 }
        );
        io.observe(hero);
      } else {
        const vh = () => window.innerHeight || 700;
        const onScroll = () => showBtn(window.scrollY > vh());
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
      }

      goTop.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // 5) Burger menu (offcanvas left/right) + overlay + ESC
    const burger = qs("#burger");
    const mobileMenu = qs("#mobileMenu");
    const menuOverlay = qs("#menuOverlay");
    const body = document.body;

    const openMenu = () => {
      if (!mobileMenu || !menuOverlay) return;
      mobileMenu.classList.add("is-open");
      mobileMenu.setAttribute("aria-hidden", "false");
      menuOverlay.hidden = false;
      burger?.setAttribute("aria-expanded", "true");
      body.classList.add("no-scroll");
    };

    const closeMenu = () => {
      if (!mobileMenu || !menuOverlay) return;
      mobileMenu.classList.remove("is-open");
      mobileMenu.setAttribute("aria-hidden", "true");
      menuOverlay.hidden = true;
      burger?.setAttribute("aria-expanded", "false");
      body.classList.remove("no-scroll");
    };

    burger?.addEventListener("click", () => {
      if (!mobileMenu) return;
      const isOpen = mobileMenu.classList.contains("is-open");
      isOpen ? closeMenu() : openMenu();
    });

    menuOverlay?.addEventListener("click", closeMenu);
    qs("[data-menu-close]")?.addEventListener("click", closeMenu);

    // Закривати меню при кліку на пункт
    if (mobileMenu) {
      mobileMenu.addEventListener("click", (e) => {
        const a = e.target.closest("a");
        if (a) closeMenu();
      });
    }

    // 6) Мінімальні анімації при першому скролі (без бібліотек)
    const animEls = qsa("[data-animate]");
    if (animEls.length && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-inview");
              obs.unobserve(entry.target); // тільки раз
            }
          });
        },
        { threshold: 0.12 }
      );
      animEls.forEach((el) => io.observe(el));
    } else {
      // fallback: одразу показати
      animEls.forEach((el) => el.classList.add("is-inview"));
    }

    // 7) Modal open/close + ESC
    const modal = qs("#modal");
    const modalOpenBtns = qsa("[data-modal-open]");
    const modalCloseBtns = qsa("[data-modal-close]");
    let lastFocus = null;

    const openModal = () => {
      if (!modal) return;
      lastFocus = document.activeElement;
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      body.classList.add("no-scroll");
      // фокус на перше поле
      const first = qs("input, button, textarea, select, [tabindex]:not([tabindex='-1'])", modal);
      first?.focus();
    };

    const closeModal = () => {
      if (!modal) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      body.classList.remove("no-scroll");
      if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    };

    modalOpenBtns.forEach((btn) => btn.addEventListener("click", openModal));
    modalCloseBtns.forEach((btn) => btn.addEventListener("click", closeModal));

    // 8) Email validation (regex) — модалка
    const modalForm = qs("#modalForm");
    const modalEmail = qs("#modalEmail");
    const modalEmailError = qs("#modalEmailError");

    const setEmailError = (msg) => {
      if (modalEmailError) modalEmailError.textContent = msg || "";
      if (modalEmail) modalEmail.setAttribute("aria-invalid", msg ? "true" : "false");
    };

    modalEmail?.addEventListener("input", () => setEmailError(""));

    modalForm?.addEventListener("submit", (e) => {
      e.preventDefault();

      const email = (modalEmail?.value || "").trim();
      if (!EMAIL_RE.test(email)) {
        setEmailError("Введіть коректний email (наприклад: name@example.com).");
        modalEmail?.focus();
        return;
      }

      setEmailError("");
      // Демонстраційна дія (без бекенду)
      storage.set("last_subscribe_email", email);
      closeModal();
      alert("Готово! Email збережено локально (демо).");
    });

    // 9) Theme toggle (опційно)
    const themeToggle = qs("#themeToggle");
    const THEME_KEY = "theme_mode";
    const applyTheme = (mode) => {
      const isLight = mode === "light";
      body.classList.toggle("theme--light", isLight);
      themeToggle?.setAttribute("aria-pressed", isLight ? "true" : "false");
      if (themeToggle) themeToggle.textContent = `Тема: ${isLight ? "Light" : "Dark"}`;
    };

    if (themeToggle) {
      const saved = storage.get(THEME_KEY);
      applyTheme(saved || "dark");

      themeToggle.addEventListener("click", () => {
        const nowLight = body.classList.contains("theme--light");
        const next = nowLight ? "dark" : "light";
        storage.set(THEME_KEY, next);
        applyTheme(next);
      });
    }

    // 10) Countdown timer (опційно)
    const cd = qs("[data-countdown]");
    if (cd) {
      const targetStr = cd.getAttribute("data-countdown") || "";
      const target = new Date(targetStr);
      const dd = qs("[data-dd]", cd);
      const hh = qs("[data-hh]", cd);
      const mm = qs("[data-mm]", cd);
      const ss = qs("[data-ss]", cd);

      const pad = (n) => String(n).padStart(2, "0");

      const tick = () => {
        const now = new Date();
        let diff = target.getTime() - now.getTime();

        if (!Number.isFinite(diff)) return;

        if (diff <= 0) {
          dd && (dd.textContent = "00");
          hh && (hh.textContent = "00");
          mm && (mm.textContent = "00");
          ss && (ss.textContent = "00");
          cd.textContent = "Подія вже настала ✅";
          clearInterval(timer);
          return;
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        diff -= days * (1000 * 60 * 60 * 24);
        const hours = Math.floor(diff / (1000 * 60 * 60));
        diff -= hours * (1000 * 60 * 60);
        const mins = Math.floor(diff / (1000 * 60));
        diff -= mins * (1000 * 60);
        const secs = Math.floor(diff / 1000);

        dd && (dd.textContent = pad(days));
        hh && (hh.textContent = pad(hours));
        mm && (mm.textContent = pad(mins));
        ss && (ss.textContent = pad(secs));
      };

      tick();
      const timer = setInterval(tick, 1000);
    }

    // Global ESC: закриває меню/модалку
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      // якщо відкрита модалка — закрити
      if (modal?.classList.contains("is-open")) closeModal();
      // якщо відкрите меню — закрити
      if (mobileMenu?.classList.contains("is-open")) closeMenu();
    });
  });
})();