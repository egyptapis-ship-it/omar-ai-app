/* Omar AI - service worker: OpenAI-compatible client, streaming, context menus.
   Developer & app owner: Omar Mosaad - 01070111316 */
importScripts("strings.js");

const DEFAULTS = OA.DEFAULTS;

/* ---------- settings ---------- */
async function getSettings() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULTS));
  const s = Object.assign({}, DEFAULTS, stored || {});
  s.apiKey = (s.apiKey || "").trim();
  s.baseUrl = normalizeBase(s.baseUrl);
  s.model = (s.model || DEFAULTS.model).trim();
  if (typeof s.temperature !== "number" || isNaN(s.temperature)) s.temperature = DEFAULTS.temperature;
  return s;
}

function normalizeBase(url) {
  let u = String(url || "").trim();
  if (!u) return DEFAULTS.baseUrl;
  u = u.replace(/\s+/g, "");
  u = u.replace(/\/+$/, "");
  u = u.replace(/\/chat\/completions$/i, "");
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  return u;
}

function endpoint(base) {
  return normalizeBase(base) + "/chat/completions";
}

/* ---------- errors ---------- */
function OaError(code, message) {
  const e = new Error(message || code);
  e.code = code;
  return e;
}

function httpError(status, detail) {
  let code = "err_generic";
  if (status === 401) code = "err_401";
  else if (status === 403) code = "err_403";
  else if (status === 404) code = "err_404";
  else if (status === 429) code = "err_429";
  else if (status >= 500) code = "err_5xx";
  const e = OaError(code, detail || ("HTTP " + status));
  e.status = status;
  return e;
}

async function readError(res) {
  let detail = "";
  try {
    const raw = await res.text();
    if (raw) {
      try {
        const j = JSON.parse(raw);
        detail = (j.error && (j.error.message || j.error.code)) || j.message || raw.slice(0, 300);
      } catch (_) {
        detail = raw.slice(0, 300);
      }
    }
  } catch (_) {}
  return httpError(res.status, detail);
}

/* ---------- core request ---------- */
async function chatOnce(settings, messages, opts) {
  const body = { model: settings.model, messages: messages, temperature: settings.temperature };
  if (opts && opts.maxTokens) body.max_tokens = opts.maxTokens;

  let res;
  try {
    res = await fetch(endpoint(settings.baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + settings.apiKey },
      body: JSON.stringify(body),
      signal: opts && opts.signal
    });
  } catch (err) {
    if (err && err.name === "AbortError") throw OaError("err_cancelled", "aborted");
    throw OaError("err_network", String((err && err.message) || err));
  }
  if (!res.ok) throw await readError(res);

  const data = await res.json().catch(function () { return null; });
  const ch = data && data.choices && data.choices[0];
  const text = ch && ((ch.message && ch.message.content) || ch.text);
  if (!text) throw OaError("err_empty", "empty");
  return { text: String(text), usage: (data && data.usage) || null };
}

async function chatStream(settings, messages, onDelta, opts) {
  const body = {
    model: settings.model,
    messages: messages,
    temperature: settings.temperature,
    stream: true
  };
  let res;
  try {
    res = await fetch(endpoint(settings.baseUrl), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        Authorization: "Bearer " + settings.apiKey
      },
      body: JSON.stringify(body),
      signal: opts && opts.signal
    });
  } catch (err) {
    if (err && err.name === "AbortError") throw OaError("err_cancelled", "aborted");
    throw OaError("err_network", String((err && err.message) || err));
  }
  if (!res.ok) throw await readError(res);

  if (!res.body || !res.body.getReader) {
    const raw = await res.text();
    const text = parseBufferedStream(raw);
    if (!text) throw OaError("err_empty", "empty");
    if (onDelta) onDelta(text);
    return { text: text, usage: null };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let full = "";

  while (true) {
    let chunk;
    try {
      chunk = await reader.read();
    } catch (err) {
      if (err && err.name === "AbortError") throw OaError("err_cancelled", "aborted");
      throw OaError("err_network", String((err && err.message) || err));
    }
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.charAt(0) === ":") continue;
      if (line.indexOf("data:") !== 0) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") {
        if (!full) throw OaError("err_empty", "empty");
        return { text: full, usage: null };
      }
      let json;
      try {
        json = JSON.parse(payload);
      } catch (_) {
        continue;
      }
      const piece = extractDelta(json);
      if (piece) {
        full += piece;
        if (onDelta) onDelta(piece);
      }
    }
  }
  if (!full) throw OaError("err_empty", "empty");
  return { text: full, usage: null };
}

function extractDelta(json) {
  if (!json) return "";
  const ch = json.choices && json.choices[0];
  if (!ch) return "";
  if (ch.delta) {
    if (typeof ch.delta.content === "string") return ch.delta.content;
    if (Array.isArray(ch.delta.content)) {
      return ch.delta.content.map(function (p) { return (p && p.text) || ""; }).join("");
    }
  }
  if (ch.message && typeof ch.message.content === "string") return ch.message.content;
  if (typeof ch.text === "string") return ch.text;
  return "";
}

function parseBufferedStream(raw) {
  let out = "";
  String(raw || "").split("\n").forEach(function (line) {
    const l = line.trim();
    if (l.indexOf("data:") !== 0) return;
    const p = l.slice(5).trim();
    if (!p || p === "[DONE]") return;
    try {
      out += extractDelta(JSON.parse(p));
    } catch (_) {}
  });
  return out;
}

