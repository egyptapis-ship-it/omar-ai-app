/* Omar AI - settings logic. Developer & app owner: Omar Mosaad - 01070111316 */
(function () {
  const $ = function (s) { return document.querySelector(s); };
  const D = OA.DEFAULTS;
  let lang = "ar";

  const PRESETS = [
    { label: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
    { label: "Groq", baseUrl: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
    { label: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "openai/gpt-4o-mini" },
    { label: "Gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-2.0-flash" },
    { label: "Ollama (local)", baseUrl: "http://localhost:11434/v1", model: "llama3.1" }
  ];

  const t = function (k) { return OA.t(lang, k); };

  function setStatus(text, kind) {
    const el = $("#status");
    el.textContent = text || "";
    el.className = "status" + (kind ? " " + kind : "");
  }

  function applyLang() {
    const dir = lang === "en" ? "ltr" : "rtl";
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    OA.applyStatic(document, lang);
    $("#creditsDev").textContent = t("credit_dev") + ": " + (lang === "ar" ? "عمر مسعد" : "Omar Mosaad");
    $("#langAr").classList.toggle("is-active", lang === "ar");
    $("#langEn").classList.toggle("is-active", lang === "en");
    $("#langSel").value = lang;
    $("#toggleKey").textContent = $("#apiKey").type === "password" ? t("opt_key_show") : t("opt_key_hide");
    renderPresets();
  }

  function renderPresets() {
    const box = $("#presets");
    box.innerHTML = "";
    PRESETS.forEach(function (p) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "preset";
      b.textContent = p.label;
      b.addEventListener("click", function () {
        $("#baseUrl").value = p.baseUrl;
        $("#model").value = p.model;
        setStatus(p.label + " · " + p.model);
      });
      box.appendChild(b);
    });
  }

  async function load() {
    const stored = await chrome.storage.local.get(Object.keys(D));
    const s = Object.assign({}, D, stored || {});
    lang = s.lang === "en" ? "en" : "ar";
    $("#apiKey").value = s.apiKey || "";
    $("#baseUrl").value = s.baseUrl || D.baseUrl;
    $("#model").value = s.model || D.model;
    $("#stream").checked = s.stream !== false;
    $("#temp").value = typeof s.temperature === "number" ? s.temperature : D.temperature;
    $("#tempOut").textContent = $("#temp").value;
    applyLang();
  }

  function collect() {
    return {
      apiKey: $("#apiKey").value.trim(),
      baseUrl: ($("#baseUrl").value.trim() || D.baseUrl),
      model: ($("#model").value.trim() || D.model),
      lang: $("#langSel").value === "en" ? "en" : "ar",
      stream: $("#stream").checked,
      temperature: parseFloat($("#temp").value) || 0
    };
  }

  async function save(silent) {
    const data = collect();
    lang = data.lang;
    await chrome.storage.local.set(data);
    applyLang();
    if (!silent) setStatus(t("opt_saved"), "ok");
    return data;
  }

  async function test() {
    const btn = $("#testBtn");
    btn.disabled = true;
    setStatus(t("opt_testing"));
    try {
      await save(true);
      const res = await chrome.runtime.sendMessage({ type: "test-connection" });
      if (res && res.ok) {
        setStatus(t("opt_ok") + (res.sample ? "  (" + res.sample + ")" : ""), "ok");
      } else {
        const code = (res && res.code) || "err_generic";
        setStatus(t(code) + (res && res.message ? " — " + res.message : ""), "bad");
      }
    } catch (e) {
      setStatus(t("err_network"), "bad");
    } finally {
      btn.disabled = false;
    }
  }

  function bind() {
    $("#saveBtn").addEventListener("click", function () { save(false); });
    $("#testBtn").addEventListener("click", test);

    $("#toggleKey").addEventListener("click", function () {
      const input = $("#apiKey");
      input.type = input.type === "password" ? "text" : "password";
      $("#toggleKey").textContent = input.type === "password" ? t("opt_key_show") : t("opt_key_hide");
    });

    $("#langAr").addEventListener("click", function () { lang = "ar"; save(true).then(applyLang); });
    $("#langEn").addEventListener("click", function () { lang = "en"; save(true).then(applyLang); });
    $("#langSel").addEventListener("change", function () { lang = $("#langSel").value; save(true).then(applyLang); });

    $("#temp").addEventListener("input", function () {
      $("#tempOut").textContent = $("#temp").value;
    });

    $("#resetBtn").addEventListener("click", async function () {
      await chrome.storage.local.set({
        apiKey: "",
        baseUrl: D.baseUrl,
        model: D.model,
        stream: D.stream,
        temperature: D.temperature
      });
      await load();
      setStatus(t("opt_saved"), "ok");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    bind();
    load();
  });
})();
