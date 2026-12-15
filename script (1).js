/* =====================================================================
   CONFIG - render this from your backend/CMS for each day's question.
   ===================================================================== */
window.DT_CONFIG = {
  question: {
    id: "dt-jee-2026-12-15",
    exam: "JEE", subject: "Maths",                 // exam is shown in the title, the pill and the panel text
    text: "If \\(n(A)=18,\\ n(B)=24\\) and \\(n(A\\cup B)=34\\), then the number of elements belonging to exactly one of the two sets is ?",
    options: [
      { key: "A", html: "26" },
      { key: "B", html: "18" },
      { key: "C", html: "28" },
      { key: "D", html: "30" }
    ],
    answer: "A",
    solution: "Using \\(n(A\\cup B)=n(A)+n(B)-n(A\\cap B)\\):<br>" +
              "\\(34=18+24-n(A\\cap B)\\Rightarrow n(A\\cap B)=8\\)<br>" +
              "The number of elements belonging to exactly one of the two sets is " +
              "\\(n(A\\cup B)-n(A\\cap B)=34-8=26\\)<br>Hence the correct option is (A) 26.",
    // Live aggregates from your backend. SAMPLE NUMBERS for the preview - replace with real ones or omit.
    optionPct: { A: 26, B: 52, C: 10, D: 11 }
  },
  practiceUrl: "/jee/daily-target?ref=dt_sidebar",  // internal link: use ?ref=, not utm_ (utm on internal links breaks GA sessions)
  freeTestUrl: "/jee/free-test?ref=dt_next",        // PLACEHOLDER - link for both "Attempt Today's Free Test" buttons
  slideDelayMs: 1400,            // after a correct answer, wait this long before sliding to the next panel
  placement: "sidebar_top",      // change per A/B variant, e.g. "inline_after_updates"
  transport: "gtm",              // "gtm" -> window.dataLayer.push | "gtag" -> gtag('event')
  endpoint: null,                // optional: "/api/daily-target/event" to also log to your DB via sendBeacon
  debug: true                    // false on production
};