/* ---------- port protocol ---------- */
const jobs = new Map(); // jobId -> { controller, port }

chrome.runtime.onConnect.addListener(function (port) {
  if (port.name !== "omar-ai") return;

  function reply(msg) {
    try {
      port.postMessage(msg);
    } catch (_) {
      /* client went away */
    }
  }

  port.onMessage.addListener(async function (msg) {
    if (!msg || !msg.type) return;

    if (msg.type === "abort") {
      const job = jobs.get(msg.id);
      if (job && job.port === port) job.controller.abort();
      return;
    }

    if (msg.type !== "chat") return;

    const id = msg.id || String(Date.now());
    const controller = new AbortController();
    jobs.set(id, { controller: controller, port: port });

    try {
      const settings = await getSettings();
      if (!settings.apiKey) throw OaError("err_no_key", "no key");
      const messages = Array.isArray(msg.messages) ? msg.messages : [];
      if (!messages.length) throw OaError("err_empty", "no messages");

      const wantStream = msg.stream !== false && settings.stream !== false;
      let result;
      if (wantStream) {
        result = await chatStream(
          settings,
          messages,
          function (delta) { reply({ type: "delta", id: id, text: delta }); },
          { signal: controller.signal }
        );
      } else {
        result = await chatOnce(settings, messages, { signal: controller.signal });
        reply({ type: "delta", id: id, text: result.text });
      }
      reply({ type: "done", id: id, text: result.text });
    } catch (err) {
      const code = (err && err.code) || "err_generic";
      reply({
        type: code === "err_cancelled" ? "aborted" : "error",
        id: id,
        code: code,
        message: (err && err.message) || ""
      });
    } finally {
      jobs.delete(id);
    }
  });

  port.onDisconnect.addListener(function () {
    // Only abort jobs that belong to this port; other clients keep running.
    const mine = [];
    jobs.forEach(function (job, id) {
      if (job.port === port) mine.push(id);
    });
    mine.forEach(function (id) {
      const job = jobs.get(id);
      if (job) {
        try { job.controller.abort(); } catch (_) {}
      }
      jobs.delete(id);
    });
  });
});

/* ---------- one-shot messages ---------- */
chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || !msg.type) return;

  if (msg.type === "test-connection") {
    (async function () {
      try {
        const settings = await getSettings();
        if (!settings.apiKey) throw OaError("err_no_key", "no key");
        const r = await chatOnce(
          settings,
          [
            { role: "system", content: "Reply with the single word: OK" },
            { role: "user", content: "ping" }
          ],
          { maxTokens: 16 }
        );
        sendResponse({ ok: true, sample: r.text.slice(0, 80) });
      } catch (err) {
        sendResponse({ ok: false, code: (err && err.code) || "err_generic", message: (err && err.message) || "" });
      }
    })();
    return true;
  }

  if (msg.type === "open-options") {
    chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === "run-selection") {
    const tabId = sender && sender.tab ? sender.tab.id : msg.tabId;
    if (typeof tabId === "number") runInTab(tabId, { type: "oa-run", action: msg.action, text: msg.text });
    sendResponse({ ok: true });
    return false;
  }
});

async function runInTab(tabId, payload) {
  try {
    await chrome.tabs.sendMessage(tabId, payload);
  } catch (_) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ["src/strings.js", "src/prompts.js", "src/content.js"]
      });
      await chrome.tabs.sendMessage(tabId, payload);
    } catch (e) {
      try {
        chrome.action.setBadgeText({ tabId: tabId, text: "!" });
        chrome.action.setBadgeBackgroundColor({ tabId: tabId, color: "#f43f5e" });
        setTimeout(function () {
          chrome.action.setBadgeText({ tabId: tabId, text: "" });
        }, 4000);
      } catch (_) {}
    }
  }
}

/* ---------- context menus ---------- */
const MENU_ITEMS = [
  { id: "oa-summarize", key: "cm_summarize", action: "summarize" },
  { id: "oa-explain", key: "cm_explain", action: "explain" },
  { id: "oa-rewrite", key: "cm_rewrite", action: "rewrite" },
  { id: "oa-translate", key: "cm_translate", action: "translate" }
];

async function buildMenus() {
  try {
    await chrome.contextMenus.removeAll();
  } catch (_) {}
  const stored = await chrome.storage.local.get(["lang"]);
  const lang = stored && stored.lang === "en" ? "en" : "ar";
  MENU_ITEMS.forEach(function (item) {
    chrome.contextMenus.create({
      id: item.id,
      title: OA.t(lang, item.key),
      contexts: ["selection"]
    });
  });
}

chrome.runtime.onInstalled.addListener(function (details) {
  buildMenus();
  if (details && details.reason === "install") {
    chrome.storage.local.get(Object.keys(DEFAULTS)).then(function (stored) {
      const patch = {};
      Object.keys(DEFAULTS).forEach(function (k) {
        if (stored[k] === undefined) patch[k] = DEFAULTS[k];
      });
      if (Object.keys(patch).length) chrome.storage.local.set(patch);
    });
  }
});

chrome.runtime.onStartup.addListener(buildMenus);

chrome.contextMenus.onClicked.addListener(function (info, tab) {
  if (!tab || typeof tab.id !== "number") return;
  const item = MENU_ITEMS.filter(function (m) { return m.id === info.menuItemId; })[0];
  if (!item) return;
  runInTab(tab.id, { type: "oa-run", action: item.action, text: info.selectionText || "" });
});
