/* Safe, dependency-free Markdown renderer for Hub plugin READMEs.
 * Escapes all HTML and only allows http(s), mailto and relative links. */
(function () {
  'use strict';

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(raw) {
    var url = String(raw || '').trim();
    if (!url) return '#';
    if (/^(https?:|mailto:)/i.test(url)) return url;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) return '#'; // reject javascript:, data:, vbscript:, etc.
    if (url.charAt(0) === '/' || url.charAt(0) === '#' || /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._~%!$&'()*+,;=:@-]*)*$/.test(url)) {
      return url;
    }
    return '#';
  }

  function inline(text) {
    var source = String(text == null ? '' : text);
    var out = '';
    var i = 0;
    while (i < source.length) {
      // inline code
      if (source.charAt(i) === '`') {
        var endCode = source.indexOf('`', i + 1);
        if (endCode > i + 1) {
          out += '<code>' + escapeHtml(source.slice(i + 1, endCode)) + '</code>';
          i = endCode + 1;
          continue;
        }
      }
      // bold
      if (source.substr(i, 2) === '**') {
        var endBold = source.indexOf('**', i + 2);
        if (endBold > i + 2) {
          out += '<strong>' + inline(source.slice(i + 2, endBold)) + '</strong>';
          i = endBold + 2;
          continue;
        }
      }
      // italic (single * or _)
      var ch = source.charAt(i);
      if (ch === '*' || ch === '_') {
        var endItalic = source.indexOf(ch, i + 1);
        if (endItalic > i + 1) {
          out += '<em>' + inline(source.slice(i + 1, endItalic)) + '</em>';
          i = endItalic + 1;
          continue;
        }
      }
      // links [label](url)
      if (ch === '[') {
        var linkMatch = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(source.slice(i));
        if (linkMatch) {
          out += '<a href="' + escapeHtml(safeUrl(linkMatch[2])) + '" rel="noopener noreferrer">' +
            inline(linkMatch[1]) + '</a>';
          i += linkMatch[0].length;
          continue;
        }
      }
      // image syntax reduced to a safe link label
      if (ch === '!' && source.charAt(i + 1) === '[') {
        var imgMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)/.exec(source.slice(i));
        if (imgMatch) {
          var label = imgMatch[1] || 'image';
          out += '<a href="' + escapeHtml(safeUrl(imgMatch[2])) + '" rel="noopener noreferrer">[image: ' +
            escapeHtml(label) + ']</a>';
          i += imgMatch[0].length;
          continue;
        }
      }
      // plain text up to next special character
      var next = i + 1;
      while (next < source.length && '`*_! ['.indexOf(source.charAt(next)) === -1) next++;
      out += escapeHtml(source.slice(i, next));
      i = next;
    }
    return out;
  }

  function splitTableRow(line) {
    var trimmed = line.trim();
    if (trimmed.charAt(0) === '|') trimmed = trimmed.slice(1);
    if (trimmed.charAt(trimmed.length - 1) === '|') trimmed = trimmed.slice(0, -1);
    return trimmed.split('|').map(function (cell) { return cell.trim(); });
  }

  function isTableDivider(line) {
    var cells = splitTableRow(line);
    return cells.length > 0 && cells.every(function (cell) {
      return /^:?-{3,}:?$/.test(cell.replace(/\s+/g, ''));
    });
  }

  function listLine(line) {
    var m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(line);
    if (!m) return null;
    return {
      indent: m[1].replace(/\t/g, '  ').length,
      ordered: /\d/.test(m[2].charAt(0)),
      text: m[3]
    };
  }

  function renderList(lines) {
    var html = '';
    var stack = [];
    var i = 0;
    while (i < lines.length) {
      var item = listLine(lines[i]);
      if (!item) { i++; continue; }
      while (stack.length && item.indent < stack[stack.length - 1].indent) {
        html += '</li></' + stack.pop().tag + '>';
      }
      if (!stack.length || item.indent > stack[stack.length - 1].indent) {
        var tag = item.ordered ? 'ol' : 'ul';
        html += '<' + tag + '>';
        stack.push({ indent: item.indent, tag: tag });
      } else if (stack[stack.length - 1].tag !== (item.ordered ? 'ol' : 'ul')) {
        html += '</li></' + stack.pop().tag + '>';
        var nextTag = item.ordered ? 'ol' : 'ul';
        html += '<' + nextTag + '>';
        stack.push({ indent: item.indent, tag: nextTag });
      } else {
        html += '</li>';
      }
      html += '<li>' + inline(item.text);
      i++;
      // continuation lines: indented non-list text joins item
      while (i < lines.length && lines[i].trim() && !listLine(lines[i]) &&
        lines[i].match(/^\s+/)) {
        html += ' ' + inline(lines[i].trim());
        i++;
      }
    }
    while (stack.length) html += '</li></' + stack.pop().tag + '>';
    return html;
  }

  function render(markdown) {
    var source = String(markdown == null ? '' : markdown)
      .replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\t/g, '  ');
    var lines = source.split('\n');
    var html = '';
    var i = 0;
    var paragraph = [];

    function flushParagraph() {
      if (paragraph.length) {
        html += '<p>' + inline(paragraph.join(' ')) + '</p>';
        paragraph = [];
      }
    }

    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      // fenced code blocks
      if (trimmed.indexOf('```') === 0) {
        flushParagraph();
        var code = [];
        i++;
        while (i < lines.length && lines[i].trim().indexOf('```') !== 0) {
          code.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        html += '<pre><code>' + escapeHtml(code.join('\n')) + '</code></pre>';
        continue;
      }

      // blank line
      if (!trimmed) {
        flushParagraph();
        i++;
        continue;
      }

      // headings
      var heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
      if (heading) {
        flushParagraph();
        var level = heading[1].length;
        html += '<h' + level + '>' + inline(heading[2].trim()) + '</h' + level + '>';
        i++;
        continue;
      }

      // horizontal rule
      if (/^([-*_])(\s*\1){2,}$/.test(trimmed)) {
        flushParagraph();
        html += '<hr>';
        i++;
        continue;
      }

      // tables
      if (line.indexOf('|') !== -1 && i + 1 < lines.length && isTableDivider(lines[i + 1])) {
        flushParagraph();
        var headerCells = splitTableRow(line);
        var aligns = splitTableRow(lines[i + 1]).map(function (cell) {
          var c = cell.trim();
          var left = c.charAt(0) === ':';
          var right = c.charAt(c.length - 1) === ':';
          return left && right ? 'center' : right ? 'right' : left ? 'left' : '';
        });
        html += '<div class="md-table-wrap"><table><thead><tr>';
        headerCells.forEach(function (cell, idx) {
          var align = aligns[idx] ? ' style="text-align:' + aligns[idx] + '"' : '';
          html += '<th' + align + '>' + inline(cell) + '</th>';
        });
        html += '</tr></thead><tbody>';
        i += 2;
        while (i < lines.length && lines[i].trim() && lines[i].indexOf('|') !== -1) {
          var cells = splitTableRow(lines[i]);
          html += '<tr>';
          for (var cidx = 0; cidx < headerCells.length; cidx++) {
            var align = aligns[cidx] ? ' style="text-align:' + aligns[cidx] + '"' : '';
            html += '<td' + align + '>' + inline(cells[cidx] || '') + '</td>';
          }
          html += '</tr>';
          i++;
        }
        html += '</tbody></table></div>';
        continue;
      }

      // blockquote
      if (/^>\s?/.test(trimmed)) {
        flushParagraph();
        var quote = [];
        while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
          quote.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        html += '<blockquote>' + render(quote.join('\n')) + '</blockquote>';
        continue;
      }

      // lists
      if (listLine(line)) {
        flushParagraph();
        var listLines = [];
        while (i < lines.length) {
          var current = lines[i];
          if (!current.trim()) {
            // a blank line ends the list unless the next line is another list item
            if (i + 1 < lines.length && listLine(lines[i + 1])) { i++; continue; }
            break;
          }
          if (listLine(current) || /^\s+/.test(current)) {
            listLines.push(current);
            i++;
            continue;
          }
          break;
        }
        html += renderList(listLines);
        continue;
      }

      paragraph.push(trimmed);
      i++;
    }
    flushParagraph();
    return html;
  }

  var api = { render: render, escapeHtml: escapeHtml, safeUrl: safeUrl, inline: inline };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.AetherionMarkdown = api;
})();
