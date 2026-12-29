/* Omar AI - tiny, dependency-free Markdown renderer (safe: escapes first, then formats). */
(function () {
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function inline(s) {
    let out = esc(s);
    out = out.replace(/`([^`]+)`/g, '<code class="oa-code">$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    out = out.replace(/(^|[\s(])_([^_\n]+)_/g, "$1<em>$2</em>");
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, function (m, label, url) {
      return '<a class="oa-link" href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + "</a>";
    });
    return out;
  }

  function render(md) {
    const lines = String(md == null ? "" : md).replace(/\r\n/g, "\n").split("\n");
    const html = [];
    let listType = null;
    let inCode = false;
    let codeBuf = [];
    let para = [];

    function closeList() {
      if (listType) {
        html.push("</" + listType + ">");
        listType = null;
      }
    }
    function flushPara() {
      if (para.length) {
        html.push('<p class="oa-p">' + inline(para.join(" ")) + "</p>");
        para = [];
      }
    }

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      const line = raw.replace(/\s+$/, "");

      if (/^```/.test(line.trim())) {
        if (inCode) {
          html.push('<pre class="oa-pre"><code>' + esc(codeBuf.join("\n")) + "</code></pre>");
          codeBuf = [];
          inCode = false;
        } else {
          flushPara();
          closeList();
          inCode = true;
        }
        continue;
      }
      if (inCode) {
        codeBuf.push(raw);
        continue;
      }
      if (!line.trim()) {
        flushPara();
        closeList();
        continue;
      }
      const h = /^(#{1,4})\s+(.*)$/.exec(line.trim());
      if (h) {
        flushPara();
        closeList();
        const lvl = Math.min(h[1].length + 2, 6);
        html.push("<h" + lvl + ' class="oa-h">' + inline(h[2]) + "</h" + lvl + ">");
        continue;
      }
      if (/^\s*([-*_]{3,})\s*$/.test(line)) {
        flushPara();
        closeList();
        html.push('<hr class="oa-hr">');
        continue;
      }
      const q = /^>\s?(.*)$/.exec(line);
      if (q) {
        flushPara();
        closeList();
        html.push('<blockquote class="oa-quote">' + inline(q[1]) + "</blockquote>");
        continue;
      }
      const ul = /^\s*[-*+]\s+(.*)$/.exec(line);
      const ol = /^\s*(\d+)[.)]\s+(.*)$/.exec(line);
      if (ul || ol) {
        flushPara();
        const want = ul ? "ul" : "ol";
        if (listType !== want) {
          closeList();
          html.push("<" + want + ' class="oa-list">');
          listType = want;
        }
        html.push("<li>" + inline(ul ? ul[1] : ol[2]) + "</li>");
        continue;
      }
      para.push(line.trim());
    }
    if (inCode && codeBuf.length) {
      html.push('<pre class="oa-pre"><code>' + esc(codeBuf.join("\n")) + "</code></pre>");
    }
    flushPara();
    closeList();
    return html.join("");
  }

  globalThis.OA = Object.assign(globalThis.OA || {}, { renderMarkdown: render, escapeHtml: esc });
})();
