# Chrome Web Store listing — Omar AI

Copy-paste ready. Fill the fields in the Developer Dashboard in this order.

---

## 1) Item name (45 characters max)

```
Omar AI — مساعد ذكي
```

Alternative if you want the plain name: `Omar AI`

## 2) Short description (132 characters max)

Arabic (pick one):

```
مساعد ذكي في المتصفح: لخّص أي صفحة، اشرح أو حسّن أو ترجم أي نص تحدده، واسأل عن الصفحة. يعمل بمفتاحك الخاص.
```
(118 chars)

English:

```
A smart browser assistant: summarize any page, explain, rewrite or translate any text you select, and ask about the page.
```
(121 chars)

## 3) Detailed description

### Arabic

```
Omar AI مساعد ذكي يعيش داخل متصفحك، يساعدك تفهم أي صفحة أو نص في ثواني — بواجهة عربية أصلية (من اليمين لليسار) وواجهة إنجليزية.

المميزات:
• لخّص الصفحة: ملخص في سطر، أهم النقاط، والخلاصة.
• أهم النقاط: قائمة مرقّمة بالحقائق والأرقام المهمة.
• اشرح المحدد: شرح مبسّط لأي نص تحدده مع سياق الصفحة.
• حسّن الصياغة: إعادة كتابة أوضح وأقوى مع بيان ما تغيّر.
• ترجمة: النص المحدد أو محتوى الصفحة كامل.
• اسأل عن الصفحة: محادثة مبنية على محتوى الصفحة مع حفظ المحادثة.
• قائمة السياق: كليك يمين على أي نص → لخّص / اشرح / حسّن / ترجم، والنتيجة تظهر في لوحة داخل الصفحة.
• نسخ وحفظ وتصدير، وقراءة صوتية لآخر رد.
• اختصار لوحة المفاتيح Alt+Shift+O.

الخصوصية أولًا:
• لا حساب ولا تسجيل، ولا يوجد خادم وسيط.
• مفتاح API والمحادثات تُخزَّن على جهازك فقط.
• أنت تختار المزوّد (OpenAI، Groq، OpenRouter، Gemini، أو Ollama محلي)، والطلبات تذهب مباشرة إليه.
• لا تحليلات ولا تتبّع ولا إعلانات.

تحتاج مفتاح API من مزوّد متوافق مع OpenAI. الإضافة لا توفّر اشتراكًا ولا مفتاحًا.

تطوير وصاحب التطبيق: عمر مسعد — للتواصل: 01070111316
```

### English

```
Omar AI is a smart assistant that lives in your browser and helps you understand any page or any text in seconds — with a native Arabic (right-to-left) interface and a full English one.

Features:
• Summarize page — one-line summary, main points, takeaway.
• Key points — a numbered, fact-dense list.
• Explain selection — plain-language explanation with page context.
• Improve writing — a clearer, stronger rewrite plus what changed.
• Translate — the selected text or the whole page.
• Ask about page — a grounded chat about the page you're reading.
• Right-click menu on any selection: summarize, explain, rewrite, translate — results appear in an in-page panel.
• Copy, save, export to Markdown, and read the last answer aloud.
• Keyboard shortcut: Alt+Shift+O.

Privacy first:
• No account, no sign-up, no middle server.
• Your API key and chats are stored only on your device.
• You choose the provider (OpenAI, Groq, OpenRouter, Gemini, or a local Ollama) and requests go straight to it.
• No analytics, no tracking, no ads.

You need an API key from an OpenAI-compatible provider. The extension does not include a subscription or a key.

Developer & app owner: Omar Mosaad — Contact: 01070111316
```

## 4) Category & language

- **Category:** Productivity → Tools
- **Primary language:** Arabic (`ar`) — add English as an additional language.
- **Store icon:** `icons/icon128.png`
- **Screenshots:** `docs/screenshots/01-popup-chat.png`, `02-in-page-panel.png` (1280×800 each; the store requires at least one, 1280×800 or 640×400).

## 5) Privacy tab (answers to the form)

**Single purpose statement:**

```
Omar AI lets the user summarize, explain, rewrite and translate web page content and selected text, and ask questions about the current page, using an AI provider the user configures with their own API key.
```

**Permission justifications:**

| Permission | Justification to paste |
| --- | --- |
| `storage` | Stores the user's own API key, preferences, chat history and saved results locally on their device. Nothing is synced to a server. |
| `activeTab` | Grants temporary access to the current tab only when the user clicks the extension, so its text can be summarized or translated. |
| `scripting` | Injects the result panel into the active page when the user picks an item from the right-click menu. |
| `contextMenus` | Adds the "summarize / explain / rewrite / translate selection" items to the right-click menu. |
| Host permission `<all_urls>` | Two reasons: (1) the extension must read page text on whichever site the user is on when they ask for a summary or translation; (2) the user's own API endpoint (for example api.openai.com, api.groq.com, openrouter.ai, generativelanguage.googleapis.com, or a local Ollama at localhost) must be reachable for the request. The extension never contacts any other host. |

**Remote code:** answer **No** — the extension ships all of its code; it only exchanges JSON messages with the user's chosen AI API.

**Data usage / disclosures:** tick **"Website content"** (page text is sent to the user's configured AI provider on request). Do not tick advertising, analytics, or sale of data. Confirm the three policy statements.

**Privacy policy URL:** publish `PRIVACY.md` (for example GitHub Pages: `https://<username>.github.io/omar-ai/PRIVACY`) and paste that URL.

## 6) Upload

```
dist/omar-ai-1.0.0.zip
```

Build it with `bash scripts/package.sh` after any change (it reads the version from `manifest.json`).

## 7) Notes for review (optional "Notes for the reviewer" field)

```
The extension requires the user's own OpenAI-compatible API key to work; without a key it shows a setup screen and makes no network calls. To test: open the extension, go to Settings, enter any key, then use the popup tools. No test account is needed because there is no backend of ours — requests go from the browser directly to the API host the user enters.
```
