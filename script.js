// Утренние привычки — лендинг. Чистый vanilla JS, без сборки и фреймворков.
// Логика демо-телефона — перенос Component.renderVals() из утверждённого макета
// (site-redesign/reference/landing-design.dc.html), просто без слоя дизайн-редактора:
// тот же порядок действий 1:1, см. комментарии у каждого кусочка.

(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------------
   * Демо-телефон
   * ------------------------------------------------------------------- */

  var CHARACTERS = [
    { id: "cat", name: "Котёнок" },
    { id: "dog", name: "Щенок" },
    { id: "fox", name: "Лисёнок" },
    { id: "dino", name: "Динозаврик" }
  ];
  var TASK_NAMES = ["Почистить зубы", "Принять душ", "Заправить кровать", "Убрать игрушки"];
  var TASK_SLUGS = ["teeth", "shower", "bed", "room"];
  // Лисёнок выбран по умолчанию — как ci:2 в утверждённом макете.
  var DEFAULT_CHARACTER_INDEX = 2;

  var phone = document.querySelector("[data-phone]");
  if (phone) initPhone(phone);

  function initPhone(root) {
    var video = root.querySelector("[data-phone-video]");
    var soundBtn = root.querySelector("[data-phone-sound]");
    var dotsWrap = root.querySelector("[data-phone-dots]");
    var weekWrap = root.querySelector("[data-phone-week]");
    var weekTotalEl = root.querySelector("[data-phone-week-total]");
    var stageGreeting = root.querySelector("[data-stage='greeting']");
    var stageTask = root.querySelector("[data-stage='task']");
    var stageWin = root.querySelector("[data-stage='win']");
    var yesBtns = root.querySelectorAll("[data-phone-yes]");
    var laterBtn = root.querySelector("[data-phone-later]");
    var resetBtn = root.querySelector("[data-phone-reset]");
    var chipsWrap = root.querySelector("[data-phone-chars]");
    var confettiWrap = root.querySelector("[data-phone-confetti]");

    var state = {
      ci: DEFAULT_CHARACTER_INDEX,
      stage: "greeting", // greeting | task | win
      step: 0,
      celebrating: false,
      wobble: 0,
      soundOn: false
    };
    var celebrateTimer = null;
    var laterAudio = null;

    function videoFor() {
      var char = CHARACTERS[state.ci];
      if (state.stage === "greeting") return "/video/greet-" + char.id + ".mp4";
      if (state.stage === "win") return "/video/win-" + char.id + ".mp4";
      var vi = state.celebrating ? state.step - 1 : state.step;
      if (vi > 3) vi = 3;
      if (vi < 0) vi = 0;
      return "/video/p-" + char.id + "-" + TASK_SLUGS[vi] + ".mp4";
    }

    function render() {
      // Видео сцены — меняем src только когда он реально изменился, иначе видео
      // перезапускается с нуля на каждый ререндер (например, при смене wobble).
      var nextSrc = videoFor();
      if (!video.src || video.src.indexOf(nextSrc) === -1) {
        video.src = nextSrc;
        video.muted = !state.soundOn;
        var playPromise = video.play();
        if (playPromise && playPromise.catch) playPromise.catch(function () {});
      }
      var char = CHARACTERS[state.ci];
      video.setAttribute(
        "aria-label",
        state.stage === "greeting"
          ? char.name + " здоровается"
          : state.stage === "win"
          ? char.name + " радуется: утро готово"
          : char.name + ": " + TASK_NAMES[state.step]
      );

      soundBtn.textContent = state.soundOn ? "🔇 Выключить звук" : "🔊 Включить звук";
      soundBtn.setAttribute("aria-pressed", String(state.soundOn));

      stageGreeting.hidden = state.stage !== "greeting";
      stageTask.hidden = state.stage !== "task";
      stageWin.hidden = state.stage !== "win";

      // Точки прогресса (4) — дни/задачи, выполненные сегодня в демо.
      var doneToday = state.stage === "win" ? 4 : state.stage === "task" ? Math.min(state.step, 4) : 0;
      var dotEls = dotsWrap.children;
      for (var i = 0; i < dotEls.length; i++) {
        var filled = i < doneToday;
        var current = state.stage === "task" && !state.celebrating && i === state.step;
        dotEls[i].style.background = filled || current ? "#FEC237" : "#E7E8F1";
      }

      // Мини-календарь недели сверху телефона — тот же расчёт, что в макете:
      // пн–ср фиксированные демо-данные, сегодня (чт) — живой счётчик doneToday.
      renderWeek(doneToday);

      // Кнопка «Ещё нет» — покачивание переключением класса (тот же приём, что в
      // макете: имя класса меняется каждый раз, чтобы анимация триггерилась заново
      // даже при одинаковой последовательности нажатий).
      laterBtn.classList.remove("shake1", "shake2");
      if (state.wobble > 0) {
        laterBtn.classList.add(state.wobble % 2 ? "shake1" : "shake2");
      }

      // Чипы выбора героя.
      var chipEls = chipsWrap.children;
      for (var c = 0; c < chipEls.length; c++) {
        chipEls[c].classList.toggle("is-active", c === state.ci);
      }

      if (state.celebrating || state.stage === "win") showConfetti();
    }

    function renderWeek(doneToday) {
      var past = [4, 3, 4]; // пн, вт, ср — фиксированные демо-данные
      var labels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
      var total = 0;
      var dayEls = weekWrap.children;
      for (var di = 0; di < 7; di++) {
        var isToday = di === 3;
        var isFuture = di > 3;
        var done = di < 3 ? past[di] : isToday ? doneToday : 0;
        total += done;
        var dayEl = dayEls[di];
        dayEl.style.borderColor = isToday ? "#F6B93B" : "transparent";
        dayEl.style.opacity = isFuture ? ".5" : "1";
        var cellEls = dayEl.querySelectorAll("[data-week-cell]");
        for (var k = 0; k < cellEls.length; k++) {
          var filled = k < done;
          cellEls[k].setAttribute("fill", filled ? "#F6B93B" : "#ECE7F2");
          cellEls[k].classList.toggle("pop", isToday && state.celebrating && k === done - 1);
        }
      }
      weekTotalEl.textContent = "⭐ " + total + " из 28";
    }

    function showConfetti() {
      confettiWrap.innerHTML = "";
      if (reduceMotion) return;
      var colors = ["#FF7A3D", "#FFC53D", "#7C9CFF", "#5FA35A", "#F28AB2"];
      for (var i = 0; i < 30; i++) {
        var span = document.createElement("span");
        span.className = "confetti";
        span.style.left = (i * 37) % 100 + "%";
        span.style.background = colors[i % 5];
        span.style.animationDelay = (i % 8) * 0.07 + "s";
        span.style.setProperty("--r", i * 29 + "deg");
        confettiWrap.appendChild(span);
      }
      window.setTimeout(function () {
        confettiWrap.innerHTML = "";
      }, 2300);
    }

    function yes() {
      if (state.celebrating) return;
      if (state.stage === "greeting") {
        state.stage = "task";
        state.step = 0;
        render();
        return;
      }
      var cur = state.step;
      state.step = cur + 1;
      state.celebrating = true;
      render();
      window.clearTimeout(celebrateTimer);
      celebrateTimer = window.setTimeout(function () {
        state.celebrating = false;
        if (cur + 1 >= 4) state.stage = "win";
        render();
      }, 1600);
    }

    function later() {
      try {
        if (!laterAudio) laterAudio = new Audio("/sounds/clock_boy.mp3");
        laterAudio.currentTime = 0;
        var p = laterAudio.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
      state.wobble = (state.wobble || 0) + 1;
      render();
    }

    function reset() {
      window.clearTimeout(celebrateTimer);
      state.stage = "greeting";
      state.step = 0;
      state.celebrating = false;
      render();
    }

    function toggleSound() {
      state.soundOn = !state.soundOn;
      video.muted = !state.soundOn;
      if (state.soundOn) {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
      render();
    }

    for (var y = 0; y < yesBtns.length; y++) yesBtns[y].addEventListener("click", yes);
    laterBtn.addEventListener("click", later);
    resetBtn.addEventListener("click", reset);
    soundBtn.addEventListener("click", toggleSound);

    var chipEls0 = chipsWrap.children;
    for (var ci = 0; ci < chipEls0.length; ci++) {
      (function (index) {
        chipEls0[index].addEventListener("click", function () {
          window.clearTimeout(celebrateTimer);
          state.ci = index;
          state.stage = "greeting";
          state.step = 0;
          state.celebrating = false;
          render();
        });
      })(ci);
    }

    // Автозапуск первого видео может быть заблокирован браузером (например, если
    // вкладка открыта в фоне) — не считаем это сбоем, видео просто стоит на постере.
    render();
  }

  /* ---------------------------------------------------------------------
   * Панель недели (блок «Для родителей») — независимый мини-виджет,
   * фиксированные демо-данные, не связан с демо-телефоном.
   * ------------------------------------------------------------------- */

  var panel = document.querySelector("[data-week-panel]");
  if (panel) initWeekPanel(panel);

  function initWeekPanel(root) {
    var toggle = root.querySelector("[data-week-panel-toggle]");
    var track = root.querySelector("[data-week-panel-track]");
    var knob = root.querySelector("[data-week-panel-knob]");
    var confirmBtn = root.querySelector("[data-week-panel-confirm]");
    var doneBanner = root.querySelector("[data-week-panel-done]");

    var checkOn = true;
    var confirmed = false;

    function render() {
      toggle.setAttribute("aria-pressed", String(checkOn));
      track.style.background = checkOn ? "#0B312B" : "#D8CFC0";
      knob.style.left = checkOn ? "23px" : "3px";
      confirmBtn.hidden = !checkOn;
      doneBanner.hidden = checkOn;
      var isNarrow = window.matchMedia && window.matchMedia("(max-width: 420px)").matches;
      var confirmedLabel = isNarrow ? "Подтверждено ✓" : "Подтверждено ✓ Награда разблокирована";
      confirmBtn.textContent = confirmed ? confirmedLabel : "Подтвердить всё";
      confirmBtn.style.background = confirmed ? "#9FD49A" : "#FFC53D";
    }

    toggle.addEventListener("click", function () {
      checkOn = !checkOn;
      confirmed = false;
      render();
    });
    confirmBtn.addEventListener("click", function () {
      confirmed = true;
      render();
    });
    render();
  }

  /* ---------------------------------------------------------------------
   * Переключатель героинь (блок «Версия для девочек») — чипы меняют
   * src/poster ролика «убираем игрушки», независимо от демо-телефона.
   * ------------------------------------------------------------------- */

  var girlsVideo = document.querySelector("[data-girls-video]");
  if (girlsVideo) initGirlsSwitcher(girlsVideo);

  function initGirlsSwitcher(video) {
    var chars = document.querySelector("[data-girls-chars]");
    var soundBtn = document.querySelector("[data-girls-sound]");
    if (!chars || !soundBtn) return;

    var soundOn = false;
    var buttons = chars.querySelectorAll("button");

    function select(id) {
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].classList.toggle("is-active", buttons[i].getAttribute("data-girl") === id);
      }
      var src = "/video/girl-" + id + "-room.mp4";
      video.poster = "/img/girl-" + id + "-room.jpg";
      if (video.hasAttribute("data-lazy-video")) {
        // Ролик еще не попал в область видимости — просто подменяем адрес,
        // ленивая подгрузка (IntersectionObserver ниже) подхватит его сама.
        video.setAttribute("data-lazy-video", src);
      } else {
        video.src = src;
        video.muted = !soundOn;
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        select(btn.getAttribute("data-girl"));
      });
    });

    soundBtn.addEventListener("click", function () {
      soundOn = !soundOn;
      video.muted = !soundOn;
      soundBtn.textContent = soundOn ? "🔇 Выключить звук" : "🔊 Включить звук";
      soundBtn.setAttribute("aria-pressed", String(soundOn));
      if (soundOn) {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
    });
  }

  /* ---------------------------------------------------------------------
   * FAQ-аккордеон
   * ------------------------------------------------------------------- */

  var faqButtons = document.querySelectorAll("[data-faq-toggle]");
  faqButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest("[data-faq-item]");
      var isOpen = item.classList.contains("is-open");
      document.querySelectorAll("[data-faq-item].is-open").forEach(function (open) {
        open.classList.remove("is-open");
        open.querySelector("[data-faq-toggle]").setAttribute("aria-expanded", "false");
      });
      if (!isOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ---------------------------------------------------------------------
   * Проявление блоков при прокрутке (однократно)
   * ------------------------------------------------------------------- */

  if (!reduceMotion && "IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll("[data-reveal]").forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    // Без JS-поддержки IntersectionObserver или при reduce-motion — просто
    // показываем всё сразу, без анимации появления.
    document.querySelectorAll("[data-reveal]").forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ---------------------------------------------------------------------
   * Ленивая подгрузка видео вне первого экрана (teeth-demo, girl-*-room) —
   * src ставится только когда блок близко к области видимости, чтобы не грузить
   * их при первой загрузке страницы. reel-review.mp4 сюда не входит — у него нет
   * autoplay, preload="metadata" в разметке достаточно сам по себе.
   * ------------------------------------------------------------------- */

  var lazyVideos = document.querySelectorAll("[data-lazy-video]");
  if (lazyVideos.length && "IntersectionObserver" in window) {
    var videoObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var src = el.getAttribute("data-lazy-video");
          if (src) {
            el.src = src;
            el.removeAttribute("data-lazy-video");
            var p = el.play();
            if (p && p.catch) p.catch(function () {});
          }
          videoObserver.unobserve(el);
        });
      },
      { rootMargin: "200px 0px" }
    );
    lazyVideos.forEach(function (el) {
      videoObserver.observe(el);
    });
  } else {
    // Нет IntersectionObserver — грузим сразу, лучше так, чем совсем без видео.
    lazyVideos.forEach(function (el) {
      var src = el.getAttribute("data-lazy-video");
      if (src) el.src = src;
    });
  }
})();
