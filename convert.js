// Word to Markdown: the conversion, with no page code, so the tests can run it on fixtures.
// Needs TurndownService and turndownPluginGfm loaded first. Exposes window.WordToMd.
(function (root) {
  'use strict';

  var MONO = /courier|consolas|menlo|monaco|monospace|source code|lucida console|fira code|jetbrains mono|andale mono/i;
  var LIST_STYLE = /mso-list:\s*(l\d+)\s+level(\d+)/i;
  var ORDERED_MARKER = /^\(?(\d+|[a-z]|[ivxlcdm]+)[.)]$/i;
  var TEXT_BULLET = /^[ \t]*[•●○◦▪■□‣⁃·][ \t]+/;

  function each(list, fn) { Array.prototype.slice.call(list).forEach(fn); }

  function unwrap(el) {
    var parent = el.parentNode;
    if (!parent) return;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    parent.removeChild(el);
  }

  function rename(el, tag) {
    var doc = el.ownerDocument;
    var next = doc.createElement(tag);
    while (el.firstChild) next.appendChild(el.firstChild);
    el.parentNode.replaceChild(next, el);
    return next;
  }

  function style(el) { return (el.getAttribute && el.getAttribute('style')) || ''; }

  function cleanText(s) { return s.replace(/\u00a0/g, ' ').replace(/[\u00ad\u200b]/g, ''); }

  function isBlank(el) {
    return !el.querySelector('img, table, hr, br') && cleanText(el.textContent).trim() === '';
  }

  function removeComments(doc) {
    var walker = doc.createTreeWalker(doc, NodeFilter.SHOW_COMMENT);
    var comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    comments.forEach(function (c) { c.parentNode.removeChild(c); });
  }

  // Word writes lists as paragraphs with "mso-list: l0 level2" in the style and the bullet or number in a
  // span marked "mso-list:Ignore". Rebuild real, nested <ul> and <ol> elements from them.
  function rebuildWordLists(doc) {
    var items = [];
    each(doc.body.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6'), function (p) {
      var m = style(p).match(LIST_STYLE);
      if (!m) return;
      var marker = '';
      var ignore = p.querySelector('[style*="mso-list:Ignore"], [style*="mso-list: Ignore"]');
      if (ignore) {
        marker = cleanText(ignore.textContent).trim();
        ignore.parentNode.removeChild(ignore);
      }
      items.push({ p: p, list: m[1], level: Number(m[2]), ordered: ORDERED_MARKER.test(marker) });
    });

    var i = 0;
    while (i < items.length) {
      // A run is consecutive list paragraphs under the same parent, with nothing but whitespace between them.
      var run = [items[i]];
      while (i + run.length < items.length) {
        var prev = run[run.length - 1].p;
        var next = items[i + run.length].p;
        var sib = prev.nextSibling;
        while (sib && sib.nodeType === 3 && !sib.textContent.trim()) sib = sib.nextSibling;
        if (sib !== next) break;
        run.push(items[i + run.length]);
      }
      buildList(doc, run);
      i += run.length;
    }
  }

  function buildList(doc, run) {
    var root = null;
    var stack = []; // { level, ordered, list }
    run.forEach(function (item) {
      while (stack.length && stack[stack.length - 1].level > item.level) stack.pop();
      var top = stack[stack.length - 1];
      if (top && top.level === item.level && top.ordered !== item.ordered) {
        stack.pop();
        top = stack[stack.length - 1];
      }
      if (!top || top.level < item.level) {
        var list = doc.createElement(item.ordered ? 'ol' : 'ul');
        if (top) {
          var lastLi = top.list.lastElementChild;
          if (!lastLi) { lastLi = doc.createElement('li'); top.list.appendChild(lastLi); }
          lastLi.appendChild(list);
        } else if (!root) {
          root = list;
          item.p.parentNode.insertBefore(root, item.p);
        } else {
          root.parentNode.insertBefore(list, item.p);
          root = list;
        }
        stack.push({ level: item.level, ordered: item.ordered, list: list });
        top = stack[stack.length - 1];
      }
      var li = doc.createElement('li');
      while (item.p.firstChild) li.appendChild(item.p.firstChild);
      top.list.appendChild(li);
      item.p.parentNode.removeChild(item.p);
    });
  }

  // A paragraph whose text is all in a monospace font is a line of code; consecutive ones become one block.
  function isCodeParagraph(p) {
    if (MONO.test(style(p))) return cleanText(p.textContent).trim() !== '';
    var walker = p.ownerDocument.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    var sawText = false;
    while (walker.nextNode()) {
      var t = walker.currentNode;
      if (!cleanText(t.textContent).trim()) continue;
      sawText = true;
      var el = t.parentNode, mono = false;
      while (el && el !== p.parentNode) {
        if (MONO.test(style(el))) { mono = true; break; }
        el = el.parentNode;
      }
      if (!mono) return false;
    }
    return sawText;
  }

  function rebuildCodeBlocks(doc) {
    var paras = Array.prototype.slice.call(doc.body.querySelectorAll('p')).filter(function (p) {
      return !p.closest('li, td, th, pre') && isCodeParagraph(p);
    });
    var done = new Set();
    paras.forEach(function (p) {
      if (done.has(p)) return;
      var lines = [p];
      var sib = p.nextElementSibling;
      while (sib && paras.indexOf(sib) >= 0) { lines.push(sib); sib = sib.nextElementSibling; }
      var pre = doc.createElement('pre');
      var code = doc.createElement('code');
      code.textContent = lines.map(function (l) { return cleanText(l.textContent).replace(/\s+$/, ''); }).join('\n');
      pre.appendChild(code);
      p.parentNode.insertBefore(pre, p);
      lines.forEach(function (l) { done.add(l); l.parentNode.removeChild(l); });
    });
  }

  // Google Docs and Word Online mark bold, italic, strikethrough, and code with styles, not tags.
  function stylesToTags(doc) {
    each(doc.body.querySelectorAll('b, strong'), function (b) {
      if (/^docs-internal-guid/.test(b.id || '') || /font-weight:\s*(normal|[1-4]00)/i.test(style(b))) unwrap(b);
    });
    each(doc.body.querySelectorAll('span, font'), function (el) {
      var s = style(el);
      if (!s && !el.getAttribute('face')) return;
      var face = s + ' ' + (el.getAttribute('face') || '');
      var wraps = [];
      if (MONO.test(face) && !el.closest('pre, code')) wraps.push('code');
      if (/font-weight:\s*(bold|[6-9]00)/i.test(s) && !el.closest('b, strong, h1, h2, h3, h4, h5, h6, th')) wraps.push('strong');
      if (/font-style:\s*italic/i.test(s) && !el.closest('i, em')) wraps.push('em');
      if (/text-decoration[^;]*line-through/i.test(s)) wraps.push('del');
      wraps.forEach(function (tag) {
        var w = doc.createElement(tag);
        while (el.firstChild) w.appendChild(el.firstChild);
        el.appendChild(w);
      });
    });
  }

  // GFM tables need a header row and one line per cell.
  function prepareTables(doc) {
    each(doc.body.querySelectorAll('table'), function (table) {
      each(table.querySelectorAll('thead, tbody, tfoot, tr'), function (part) {
        each(part.childNodes, function (n) { if (n.nodeType === 3 && !n.textContent.trim()) part.removeChild(n); });
      });
      each(table.childNodes, function (n) { if (n.nodeType === 3 && !n.textContent.trim()) table.removeChild(n); });
      var first = table.rows[0];
      if (first && !table.tHead && !first.querySelector('th')) {
        each(first.cells, function (td) { rename(td, 'th'); });
      }
      // A header row is bold already; Word's own bold in it would only add asterisks.
      each(table.querySelectorAll('th b, th strong'), unwrap);
      each(table.querySelectorAll('td, th'), function (cell) {
        var blocks = cell.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6, li');
        each(blocks, function (b, k) {
          if (k < blocks.length - 1 && cleanText(b.textContent).trim()) b.appendChild(doc.createElement('br'));
          unwrap(b);
        });
        each(cell.querySelectorAll('ul, ol'), unwrap);
        // Trailing line breaks inside a cell would end the row early.
        while (cell.lastChild && (cell.lastChild.nodeName === 'BR' || (cell.lastChild.nodeType === 3 && !cell.lastChild.textContent.trim()))) cell.removeChild(cell.lastChild);
      });
    });
  }

  // Word copies images as files in a temporary folder that a web page cannot read. Name them instead.
  function nameLocalImages(doc) {
    var n = 0;
    each(doc.body.querySelectorAll('img'), function (img) {
      var src = img.getAttribute('src') || '';
      if (/^(https?:|data:image\/)/i.test(src)) return;
      n += 1;
      img.setAttribute('src', 'image-' + n + '.png');
      if (!img.getAttribute('alt')) img.setAttribute('alt', 'Image ' + n);
    });
    return n;
  }

  function stripAttributes(doc) {
    var keep = { A: ['href', 'title'], IMG: ['src', 'alt', 'title'], OL: ['start'], TD: ['align'], TH: ['align'], CODE: [] };
    each(doc.body.querySelectorAll('*'), function (el) {
      var allowed = keep[el.nodeName] || [];
      each(el.attributes, function (a) { if (allowed.indexOf(a.name) < 0) el.removeAttribute(a.name); });
    });
    each(doc.body.querySelectorAll('a'), function (a) {
      var href = a.getAttribute('href') || '';
      if (!href || /^#_/.test(href) || /^file:/i.test(href)) unwrap(a);
    });
  }

  function cleanTextNodes(doc) {
    var walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) walker.currentNode.textContent = cleanText(walker.currentNode.textContent);
  }

  function makeTurndown() {
    var td = new root.TurndownService({
      headingStyle: 'atx',
      hr: '---',
      bulletListMarker: '-',
      codeBlockStyle: 'fenced',
      emDelimiter: '*',
      strongDelimiter: '**'
    });
    td.use(root.turndownPluginGfm.gfm);
    var escape = td.escape.bind(td);
    td.escape = function (s) { return escape(s).replace(/\|/g, '\\|'); };
    td.remove(['script', 'style', 'title', 'meta', 'link']);
    // A Markdown line break would end the table row, so a break inside a cell stays an HTML <br>.
    td.addRule('cellBreak', {
      filter: function (node) { return node.nodeName === 'BR' && !!node.closest('td, th'); },
      replacement: function () { return '<br>'; }
    });
    td.addRule('listItem', {
      filter: 'li',
      replacement: function (content, node, options) {
        var parent = node.parentNode;
        var prefix = options.bulletListMarker + ' ';
        if (parent.nodeName === 'OL') {
          var start = Number(parent.getAttribute('start')) || 1;
          prefix = (start + Array.prototype.indexOf.call(parent.children, node)) + '. ';
        }
        content = content.replace(/^\n+/, '').replace(/\n+$/, '\n').replace(/\n(?!$)/g, '\n' + ' '.repeat(prefix.length));
        return prefix + content + (node.nextSibling && !/\n$/.test(content) ? '\n' : '');
      }
    });
    return td;
  }

  function tidy(md) {
    return md
      .replace(/[ \t]+$/gm, function (m) { return m === '  ' ? m : ''; })
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // Formatted paste (text/html from Word, Google Docs, or a web page) to Markdown.
  function htmlToMarkdown(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    removeComments(doc);
    each(doc.querySelectorAll('script, style, meta, link, title, xml, template'), function (el) { el.parentNode.removeChild(el); });
    each(doc.body.querySelectorAll('*'), function (el) {
      if (el.nodeName.indexOf(':') < 0) return;
      if (/^V:/i.test(el.nodeName)) el.parentNode.removeChild(el); else unwrap(el);
    });
    each(doc.body.querySelectorAll('p.MsoTitle'), function (p) { rename(p, 'h1'); });
    rebuildWordLists(doc);
    rebuildCodeBlocks(doc);
    stylesToTags(doc);
    each(doc.body.querySelectorAll('p, div'), function (p) { if (isBlank(p)) p.parentNode.removeChild(p); });
    prepareTables(doc);
    var images = nameLocalImages(doc);
    stripAttributes(doc);
    cleanTextNodes(doc);
    var markdown = tidy(makeTurndown().turndown(doc.body.innerHTML));
    return {
      markdown: markdown,
      images: images,
      lists: (markdown.match(/^(\s*)([-]|\d+\.) /gm) || []).length,
      tables: doc.body.querySelectorAll('table').length
    };
  }

  // Plain text paste: keep the lines as they are, turn bullet characters at the start of a line into "- ".
  function textToMarkdown(text) {
    var markdown = cleanText(text.replace(/\r\n?/g, '\n'))
      .split('\n')
      .map(function (line) { return line.replace(TEXT_BULLET, '- '); })
      .join('\n');
    return { markdown: tidy(markdown), images: 0, lists: 0, tables: 0 };
  }

  function looksLikeHtml(text) {
    return /^\s*</.test(text) && /<\/?(p|div|span|h[1-6]|ul|ol|li|table|b|i|strong|em|a|br|html|body)\b/i.test(text);
  }

  root.WordToMd = { htmlToMarkdown: htmlToMarkdown, textToMarkdown: textToMarkdown, looksLikeHtml: looksLikeHtml };
})(typeof window !== 'undefined' ? window : this);
