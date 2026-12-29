/* Omar AI - in-page assistant: page extraction + floating result panel.
   Developer & app owner: Omar Mosaad - 01070111316 */
(function () {
  if (window.__omarAI_loaded) return;
  window.__omarAI_loaded = true;

  const T = function (key) { return OA.t(state.lang, key); };
  const state = { lang: "ar", port: null, jobId: null, raw: "", node: null, timer: null };

  chrome.storage.local.get(["lang"]).then(function (s) {
    state.lang = s && s.lang === "en" ? "en" : "ar";
  }).catch(function () {});

  /* ---------- page text ---------- */
  const NOISE = [
    "script", "style", "noscript", "svg", "canvas", "iframe", "video", "audio",
    "nav", "footer", "header", "aside", "form", "button", "select", "textarea",
    "[aria-hidden='true']", "[role='navigation']", "[role='banner']",
    "[role='complementary']", "[role='search']", ".ad", ".ads", ".advert",
    ".advertisement", ".cookie", ".cookies", ".newsletter", ".sidebar"
  ].join(",");

  function extractPage() {
    const out = { title: document.title || "", url: location.href, text: "", selection: "" };
    try {
      const sel = window.getSelection ? String(window.getSelection().toString()) : "";
      out.selection = sel.trim().slice(0, 6000);
    } catch (_) {}

    let root = null;
    const candidates = ["main", "article", "[role='main']", "#content", "#main", ".post", ".article"];
    for (let i = 0; i < candidates.length; i++) {
      const el = document.querySelector(candidates[i]);
      if (el && (el.innerText || "").trim().length > 400) { root = el; break; }
    }
    if (!root) root = document.body;
    if (!root) return out;

    try {
      const clone = root.cloneNode(true);
      clone.querySelectorAll(NOISE).forEach(function (n) { n.remove(); });
      let text = clone.innerText || clone.textContent || "";
      text = text
        .replace(/\u00a0/g, " ")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      if (text.length < 200) {
        const full = (document.body.innerText || "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
        if (full.length > text.length) text = full;
      }
      out.text = text.slice(0, 16000);
    } catch (_) {}
    return out;
  }

  /* ---------- panel ---------- */
  const LOGO_SVG =
    '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">' +
    '<defs><linearGradient id="oa-g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>' +
    '<path fill="url(#oa-g)" d="M12 2.6l2.2 5.5 5.8.4-4.5 3.8 1.4 5.7L12 15l-4.9 3 1.4-5.7L4 8.5l5.8-.4z"/>' +
    "</svg>";

  function ensureNode() {
    if (state.node && document.documentElement.contains(state.node)) return state.node;

    const root = document.createElement("div");
    root.id = "omar-ai-root";
    root.setAttribute("dir", state.lang === "en" ? "ltr" : "rtl");
    root.innerHTML =
      '<div class="oa-card">' +
        '<div class="oa-head">' +
          '<div class="oa-logo">' + LOGO_SVG + "</div>" +
          '<div class="oa-head-text">' +
            '<div class="oa-title">Omar AI</div>' +
            '<div class="oa-sub"></div>' +
          "</div>" +
          '<button class="oa-close" type="button" aria-label="close">✕</button>' +
        "</div>" +
        '<div class="oa-body"><div class="oa-md"><div class="oa-skeleton"><span></span><span></span><span></span></div></div></div>' +
        '<div class="oa-foot">' +
          '<div class="oa-btns">' +
            '<button class="oa-copy" type="button"></button>' +
            '<button class="oa-retry" type="button" hidden></button>' +
            '<button class="oa-stop" type="button"></button>' +
          "</div>" +
          '<div class="oa-credit"></div>' +
        "</div>" +
      "</div>";

    (document.body || document.documentElement).appendChild(root);
    state.node = root;

    root.querySelector(".oa-close").addEventListener("click", close);
    root.querySelector(".oa-copy").addEventListener("click", copy);
    root.querySelector(".oa-stop").addEventListener("click", stop);
    root.querySelector(".oa-retry").addEventListener("click", retry);
    document.addEventListener("keydown", onKey, true);
    return root;
  }

  function onKey(e) {
    if (e.key === "Escape" && state.node) close();
  }

  function setText(node, sel, text) {
    const el = node.querySelector(sel);
    if (el) el.textContent = text;
  }

  function close() {
    stop();
    if (state.node && state.node.parentNode) state.node.parentNode.removeChild(state.node);
    state.node = null;
    document.removeEventListener("keydown", onKey, true);
  }

  function paint(node) {
    const md = node.querySelector(".oa-md");
    if (!md) return;
    if (!state.raw) return;
    md.innerHTML = OA.renderMarkdown(state.raw);
    const body = node.querySelector(".oa-body");
    if (body) body.scrollTop = body.scrollHeight;
  }

  function schedulePaint(node) {
    if (state.timer) return;
    state.timer = setTimeout(function () {
      state.timer = null;
      paint(node);
    }, 90);
  }

  function copy() {
    const node = state.node;
    if (!node || !state.raw) return;
    const btn = node.querySelector(".oa-copy");
    const done = function () {
      btn.textContent = T("panel_copied");
      btn.classList.add("oa-ok");
      setTimeout(function () {
        btn.textContent = T("panel_copy");
        btn.classList.remove("oa-ok");
      }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.raw).then(done).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      const ta = document.createElement("textarea");
      ta.value = state.raw;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (_) {}
      document.body.removeChild(ta);
    }
  }

  function stop() {
    if (state.port && state.jobId) {
      try { state.port.postMessage({ type: "abort", id: state.jobId }); } catch (_) {}
    }
    state.jobId = null;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
  }

  let lastRun = null;

  function retry() {
    if (!lastRun) return;
    run(lastRun.action, lastRun.text, lastRun.page);
  }

  function run(action, text, pageArg) {
    const node = ensureNode();
    const page = pageArg || extractPage();
    const selection = (text || page.selection || "").trim();
    lastRun = { action: action, text: selection, page: page };

    const labels = {
      summarize: T("cm_summarize").replace(/^Omar AI:\s*/, ""),
      explain: T("cm_explain").replace(/^Omar AI:\s*/, ""),
      rewrite: T("cm_rewrite").replace(/^Omar AI:\s*/, ""),
      translate: T("cm_translate").replace(/^Omar AI:\s*/, "")
    };
    setText(node, ".oa-sub", labels[action] || "Omar AI");
    setText(node, ".oa-copy", T("panel_copy"));
    setText(node, ".oa-stop", T("stop"));
    setText(node, ".oa-retry", T("retry"));
    setText(
      node,
      ".oa-credit",
      T("credit_dev") + ": عمر مسعد · " + T("credit_contact") + ": 01070111316"
    );
    node.querySelector(".oa-copy").hidden = true;
    node.querySelector(".oa-stop").hidden = false;
    node.querySelector(".oa-retry").hidden = true;
    node.querySelector(".oa-md").innerHTML =
      '<div class="oa-skeleton"><span></span><span></span><span></span></div>';

    let messages;
    if (action === "summarize" && !selection) {
      messages = OA.prompts.summarizePage(state.lang, page);
    } else if (!selection) {
      showError(node, T("need_selection"), true);
      return;
    } else {
      messages = OA.prompts.selectionAction(action, state.lang, selection, page);
    }

    state.raw = "";
    state.jobId = "oa-" + Date.now();
    const jobId = state.jobId;

    try {
      state.port = chrome.runtime.connect({ name: "omar-ai" });
    } catch (e) {
      showError(node, T("err_generic"), true);
      return;
    }

    state.port.onMessage.addListener(function (msg) {
      if (!msg || msg.id !== jobId) return;
      if (msg.type === "delta") {
        state.raw += msg.text || "";
        schedulePaint(node);
      } else if (msg.type === "done") {
        state.raw = msg.text || state.raw;
        paint(node);
        finish(node);
      } else if (msg.type === "aborted") {
        paint(node);
        finish(node);
      } else if (msg.type === "error") {
        showError(node, T(msg.code) || T("err_generic"), true);
      }
    });

    state.port.onDisconnect.addListener(function () {
      if (state.jobId === jobId) finish(node);
    });

    state.port.postMessage({ type: "chat", id: jobId, messages: messages });
  }

  function finish(node) {
    state.jobId = null;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    const copyBtn = node.querySelector(".oa-copy");
    const stopBtn = node.querySelector(".oa-stop");
    if (copyBtn) copyBtn.hidden = !state.raw;
    if (stopBtn) stopBtn.hidden = true;
  }

  function showError(node, message, canRetry) {
    state.jobId = null;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    const md = node.querySelector(".oa-md");
    if (md) {
      md.innerHTML =
        '<div class="oa-error"><div class="oa-error-t">' + OA.escapeHtml(message) + "</div></div>";
    }
    const stopBtn = node.querySelector(".oa-stop");
    const retryBtn = node.querySelector(".oa-retry");
    const copyBtn = node.querySelector(".oa-copy");
    if (stopBtn) stopBtn.hidden = true;
    if (copyBtn) copyBtn.hidden = true;
    if (retryBtn) retryBtn.hidden = !canRetry;
  }

  /* ---------- messages from popup / background ---------- */
  chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
    if (!msg || !msg.type) return;

    if (msg.type === "oa-get-page") {
      sendResponse({ ok: true, page: extractPage() });
      return true;
    }
    if (msg.type === "oa-run") {
      const text = msg.text || (window.getSelection ? String(window.getSelection()) : "");
      run(msg.action, text);
      sendResponse({ ok: true });
      return true;
    }
  });
})();
