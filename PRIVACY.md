# Privacy Policy — Omar AI

_Last updated: December 2025_

Omar AI is a Chrome extension that adds an AI assistant to your browser. It is built so that your data stays with you and goes only where you send it.

## What the extension stores

Stored locally in your browser (`chrome.storage.local`), on your device only:

- **Your API key**, the API base URL, and the model name you choose.
- **Your chat history and saved results** (so they survive closing the popup).
- **Your interface language and preferences.**

There is no Omar AI account, no sign-in, and no server operated by the developer. Nothing is synced to us.

## What leaves your device

When you use a feature, the extension sends a request **directly to the AI provider whose API key you configured** (for example OpenAI, Groq, OpenRouter, Google Gemini, or your own local Ollama). That request contains:

- The text you typed (your question or instruction).
- The text you selected, if you used a tool that works on a selection.
- The current page's title, URL and readable text, **only** if you used a page tool (summarize, key points, translate page) or turned on "attach page content".

No request is sent to the developer or to any other third party. There is no analytics, telemetry, advertising, or tracking of any kind.

The provider you chose processes that text under **its own** privacy policy and terms. Choose a provider whose policy you accept.

## What the extension does not do

- It does not read pages in the background or on a schedule. Page text is read only when you trigger a feature.
- It does not collect browsing history, keystrokes, form data, passwords, or cookies.
- It does not inject ads or affiliate links.
- It does not sell or share data with anyone.

## Permissions and why they exist

| Permission | Why |
| --- | --- |
| `storage` | Save your settings, chats and saved results locally. |
| `activeTab` + host access to pages | Read the current page's text when you ask for a summary or translation. |
| `scripting` | Inject the assistant panel into the page you're on when the right-click menu is used. |
| `contextMenus` | Add the summarize / explain / rewrite / translate items to the right-click menu. |

## Removing your data

Uninstalling the extension deletes everything it stored, including your API key and chats. You can also clear saved results and chat from inside the extension, or remove your key from the Settings page at any time.

## Contact

Developer and app owner: **Omar Mosaad** — **01070111316**
