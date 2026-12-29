/* Omar AI - popup logic. Developer & app owner: Omar Mosaad - 01070111316 */
(function () {
  const $ = function (s) { return document.querySelector(s); };
  const $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  const D = OA.DEFAULTS;

  let lang = "ar";
  let settings = Object.assign({}, D);
  let chat = [];            // {role, text}
  let history = [];         // {id, title, text, ts}
  let pageInfo = null;      // {title, url, text, selection}
  let pagePromise = null;
  let attached = false;     // attach page content to the next chat message
  let job = null;           // {port, id, text, node, bubble}

  const ICONS = {
    summarize: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h7"/></svg>',
    keypoints: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.3" fill="currentColor" stroke="none"/></svg>',
    explain: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 114.1 2c-.8.7-1.7 1.1-1.7 2.3"/><circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none"/></svg>',
    rewrite: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M15.5 4.5l4 4L8 20H4v-4z"/><path d="M13 7l4 4"/></svg>',
    translate: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 6h9M8.5 6c0 5-2.5 8-4.5 9"/><path d="M6 12c1.6 2.2 3.4 3.4 5.5 4"/><path d="M13 20l4-10 4 10"/><path d="M14.6 16.6h4.8"/></svg>',
    ask: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M20 12a8 8 0 11-3.1-6.3"/><path d="M8.5 11.5h7M8.5 15h4"/></svg>',
    exportChat: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 4v11"/><path d="M8 11l4 4 4-4"/><path d="M4 19h16"/></svg>',
    speak: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 10v4h3l4 3.5V6.5L7 10z"/><path d="M15.5 9a4 4 0 010 6"/><path d="M18 6.5a7.5 7.5 0 010 11"/></svg>'
  };

  const TOOLS = [
    { id: "summarize", name: "tool_summarize", desc: "tool_summarize_d" },
    { id: "keypoints", name: "tool_keypoints", desc: "tool_keypoints_d" },
    { id: "explain", name: "tool_explain", desc: "tool_explain_d" },
    { id: "rewrite", name: "tool_rewrite", desc: "tool_rewrite_d" },
    { id: "translate", name: "tool_translate", desc: "tool_translate_d" },
    { id: "ask", name: "tool_ask", desc: "tool_ask_d" },
    { id: "exportChat", name: "tool_export", desc: "tool_export_d" },
    { id: "speak", name: "tool_speak", desc: "tool_speak_d" }
  ];

  const t = function (k) { return OA.t(lang, k); };

  /* ---------- storage ---------- */
  async function loadState() {
    const stored = await chrome.storage.local.get(Object.keys(D));
    settings = Object.assign({}, D, stored || {});
    lang = settings.lang === "en" ? "en" : (settings.lang === "ar" ? "ar" : OA.detectLang());
    chat = Array.isArray(settings.chat) ? settings.chat.slice(-24) : [];
    history = Array.isArray(settings.history) ? settings.history : [];
  }

  function saveChat() {
    chrome.storage.local.set({ chat: chat.slice(-24) }).catch(function () {});
  }

  function saveHistory() {
    chrome.storage.local.set({ history: history.slice(0, 40) }).catch(function () {});
  }

  /* ---------- language / chrome ---------- */
  function applyLang() {
    const dir = lang === "en" ? "ltr" : "rtl";
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.body.setAttribute("dir", dir);
    OA.applyStatic(document, lang);
    $("#langBtn").textContent = lang === "ar" ? "EN" : "ع";
    $("#creditsDev").textContent = t("credit_dev") + ": " + (lang === "ar" ? "عمر مسعد" : "Omar Mosaad");
    $("#usePageBtn").title = t("attach_page");
    $("#sendBtn").title = t("send");
    $("#stopBtn").title = t("stop");
    $("#settingsBtn").title = t("opt_title");
    $("#input").setAttribute("placeholder", t("composer_ph"));
    renderTools();
    renderHistory();
    renderMessages();
    renderChip();
  }

  /* ---------- tabs ---------- */
  function bindTabs() {
    $$(".tab").forEach(function (btn) {
      btn.addEventListener("click", function () {
        $$(".tab").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        const name = btn.getAttribute("data-tab");
        $$(".panel").forEach(function (p) {
          p.classList.toggle("is-active", p.id === "panel-" + name);
        });
      });
    });
  }

  /* ---------- page context ---------- */
  function isReadable(url) {
    return /^(https?|file):/i.test(url || "");
  }

  async function activeTab() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      return tabs && tabs[0] ? tabs[0] : null;
    } catch (e) {
      return null;
    }
  }

  async function readPage(force) {
    if (pagePromise && !force) return pagePromise;
    pagePromise = (async function () {
      const tab = await activeTab();
      if (!tab || typeof tab.id !== "number" || !isReadable(tab.url)) {
        pageInfo = null;
        pagePromise = null;
        return null;
      }
      try {
        const r = await chrome.tabs.sendMessage(tab.id, { type: "oa-get-page" });
        if (r && r.ok && r.page) {
          pageInfo = r.page;
          return pageInfo;
        }
      } catch (e) {
        /* content script not there yet */
      }
      try {
        await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ["src/panel.css"] });
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ["src/strings.js", "src/prompts.js", "src/markdown.js", "src/content.js"]
        });
        const r2 = await chrome.tabs.sendMessage(tab.id, { type: "oa-get-page" });
        if (r2 && r2.ok && r2.page) {
          pageInfo = r2.page;
          return pageInfo;
        }
      } catch (e) {
        /* restricted page (chrome://, Web Store, PDFs, etc.) */
      }
      pageInfo = null;
      pagePromise = null;
      return null;
    })();
    return pagePromise;
  }

  function renderChip() {
    const chip = $("#pageChip");
    const txt = $("#pageChipText");
    if (!pageInfo) {
      chip.hidden = true;
      return;
    }
    chip.hidden = false;
    chip.classList.remove("warn");
    txt.textContent = pageInfo.title || pageInfo.url || t("page_ready");
    chip.title = pageInfo.url || "";
  }

  /* ---------- messages ---------- */
  function addMsg(role, text, opts) {
    const wrap = document.createElement("div");
    wrap.className = "msg " + (role === "user" ? "user" : "ai") + (opts && opts.error ? " err" : "");
    const who = document.createElement("div");
    who.className = "who";
    who.textContent = role === "user" ? t("you") : t("ai");
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    wrap.appendChild(who);
    wrap.appendChild(bubble);

    if (role === "user") {
      bubble.textContent = text;
    } else if (opts && opts.error) {
      bubble.textContent = text;
    } else {
      bubble.innerHTML = OA.renderMarkdown(text);
      if (!(opts && opts.streaming)) wrap.appendChild(buildActions(bubble, text));
    }
    $("#messages").appendChild(wrap);
    updateHero();
    scrollDown();
    return { wrap: wrap, bubble: bubble };
  }

  function buildActions(bubble, text) {
    const bar = document.createElement("div");
    bar.className = "msg-actions";

    const copyBtn = document.createElement("button");
    copyBtn.className = "mini";
    copyBtn.type = "button";
    copyBtn.textContent = t("copy");
    copyBtn.addEventListener("click", function () {
      copyText(text).then(function () {
        copyBtn.textContent = t("copied");
        copyBtn.classList.add("ok");
        setTimeout(function () {
          copyBtn.textContent = t("copy");
          copyBtn.classList.remove("ok");
        }, 1500);
      });
    });

    const saveBtn = document.createElement("button");
    saveBtn.className = "mini";
    saveBtn.type = "button";
    saveBtn.textContent = t("save");
    saveBtn.addEventListener("click", function () {
      saveItem(text);
      saveBtn.textContent = t("saved");
      saveBtn.classList.add("ok");
      setTimeout(function () {
        saveBtn.textContent = t("save");
        saveBtn.classList.remove("ok");
      }, 1500);
    });

    bar.appendChild(copyBtn);
    bar.appendChild(saveBtn);
    return bar;
  }

  function updateHero() {
    const hero = $("#hero");
    if (!hero) return;
    hero.hidden = chat.length > 0;
  }

  function scrollDown() {
    const m = $("#messages");
    if (m) m.scrollTop = m.scrollHeight;
  }

  function renderMessages() {
    const box = $("#messages");
    box.innerHTML = "";
    chat.forEach(function (m) {
      addMsg(m.role === "user" ? "user" : "assistant", m.text);
    });
    updateHero();
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { fallback(); });
    }
    fallback();
    return Promise.resolve();
    function fallback() {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  /* ---------- history ---------- */
  function saveItem(text) {
    const first = String(text).split("\n").filter(function (l) { return l.trim(); })[0] || "";
    history.unshift({
      id: "h" + Date.now(),
      title: first.replace(/[#*`>]/g, "").slice(0, 70) || "Omar AI",
      text: text,
      ts: Date.now()
    });
    history = history.slice(0, 40);
    saveHistory();
    renderHistory();
  }

  function renderHistory() {
    const box = $("#savedList");
    if (!box) return;
    box.innerHTML = "";
    if (!history.length) {
      const p = document.createElement("p");
      p.className = "saved-empty";
      p.textContent = t("history_empty");
      box.appendChild(p);
      return;
    }
    history.forEach(function (item) {
      const el = document.createElement("div");
      el.className = "saved-item";

      const head = document.createElement("div");
      head.className = "saved-head";
      const title = document.createElement("div");
      title.className = "saved-title";
      title.textContent = item.title;
      const date = document.createElement("div");
      date.className = "saved-date";
      try {
        date.textContent = new Date(item.ts).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB");
      } catch (e) { date.textContent = ""; }
      head.appendChild(title);
      head.appendChild(date);

      const body = document.createElement("div");
      body.className = "saved-body";
      body.textContent = String(item.text).replace(/[*`#>_]/g, "").replace(/\n{2,}/g, "\n");

      const acts = document.createElement("div");
      acts.className = "saved-actions";

      const copyBtn = document.createElement("button");
      copyBtn.className = "mini";
      copyBtn.type = "button";
      copyBtn.textContent = t("copy");
      copyBtn.addEventListener("click", function () {
        copyText(item.text).then(function () {
          copyBtn.textContent = t("copied");
          setTimeout(function () { copyBtn.textContent = t("copy"); }, 1400);
        });
      });

      const delBtn = document.createElement("button");
      delBtn.className = "mini";
      delBtn.type = "button";
      delBtn.textContent = t("delete");
      delBtn.addEventListener("click", function () {
        history = history.filter(function (h) { return h.id !== item.id; });
        saveHistory();
        renderHistory();
      });

      acts.appendChild(copyBtn);
      acts.appendChild(delBtn);

      el.appendChild(head);
      el.appendChild(body);
      el.appendChild(acts);
      box.appendChild(el);
    });

    const clear = document.createElement("button");
    clear.className = "mini";
    clear.type = "button";
    clear.textContent = t("history_clear");
    clear.style.marginTop = "4px";
    clear.addEventListener("click", function () {
      history = [];
      saveHistory();
      renderHistory();
    });
    box.appendChild(clear);
  }

  /* ---------- tools ---------- */
  function renderTools() {
    const grid = $("#toolGrid");
    if (!grid) return;
    grid.innerHTML = "";
    TOOLS.forEach(function (tool) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tool";
      b.setAttribute("data-tool", tool.id);
      const ico = document.createElement("div");
      ico.className = "t-ico";
      ico.innerHTML = ICONS[tool.id] || ICONS.explain;
      const name = document.createElement("div");
      name.className = "t-name";
      name.textContent = t(tool.name);
      const desc = document.createElement("div");
      desc.className = "t-desc";
      desc.textContent = t(tool.desc);
      b.appendChild(ico);
      b.appendChild(name);
      b.appendChild(desc);
      b.addEventListener("click", function () { runTool(tool.id); });
      grid.appendChild(b);
    });
  }

  /* ---------- streaming core ---------- */
  function abortJob() {
    if (job && job.port) {
      try { job.port.postMessage({ type: "abort", id: job.id }); } catch (e) {}
    }
    setBusy(false);
  }

  function setBusy(busy) {
    $("#sendBtn").hidden = busy;
    $("#stopBtn").hidden = !busy;
    $("#input").disabled = false;
  }

  function streamRequest(messages, onDone) {
    if (job) abortJob();
    const port = chrome.runtime.connect({ name: "omar-ai" });
    const id = "job" + Date.now();
    job = { port: port, id: id, text: "", onDone: onDone };
    setBusy(true);

    port.onMessage.addListener(function (msg) {
      if (!msg || msg.id !== id || !job || job.id !== id) return;
      if (msg.type === "delta") {
        job.text += msg.text || "";
        if (job.paint) job.paint();
      } else if (msg.type === "done") {
        job.text = msg.text || job.text;
        finishJob(null);
      } else if (msg.type === "aborted") {
        finishJob("aborted");
      } else if (msg.type === "error") {
        finishJob(msg.code || "err_generic");
      }
    });

    port.onDisconnect.addListener(function () {
      if (job && job.id === id) {
        finishJob(job.text ? null : "err_network");
      }
    });

    port.postMessage({ type: "chat", id: id, messages: messages });
    return id;
  }

  function finishJob(errCode) {
    if (!job) return;
    const node = job.node;
    const text = job.text;
    const onDone = job.onDone;
    const port = job.port;
    job = null;
    if (port) {
      try { port.disconnect(); } catch (e) {}
    }
    setBusy(false);

    if (node) {
      if (errCode === "aborted") {
        node.bubble.innerHTML = OA.renderMarkdown(text || "");
        if (!text) node.wrap.remove();
      } else if (errCode) {
        const msg = t(errCode) || t("err_generic");
        node.bubble.innerHTML = "";
        node.bubble.textContent = msg;
        node.wrap.classList.add("err");
      } else if (text) {
        node.bubble.innerHTML = OA.renderMarkdown(text);
        const old = node.wrap.querySelector(".msg-actions");
        if (old) old.remove();
        node.wrap.appendChild(buildActions(node.bubble, text));
      } else {
        node.bubble.textContent = t("err_empty");
        node.wrap.classList.add("err");
      }
      scrollDown();
    }

    if (!errCode && text) {
      chat.push({ role: "assistant", text: text });
      saveChat();
      if (typeof onDone === "function") onDone(text);
    }
    if (errCode === "err_no_key") showSetup(true);
  }

  /* ---------- chat ---------- */
  async function ask(question, opts) {
    const q = String(question || "").trim();
    if (!q) return;
    if (!settings.apiKey) { showSetup(true); return; }

    addMsg("user", q);
    chat.push({ role: "user", text: q });
    saveChat();

    const node = addMsg("assistant", "", { streaming: true });
    node.bubble.innerHTML = '<div class="typing"><i></i><i></i><i></i></div>';

    let page = null;
    const wantPage = (opts && opts.page) || attached;
    if (wantPage) {
      page = await readPage();
      if (!page) {
        node.bubble.textContent = t("need_page");
        node.wrap.classList.add("err");
        setBusy(false);
        return;
      }
    }

    const historyMsgs = chat.slice(-13, -1).map(function (m) {
      return { role: m.role === "user" ? "user" : "assistant", text: m.text };
    });
    const messages = OA.prompts.chat(lang, historyMsgs, q, page);

    let last = 0;
    streamRequest(messages, function () {});
    job.node = node;
    job.paint = function () {
      const now = Date.now();
      if (now - last < 90) return;
      last = now;
      node.bubble.innerHTML = OA.renderMarkdown(job ? job.text : "");
      scrollDown();
    };
  }

  async function runPageTool(kind) {
    if (!settings.apiKey) { showSetup(true); return; }
    const page = await readPage(true);
    if (!page || !page.text) {
      addMsg("assistant", t("need_page"), { error: true });
      return;
    }
    if (kind === "summarize") return askWith(t("tool_summarize"), OA.prompts.summarizePage(lang, page), page.title);
    if (kind === "keypoints") return askWith(t("tool_keypoints"), OA.prompts.keyPoints(lang, page), page.title);
    if (kind === "translatePage") return askWith(t("tool_translate"), OA.prompts.translatePage(lang, page), page.title);
  }

  async function askWith(label, messages, labelExtra) {
    const node = addMsg("assistant", "", { streaming: true });
    node.bubble.innerHTML = '<div class="typing"><i></i><i></i><i></i></div>';
    const userNode = addMsg("user", label + (labelExtra ? " · " + labelExtra : ""));
    // move user message above the assistant placeholder
    const box = $("#messages");
    box.insertBefore(userNode.wrap, node.wrap);
    chat.push({ role: "user", text: label });

    let last = 0;
    const id = streamRequest(messages, function (text) {
      if (text) { /* saved by finishJob */ }
    });
    job.node = node;
    job.paint = function () {
      const now = Date.now();
      if (now - last < 90) return;
      last = now;
      node.bubble.innerHTML = OA.renderMarkdown(job ? job.text : "");
      scrollDown();
    };
  }

  async function runSelectionTool(kind) {
    if (!settings.apiKey) { showSetup(true); return; }
    const page = await readPage(true);
    const sel = page && page.selection ? page.selection : "";
    if (!sel) {
      addMsg("assistant", t("need_selection"), { error: true });
      return;
    }
    const labels = { explain: "tool_explain", rewrite: "tool_rewrite", translate: "tool_translate" };
    const msgs = OA.prompts.selectionAction(kind, lang, sel, page);
    return askWith(t(labels[kind] || "tool_explain"), msgs);
  }

  async function runTool(id) {
    switch (id) {
      case "summarize": return runPageTool("summarize");
      case "keypoints": return runPageTool("keypoints");
      case "explain": return runSelectionTool("explain");
      case "rewrite": return runSelectionTool("rewrite");
      case "translate": return runSelectionTool("translate");
      case "ask": {
        $$(".tab").forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-tab") === "chat"); });
        $$(".panel").forEach(function (p) { p.classList.toggle("is-active", p.id === "panel-chat"); });
        setAttached(true);
        $("#input").focus();
        return;
      }
      case "exportChat": return exportChat();
      case "speak": return speakLast();
    }
  }

  /* ---------- export & speech ---------- */
  function exportChat() {
    if (!chat.length) {
      addMsg("assistant", t("history_empty"), { error: true });
      return;
    }
    const lines = ["# Omar AI", "", "_" + new Date().toISOString() + "_", ""];
    chat.forEach(function (m) {
      lines.push("**" + (m.role === "user" ? t("you") : "Omar AI") + ":**");
      lines.push("");
      lines.push(m.text);
      lines.push("");
      lines.push("---");
      lines.push("");
    });
    lines.push("Omar Mosaad · 01070111316");
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "omar-ai-chat-" + Date.now() + ".md";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      a.remove();
    }, 1500);
  }

  function speakLast() {
    const last = chat.slice().reverse().filter(function (m) { return m.role === "assistant"; })[0];
    if (!last) {
      addMsg("assistant", t("history_empty"), { error: true });
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(last.text.replace(/[#*`>_]/g, ""));
      u.lang = lang === "ar" ? "ar-EG" : "en-US";
      u.rate = 1;
      window.speechSynthesis.speak(u);
    } catch (e) {
      addMsg("assistant", t("err_generic"), { error: true });
    }
  }

  /* ---------- setup ---------- */
  function showSetup(on) {
    $("#setup").classList.toggle("hidden", !on);
  }

  function setAttached(on) {
    attached = on;
    $("#usePageBtn").setAttribute("aria-pressed", on ? "true" : "false");
  }

  /* ---------- init ---------- */
  async function init() {
    await loadState();
    applyLang();
    bindTabs();
    showSetup(!settings.apiKey);

    // header + composer wiring
    $("#settingsBtn").addEventListener("click", function () {
      chrome.runtime.openOptionsPage();
      window.close();
    });
    $("#setupCta").addEventListener("click", function () {
      chrome.runtime.openOptionsPage();
      window.close();
    });
    $("#langBtn").addEventListener("click", function () {
      lang = lang === "ar" ? "en" : "ar";
      chrome.storage.local.set({ lang: lang });
      applyLang();
    });
    $("#usePageBtn").addEventListener("click", function () {
      setAttached(!attached);
      if (attached) {
        readPage().then(function (p) {
          if (p) renderChip();
          else addMsg("assistant", t("need_page"), { error: true });
        });
      }
    });
    $("#sendBtn").addEventListener("click", submit);
    $("#stopBtn").addEventListener("click", abortJob);

    const input = $("#input");
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        submit();
      }
    });
    input.addEventListener("input", function () {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 96) + "px";
    });

    $$(".chip").forEach(function (c) {
      c.addEventListener("click", function () {
        const act = c.getAttribute("data-act");
        if (act === "translatePage") runPageTool("translatePage");
        else runPageTool(act);
      });
    });

    // page chip (title only, no extraction cost)
    const tab = await activeTab();
    if (tab && isReadable(tab.url)) {
      pageInfo = { title: tab.title || tab.url, url: tab.url, text: "", selection: "" };
      renderChip();
    }

    // react to storage changes made in the options page
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area !== "local") return;
      if (changes.apiKey || changes.lang || changes.model || changes.baseUrl) {
        loadState().then(function () {
          applyLang();
          showSetup(!settings.apiKey);
        });
      }
    });

    if (chat.length) {
      $$(".tab").forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-tab") === "chat"); });
      $$(".panel").forEach(function (p) { p.classList.toggle("is-active", p.id === "panel-chat"); });
    }
    setTimeout(scrollDown, 30);
  }

  function submit() {
    const input = $("#input");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    input.style.height = "auto";
    ask(text).then(function () { setAttached(false); });
  }

  let booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    init();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
