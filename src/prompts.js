/* Omar AI - prompt builders shared by popup, content script and service worker */
(function () {
  const MAX_PAGE_CHARS = 14000;

  function clip(text, n) {
    const t = String(text || "").replace(/\s+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
    const max = n || MAX_PAGE_CHARS;
    return t.length > max ? t.slice(0, max) + "\n…[truncated]" : t;
  }

  function sys(lang) {
    const ar =
      "أنت Omar AI، مساعد ذكي داخل متصفح كروم. أجب بنفس لغة المستخدم، بدقة واختصار وبلا حشو. " +
      "استخدم تنسيق Markdown بسيطًا (عناوين قصيرة، نقاط، **عريض** عند الحاجة) ولا تكرر الطلب قبل الإجابة. " +
      "لو كان النص المرفق غير كافٍ للإجابة فقل ذلك بصراحة بدل التخمين.";
    const en =
      "You are Omar AI, a smart assistant living inside the Chrome browser. Answer in the user's language, " +
      "precisely and concisely, with no filler. Use light Markdown (short headings, bullets, **bold** when useful) " +
      "and never restate the request before answering. If the supplied text is not enough to answer, say so plainly " +
      "instead of guessing.";
    return { role: "system", content: lang === "en" ? en : ar };
  }

  function pageBlock(title, url, text) {
    return (
      "PAGE TITLE: " + (title || "(none)") + "\n" +
      "PAGE URL: " + (url || "(none)") + "\n" +
      "PAGE CONTENT:\n\"\"\"\n" + clip(text) + "\n\"\"\""
    );
  }

  const P = {
    summarizePage: function (lang, page) {
      const ask =
        lang === "en"
          ? "Summarize this page for me.\n\nFormat:\n**In one line:** …\n\n**The main points:**\n- 3 to 5 short bullets\n\n**Why it matters:** one sentence."
          : "لخّص لي هذه الصفحة.\n\nبالتنسيق التالي:\n**في سطر واحد:** …\n\n**أهم النقاط:**\n- من ٣ إلى ٥ نقاط قصيرة\n\n**الخلاصة:** جملة واحدة.";
      return [sys(lang), { role: "user", content: ask + "\n\n" + pageBlock(page.title, page.url, page.text) }];
    },
    keyPoints: function (lang, page) {
      const ask =
        lang === "en"
          ? "Extract the key points of this page as a numbered list. Each point: one tight sentence, concrete facts and numbers included. Maximum 8 points."
          : "استخرج أهم النقاط من هذه الصفحة كقائمة مرقّمة. كل نقطة جملة واحدة مركّزة، مع الأرقام والحقائق المهمة. بحد أقصى ٨ نقاط.";
      return [sys(lang), { role: "user", content: ask + "\n\n" + pageBlock(page.title, page.url, page.text) }];
    },
    explain: function (lang, selection, page) {
      const ask =
        lang === "en"
          ? "Explain the selected text below in plain language: what it means, why it matters, and any term a non-expert would trip on. Keep it short.\n\nSELECTED TEXT:\n\"\"\"\n" + clip(selection, 6000) + "\n\"\"\""
          : "اشرح النص المحدد أدناه بلغة بسيطة: ماذا يعني، ولماذا هو مهم، وأي مصطلح قد يحيّر غير المتخصص. باختصار.\n\nالنص المحدد:\n\"\"\"\n" + clip(selection, 6000) + "\n\"\"\"";
      const msgs = [sys(lang), { role: "user", content: ask }];
      if (page && page.text) msgs.push({ role: "user", content: "سياق الصفحة (اختياري):\n" + pageBlock(page.title, page.url, clip(page.text, 3000)) });
      return msgs;
    },
    rewrite: function (lang, selection) {
      const ask =
        lang === "en"
          ? "Rewrite the selected text so it is clearer, tighter and more professional, keeping the original meaning and language. Give the rewrite first, then at most three short bullets saying what you changed.\n\nSELECTED TEXT:\n\"\"\"\n" + clip(selection, 6000) + "\n\"\"\""
          : "أعد كتابة النص المحدد ليكون أوضح وأقوى وأكثر احترافية مع الحفاظ على المعنى ولغة النص الأصلية. اكتب الصياغة الجديدة أولًا، ثم من ٣ نقاط قصيرة كحد أقصى توضح ما غيّرته.\n\nالنص المحدد:\n\"\"\"\n" + clip(selection, 6000) + "\n\"\"\"";
      return [sys(lang), { role: "user", content: ask }];
    },
    translate: function (lang, selection, target) {
      const to = target || (lang === "ar" ? "English" : "Arabic");
      const ask =
        lang === "en"
          ? "Translate the text below into " + to + ". Output only the translation, keeping the original formatting and line breaks.\n\nTEXT:\n\"\"\"\n" + clip(selection, 8000) + "\n\"\"\""
          : "ترجم النص أدناه إلى " + to + ". أخرج الترجمة فقط مع الحفاظ على التنسيق وفواصل الأسطر.\n\nالنص:\n\"\"\"\n" + clip(selection, 8000) + "\n\"\"\"";
      return [sys(lang), { role: "user", content: ask }];
    },
    askPage: function (lang, question, page) {
      const ask =
        lang === "en"
          ? "Answer this question using the page below. If the page doesn't contain the answer, say so and answer from general knowledge, clearly marking which part is not from the page.\n\nQUESTION: " + question
          : "أجب عن هذا السؤال بالاعتماد على الصفحة أدناه. لو لم تكن الإجابة موجودة في الصفحة فقل ذلك، وأجب من معرفتك العامة مع توضيح الجزء غير الموجود في الصفحة.\n\nالسؤال: " + question;
      return [sys(lang), { role: "user", content: ask + "\n\n" + pageBlock(page.title, page.url, page.text) }];
    },
    translatePage: function (lang, page) {
      const ask =
        lang === "en"
          ? "Translate the main content of this page into Arabic, keeping headings and structure. Skip navigation, menus and ads."
          : "ترجم المحتوى الأساسي لهذه الصفحة إلى الإنجليزية، مع الحفاظ على العناوين والبنية. تجاهل القوائم والتنقل والإعلانات.";
      return [sys(lang), { role: "user", content: ask + "\n\n" + pageBlock(page.title, page.url, page.text) }];
    },
    selectionAction: function (action, lang, text, page) {
      if (action === "explain") return P.explain(lang, text, page);
      if (action === "rewrite") return P.rewrite(lang, text);
      if (action === "translate") return P.translate(lang, text, lang === "ar" ? "English" : "Arabic");
      if (action === "summarize") {
        const ask = lang === "en" ? "Summarize the selected text in 3 bullets." : "لخّص النص المحدد في ٣ نقاط.";
        return [sys(lang), { role: "user", content: ask + "\n\n\"\"\"\n" + clip(text, 8000) + "\n\"\"\"" }];
      }
      return P.explain(lang, text, page);
    },
    clip: clip,
    MAX_PAGE_CHARS: MAX_PAGE_CHARS
  };

  P.system = sys;
  P.pageBlock = pageBlock;
  P.chat = function (lang, history, question, page) {
    const msgs = [sys(lang)];
    if (page && page.text) {
      msgs.push({
        role: "system",
        content: "The user is currently on this page. Use it as context when relevant.\n" +
          pageBlock(page.title, page.url, page.text)
      });
    }
    (history || []).forEach(function (m) {
      if (m && m.role && m.text) msgs.push({ role: m.role, content: m.text });
    });
    msgs.push({ role: "user", content: question });
    return msgs;
  };

  globalThis.OA = Object.assign(globalThis.OA || {}, { prompts: P });
})();