/* ===================================================================== */
(function () {
  const CFG = window.DT_CONFIG, Q = CFG.question;
  const card = document.getElementById("dt-card");
  if (!card || !Q) return;
  const $ = (k) => card.querySelector('[data-dt="' + k + '"]');

  /* ---------- safe storage ---------- */
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- tracking ---------- */
  let shownAt = null, seenFired = false, answered = false;
  function track(event, extra) {
    const p = Object.assign({
      dt_question_id: Q.id, dt_exam: Q.exam, dt_subject: Q.subject, dt_placement: CFG.placement,
      device: window.innerWidth < 768 ? "mobile" : "desktop", page_path: location.pathname
    }, extra || {});
    if (CFG.transport === "gtag" && typeof window.gtag === "function") {
      window.gtag("event", event, p);
    } else {
      (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: event }, p));
    }
    if (CFG.endpoint && navigator.sendBeacon) {
      navigator.sendBeacon(CFG.endpoint, JSON.stringify(Object.assign({ event: event, ts: Date.now() }, p)));
    }
    if (CFG.debug) {
      const log = document.getElementById("dt-log");
      if (log) {
        if (!log.dataset.used) { log.textContent = ""; log.dataset.used = "1"; }
        log.textContent = "▶ " + event + "  " + JSON.stringify(extra || {}) + "\n" + log.textContent;
      }
      console.log("[DT]", event, p);
    }
  }

  /* ---------- render ---------- */
  $("question").innerHTML = Q.text;               // content comes from your own CMS
  $("solution").innerHTML = Q.solution;
  $("practice").href = CFG.freeTestUrl || CFG.practiceUrl;
  $("free-test").href = CFG.freeTestUrl || CFG.practiceUrl;
  card.querySelectorAll("[data-dt-exam]").forEach((el) => { el.textContent = Q.exam || ""; });

  const optWrap = $("options");
  Q.options.forEach((o) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "dt-opt"; b.dataset.key = o.key;
    b.setAttribute("aria-label", "Option " + o.key);
    b.innerHTML = '<span class="dt-bar"></span><span class="dt-key">' + o.key + '</span>' +
                  '<span class="dt-val">' + o.html + '</span><span class="dt-pct"></span>';
    b.addEventListener("click", () => choose(o.key));
    optWrap.appendChild(b);
  });

  function typeset() {
    if (window.renderMathInElement) {
      window.renderMathInElement(card, { delimiters: [{ left: "\\(", right: "\\)", display: false }], throwOnError: false });
    } else if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise([card]).then(fitHeight);
    }
    fitHeight();
  }

  /* ---------- slide between question and "next question" panel ---------- */
  const viewport = $("viewport"), paneQ = $("pane-q"), paneN = $("pane-next");
  let onNext = false, slideTimer = null;

  function fitHeight() {
    viewport.style.height = (onNext ? paneN : paneQ).offsetHeight + "px";
  }
  function go(toNext, focus) {
    clearTimeout(slideTimer);
    onNext = toNext;
    card.classList.toggle("is-next", toNext);
    paneQ.toggleAttribute("inert", toNext);  paneQ.setAttribute("aria-hidden", String(toNext));
    paneN.toggleAttribute("inert", !toNext); paneN.setAttribute("aria-hidden", String(!toNext));
    fitHeight();
    if (focus) {
      const target = toNext ? $("next-title") : $("forward");
      try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
    }
  }
  fitHeight();
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(fitHeight);
    ro.observe(paneQ); ro.observe(paneN);
  } else {
    window.addEventListener("resize", fitHeight);
  }

  $("forward").addEventListener("click", () => { go(true, true); track("dt_next_shown", { trigger: "next_button" }); });
  $("back").addEventListener("click", () => { go(false, true); track("dt_go_back"); });

  /* ---------- impression (≥50% visible, once) ---------- */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries, io) => {
      if (entries[0].isIntersecting && !seenFired) {
        seenFired = true; shownAt = Date.now(); io.disconnect();
        track("dt_impression", { already_attempted: answered, view: onNext ? "next_panel" : "question" });
      }
    }, { threshold: 0.5 }).observe(card);
  } else { shownAt = Date.now(); }

  /* ---------- answering ---------- */
  function choose(key) {
    if (answered) return;
    // time is measured silently for analytics only - nothing is shown to the student
    const secs = Math.max(1, Math.round((Date.now() - (shownAt || Date.now())) / 1000));
    const correct = key === Q.answer;
    store.set("dt_attempt", { id: Q.id, key: key });
    showResult(key);
    track("dt_attempt", { selected: key, is_correct: correct, time_to_answer_s: secs });
    if (correct) {
      // let the green option register, then slide to the "next question" panel
      slideTimer = setTimeout(() => { go(true, true); track("dt_next_shown", { trigger: "auto" }); }, CFG.slideDelayMs || 0);
    }
  }

  function showResult(key) {
    answered = true;
    const correct = key === Q.answer;
    card.classList.add("is-answered");

    optWrap.querySelectorAll(".dt-opt").forEach((b) => {
      const k = b.dataset.key;
      b.disabled = true;
      if (k === Q.answer) b.classList.add("is-correct");
      if (k === key && !correct) b.classList.add("is-wrong");
      if (k === key) b.setAttribute("aria-pressed", "true");
      const pct = Q.optionPct && Q.optionPct[k];
      if (pct != null) {
        b.querySelector(".dt-pct").textContent = pct + "%";
        requestAnimationFrame(() => { b.querySelector(".dt-bar").style.width = pct + "%"; });
      }
    });

    const v = $("verdict");
    v.className = "dt-verdict " + (correct ? "ok" : "bad");
    v.textContent = correct ? "Correct! Well done" : "Incorrect, Check the answer";
    const pctRight = Q.optionPct && Q.optionPct[Q.answer];
    $("sub").textContent = pctRight != null ? pctRight + "% of aspirants got this right." : "";
    $("sub").hidden = pctRight == null;

    $("forward").hidden = !correct;   // "Next →" lets them return to the panel after "Go back"
    $("result").hidden = false;
    fitHeight();
  }

  /* ---------- solution + CTA ---------- */
  $("sol-toggle").addEventListener("click", function () {
    clearTimeout(slideTimer);                        // they want to read: don't auto-slide away
    const sol = $("solution"), open = sol.hidden;
    sol.hidden = !open;
    this.setAttribute("aria-expanded", String(open));
    $("sol-label").textContent = open ? "Hide solution" : "View solution";
    if (open) track("dt_solution_open");
  });
  card.querySelectorAll("[data-cta]").forEach((a) =>
    a.addEventListener("click", () => track("dt_cta_click", { cta: a.dataset.cta })));

  /* ---------- restore if already attempted today ---------- */
  const prev = store.get("dt_attempt");
  if (prev && prev.id === Q.id) {
    showResult(prev.key);
    if (prev.key === Q.answer) {
      // returning after a correct answer: open straight on the panel, no animation
      card.classList.add("dt-instant");
      go(true, false);
      requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove("dt-instant")));
    }
  }

  /* math libs are deferred; typeset once they're ready */
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", typeset); else typeset();
  window.addEventListener("load", typeset);
})();

/* ---------- PREVIEW PAGE ONLY: "Reset my attempt" button ---------- */
(function () {
  const r = document.getElementById("dt-reset");
  if (r) r.addEventListener("click", () => {
    try { localStorage.removeItem("dt_attempt"); } catch (e) {}
    location.reload();
  });
})();
