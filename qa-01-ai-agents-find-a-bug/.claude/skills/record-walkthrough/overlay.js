// Captions, highlight boxes and title cards drawn into the page, so they appear in an agent-browser recording.
// `ab.sh overlay` injects this before running each scene's JS. A page load drops it; injecting again is safe.
//
// API (all on window.__wt):
//   caption(html)                     caption bar at the bottom; caption(null) removes it
//   card(title, [paragraphs])         full-screen title card; card(null) removes it
//   hl(target, kind, label, place)    box around the target, with an optional label
//                                     kind: 'ok' (green), 'bad' (red), 'info' (blue) or any CSS color
//                                     place: where the label goes: 'above', 'below', 'left' or 'right'
//   clear()                           removes every box and label
// Targets for hl:
//   'button=Sign out', 'link=Next'    a button or link by its exact text
//   'text=Page 1 of 2'                the innermost elements with exactly this text
//   'match=Page \\d+ of \\d+'         text matching a regular expression (works on bare text nodes too)
//   'column=Issued'                   the body cells under the table header with this text
//   'rows'                            the table's data rows
//   anything else                     a CSS selector, e.g. 'table' or 'nav[aria-label="Pagination"]'
// Caption and card HTML can use <span class=q> (quote, yellow), <span class=ok> (green), <span class=bad> (red).
(() => {
  if (window.__wt) return;

  const style = document.createElement('style');
  style.textContent = `
    #__wt-cap { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%);
      width: calc(100% - 80px); max-width: 1100px; box-sizing: border-box;
      background: rgba(17, 24, 39, .93); color: #fff; font: 500 21px/1.45 "Segoe UI", system-ui, sans-serif;
      padding: 14px 22px; border-radius: 10px; z-index: 2147483646; box-shadow: 0 6px 24px rgba(0, 0, 0, .35); }
    #__wt-cap .q, #__wt-card .q { color: #fde68a; }
    #__wt-cap .bad, #__wt-card .bad { color: #fca5a5; font-weight: 700; }
    #__wt-cap .ok, #__wt-card .ok { color: #86efac; font-weight: 700; }
    .__wt-box { position: absolute; pointer-events: none; border: 4px solid; border-radius: 6px;
      z-index: 2147483645; box-sizing: border-box; }
    .__wt-badge { position: absolute; pointer-events: none; font: 700 15px/1 "Segoe UI", system-ui, sans-serif;
      color: #fff; padding: 6px 9px; border-radius: 5px; z-index: 2147483645; white-space: nowrap; }
    #__wt-card { position: fixed; inset: 0; background: rgba(17, 24, 39, .95); color: #fff; display: flex;
      flex-direction: column; align-items: center; justify-content: center; text-align: center;
      z-index: 2147483647; font-family: "Segoe UI", system-ui, sans-serif; padding: 60px; box-sizing: border-box; }
    #__wt-card h1 { font-size: 40px; margin: 0 0 22px; }
    #__wt-card p { font-size: 23px; line-height: 1.5; max-width: 950px; margin: 0 0 12px; color: #e5e7eb; }
  `;
  style.dataset.wt = '';
  document.head.appendChild(style);

  const COLORS = { ok: '#16a34a', bad: '#dc2626', info: '#2563eb' };
  const isOverlay = (node) => !!(node.nodeType === 1 ? node : node.parentElement)?.closest('[data-wt]');
  const sized = (r) => r.width > 0 && r.height > 0;
  const rect = (e) => e.getBoundingClientRect();
  const exact = (sel, text) => [...document.querySelectorAll(sel)].filter((e) => !isOverlay(e) && e.textContent.trim() === text);
  const dataRows = () => [...document.querySelectorAll('table tr')].filter((r) => r.querySelector('td'));

  const textRects = (re) => {
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (isOverlay(n) || !re.test(n.textContent)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      out.push(range.getBoundingClientRect());
    }
    return out;
  };

  const rectsFor = (target) => {
    const i = target.indexOf('=');
    const kind = i > 0 ? target.slice(0, i) : '';
    const arg = target.slice(i + 1);
    switch (kind) {
      case 'button': return exact('button, [role=button], input[type=submit]', arg).map(rect);
      case 'link': return exact('a, [role=link]', arg).map(rect);
      case 'text': return exact('body *', arg).filter((e) => ![...e.children].some((c) => c.textContent.trim() === arg)).map(rect);
      case 'match': return textRects(new RegExp(arg));
      case 'column': {
        const th = exact('th', arg)[0];
        return th ? dataRows().map((r) => r.cells[th.cellIndex]).filter(Boolean).map(rect) : [];
      }
      default:
        if (target === 'rows') return dataRows().map(rect);
        try {
          return [...document.querySelectorAll(target)].filter((e) => !isOverlay(e)).map(rect);
        } catch {
          return []; // not a valid CSS selector: hl reports "no element"
        }
    }
  };

  const add = (cls, css) => {
    const el = document.createElement('div');
    el.className = cls;
    el.dataset.wt = '';
    Object.assign(el.style, css);
    document.body.appendChild(el);
    return el;
  };

  window.__wt = {
    caption(html) {
      let cap = document.getElementById('__wt-cap');
      if (html == null) { cap?.remove(); return; }
      if (!cap) { cap = add('', {}); cap.id = '__wt-cap'; }
      cap.innerHTML = html;
    },
    card(title, paragraphs = []) {
      document.getElementById('__wt-card')?.remove();
      if (!title) return;
      const card = add('', {});
      card.id = '__wt-card';
      card.innerHTML = `<h1>${title}</h1>` + paragraphs.map((p) => `<p>${p}</p>`).join('');
    },
    clear() {
      document.querySelectorAll('.__wt-box, .__wt-badge').forEach((e) => e.remove());
    },
    hl(target, kind = 'info', label = '', place = 'above') {
      const rects = rectsFor(target).filter(sized);
      if (!rects.length) return `no element for ${target}`;
      const pad = 6;
      const left = Math.min(...rects.map((r) => r.left));
      const top = Math.min(...rects.map((r) => r.top));
      const right = Math.max(...rects.map((r) => r.right));
      const bottom = Math.max(...rects.map((r) => r.bottom));
      const x = left + scrollX - pad;
      const y = top + scrollY - pad;
      const w = right - left + pad * 2;
      const h = bottom - top + pad * 2;
      const color = COLORS[kind] ?? kind;
      add('__wt-box', { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`,
        borderColor: color, boxShadow: `0 0 0 4px color-mix(in srgb, ${color} 20%, transparent)` });
      if (label) {
        const b = add('__wt-badge', { background: color });
        b.textContent = label;
        const bw = b.offsetWidth;
        const bh = b.offsetHeight;
        const [bx, by] = {
          above: [x, y - bh - 6],
          below: [x, y + h + 6],
          right: [x + w + 8, y + h / 2 - bh / 2],
          left: [x - bw - 8, y + h / 2 - bh / 2],
        }[place];
        b.style.left = `${bx}px`;
        b.style.top = `${by}px`;
      }
      return 'ok';
    },
  };
})();
