# Omar AI — مساعد ذكي داخل المتصفح

إضافة كروم (Manifest V3) تلخّص أي صفحة، وتشرح وتحسّن وتترجم أي نص تحدده، وتجاوب على أسئلتك عن الصفحة التي تقرأها — بواجهة عربية وإنجليزية.

A Manifest V3 Chrome extension that summarizes any page, explains / rewrites / translates any selected text, and answers questions about the page you're reading. Arabic + English UI.

**المطوّر وصاحب التطبيق:** عمر مسعد — **للتواصل:** 01070111316
**Developer & app owner:** Omar Mosaad — **Contact:** 01070111316

![Omar AI](docs/screenshots/01-popup-chat.png)

---

## المحتويات · Contents

- [المميزات](#المميزات)
- [التثبيت للتجربة (تحميل غير محزّم)](#التثبيت-للتجربة-تحميل-غير-محزّم)
- [الإعداد: مفتاح API](#الإعداد-مفتاح-api)
- [الاستخدام](#الاستخدام)
- [الخصوصية](#الخصوصية)
- [بنية المشروع](#بنية-المشروع)
- [الرفع على GitHub](#الرفع-على-github)
- [النشر على متجر كروم](#النشر-على-متجر-كروم)
- [English](#english)

---

## المميزات

| الميزة | الوصف |
| --- | --- |
| **لخّص الصفحة** | ملخص في سطر + أهم النقاط + خلاصة، من محتوى الصفحة الفعلي. |
| **أهم النقاط** | قائمة مرقّمة بالحقائق والأرقام المهمة في الصفحة. |
| **اشرح المحدد** | شرح مبسّط لأي نص تحدده، مع سياق الصفحة. |
| **حسّن الصياغة** | إعادة كتابة أوضح وأقوى مع بيان ما تغيّر. |
| **ترجمة** | ترجمة النص المحدد أو محتوى الصفحة كامل (عربي ⇄ إنجليزي وأي لغة). |
| **اسأل عن الصفحة** | محادثة مبنية على محتوى الصفحة، مع حفظ المحادثة. |
| **قائمة السياق** | كليك يمين على أي نص: لخّص، اشرح، حسّن، ترجم — والنتيجة تظهر في لوحة داخل الصفحة. |
| **اختصار لوحة المفاتيح** | `Alt+Shift+O` لفتح الإضافة. |
| **نسخ وحفظ** | نسخ أي نتيجة أو حفظها في تبويب «السجل»، وتصدير المحادثة كملف Markdown. |
| **قراءة صوتية** | نطق آخر رد بصوت النظام. |
| **عربي/إنجليزي** | تبديل لغة الواجهة كامل، مع اتجاه RTL/LTR صحيح. |
| **بلا خادم** | يتصل مباشرة بمزوّدك بمفتاحك أنت. لا مفاتيح داخل الكود. |

## التثبيت للتجربة (تحميل غير محزّم)

1. نزّل المشروع (Code → Download ZIP) وفك الضغط، أو استخدم المجلد الذي وصلك.
2. افتح كروم واكتب في شريط العنوان: `chrome://extensions`
3. شغّل **وضع المطوّر / Developer mode** (مفتاح أعلى يمين الصفحة).
4. اضغط **تحميل غير محزّم / Load unpacked** واختر المجلد الذي فيه `manifest.json`.
5. ثبّت الإضافة على الشريط (أيقونة القطعة → دبوس) لتظهر أيقونة Omar AI.

## الإعداد: مفتاح API

1. اضغط أيقونة الإضافة → **الإعدادات** (أو زر «افتح الإعدادات» في شاشة البداية).
2. الصق مفتاح API الخاص بك، واختر مزوّدًا من الأزرار الجاهزة أو اكتب رابط الـ API والطراز يدويًا.
3. اضغط **اختبار الاتصال** — لازم تظهر «الاتصال يعمل ✓».
4. اضغط **حفظ الإعدادات**.

أمثلة على المزوّدين المتوافقين (المفتاح من حسابك، والطرازات تتغير مع الوقت — راجع قائمة الطرازات عند مزوّدك):

| المزوّد | Base URL | مثال للطراز |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Google Gemini (واجهة متوافقة) | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-2.0-flash` |
| Ollama محلي | `http://localhost:11434/v1` | `llama3.1` |

> المفتاح يُخزَّن في `chrome.storage.local` على جهازك فقط، ولا يُرسَل إلا إلى عنوان الـ API الذي تحدده أنت.

## الاستخدام

- **من الأيقونة:** اكتب سؤالك، أو شغّل أداة من تبويب «أدوات». اضغط زر المشبك لإرفاق محتوى الصفحة الحالية بالسؤال.
- **من الصفحة:** حدّد نصًا → كليك يمين → اختر أداة Omar AI. تظهر لوحة بالنتيجة أسفل الشاشة مع زر نسخ.
- **السجل:** أي نتيجة تحبها اضغط «حفظ»، وتجدها في تبويب «السجل» مع نسخ وحذف.

## الخصوصية

- لا يوجد خادم وسيط ولا تتبّع ولا تحليلات. لا حساب مطلوب.
- مفتاح API والمحادثات تُخزَّن محليًا في متصفحك فقط.
- عند استخدام «إرفاق محتوى الصفحة» أو أي أداة، يُرسَل نص الصفحة/النص المحدد إلى مزوّد الذكاء الاصطناعي الذي اخترته أنت كجزء من الطلب.
- لا تُرسل بيانات إلى أي طرف آخر.

التفاصيل الكاملة في [PRIVACY.md](PRIVACY.md).

## بنية المشروع

```
.
├── manifest.json            # تعريف الإضافة (MV3)
├── _locales/ar|en/          # اسم ووصف الإضافة بلغتين
├── icons/                   # 16 / 32 / 48 / 128
├── src/
│   ├── popup.html|css|js    # الواجهة الرئيسية (محادثة + أدوات + سجل)
│   ├── options.html|css|js  # الإعدادات واختبار الاتصال
│   ├── background.js        # service worker: نداء الـ API، البث، قائمة السياق
│   ├── content.js           # قراءة الصفحة + لوحة النتيجة داخل الصفحة
│   ├── panel.css            # تنسيق اللوحة داخل الصفحة
│   ├── strings.js           # نصوص عربي/إنجليزي + الإعدادات الافتراضية
│   ├── prompts.js           # صياغة الطلبات لكل أداة
│   └── markdown.js          # عرض Markdown بلا مكتبات خارجية
├── docs/screenshots/        # صور جاهزة للمتجر
└── scripts/package.sh       # يبني ملف zip جاهز للرفع
```

## الرفع على GitHub

```bash
git init
git add .
git commit -m "Omar AI: Chrome extension v1.0.0"
git branch -M main
git remote add origin https://github.com/<USERNAME>/omar-ai.git
git push -u origin main
```

أنشئ المستودع أولًا من github.com (New repository) بنفس الاسم، ثم نفّذ الأوامر أعلاه. لا يوجد أي مفتاح أو سر داخل المستودع، فرفعه آمن.

## النشر على متجر كروم

الرفع يحتاج حساب مطوّر باسمك وموافقة من جوجل، فالخطوات دي بتتعمل من حسابك:

1. سجّل في [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) وادفع رسوم التسجيل لمرة واحدة (تأكد من قيمتها الحالية على صفحة التسجيل).
2. **New item** → ارفع ملف `omar-ai-1.0.0.zip` (من مجلد `dist/` أو من `scripts/package.sh`).
3. املأ بيانات المتجر من [docs/STORE-LISTING.md](docs/STORE-LISTING.md): الاسم، الوصف المختصر (١٣٢ حرفًا)، الوصف الكامل بالعربي والإنجليزي، التصنيف (Productivity)، والصور.
4. تبويب **Privacy**: استخدم [PRIVACY.md](PRIVACY.md) كسياسة خصوصية (ارفعه على GitHub Pages أو أي رابط عام)، وبرّر كل صلاحية كما هو مكتوب في ملف الـ listing.
5. **Submit for review**. المراجعة عادة أيام قليلة، وقد يطلب الفريق توضيحًا لاستخدام `<all_urls>` — التبرير جاهز في ملف الـ listing.

## الرخصة

MIT — انظر [LICENSE](LICENSE). حقوق التطبيق لصاحبه: عمر مسعد.

---

## English

**Omar AI** is a Manifest V3 Chrome extension: summarize the current page, extract key points, explain / rewrite / translate selected text, and chat about the page — with a full Arabic + English interface (correct RTL and LTR).

### Features
- **Summarize page** — one-line summary, main points, takeaway.
- **Key points** — numbered, fact-dense list.
- **Explain selection** — plain-language explanation with page context.
- **Improve writing** — a clearer rewrite plus what changed.
- **Translate** — the selection or the whole page.
- **Ask about page** — grounded chat with saved history.
- **Right-click menu** on any selection: summarize, explain, rewrite, translate — results appear in an in-page panel.
- **Copy, save, export** — save results to the Saved tab, export the chat as Markdown, read the last answer aloud.
- **Bring your own key** — OpenAI-compatible (OpenAI, Groq, OpenRouter, Gemini, Ollama). No keys in the code, no middle server.

### Install (unpacked)
1. Download this repo as ZIP and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the folder that contains `manifest.json`.
4. Pin the extension to the toolbar.

### Configure
Open the extension → **Settings** → paste your API key → pick a preset (or set the base URL and model yourself) → **Test connection** → **Save**.

### Privacy
No analytics, no tracking, no server. Your key and chats stay in `chrome.local` storage on your device. Page text is sent only to the AI provider you configured, and only when you use a page tool or attach the page. See [PRIVACY.md](PRIVACY.md).

### Publish
Build the upload zip with `bash scripts/package.sh`, then follow the steps in [docs/STORE-LISTING.md](docs/STORE-LISTING.md).

### License
MIT © Omar Mosaad.
