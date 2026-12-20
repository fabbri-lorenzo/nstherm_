// Scripts shared by all pages of the NSTherm website.

// The chapters of the User Manual, in order: one page each. To add a chapter,
// make its page (copy one of the manual-*.html files) and add a line here; the
// side menu, the chapter cards of manual.html and the Previous/Next links follow.
var MANUAL_CHAPTERS = [
  { file: 'manual.html', title: 'Overview', blurb: '' },
  { file: 'manual-first-run.html', title: 'Your first cooling curve',
    blurb: 'Seven steps from an equation of state to a cooling curve, then superfluidity.' },
  { file: 'manual-inside.html', title: 'Inside NSTherm',
    blurb: 'Equation of state tables, the TOV structure and the finite-volume grid.' },
  { file: 'manual-physics.html', title: 'Physics modules',
    blurb: 'Five families of microphysics, modules chosen by type, and the physics bundle.' },
  { file: 'manual-solver.html', title: 'The solver',
    blurb: 'The heat equation on the grid, its Jacobian, the time integration and its checks.' },
  { file: 'manual-howto.html', title: 'Choosing the physics',
    blurb: 'Neutrino rates, superfluidity, envelopes, axions, heating and equations of state.' },
  { file: 'manual-output.html', title: 'Results and provenance',
    blurb: 'What a run returns, temperature profiles, and what every run records.' },
  { file: 'manual-new-module.html', title: 'Adding a physics module',
    blurb: 'A new process in one struct and one method.' },
  { file: 'manual-inference.html', title: 'Gradients, batches and fits',
    blurb: 'Derivatives of cooling curves, many runs, the reduced model and fits to data.' }
];

// Equations: \( ... \) in the text, \[ ... \] on their own line, drawn by KaTeX
// (assets/katex, loaded by the pages that have equations).
(function () {
  if (!window.renderMathInElement) return;
  var main = document.querySelector('main');
  if (!main) return;
  renderMathInElement(main, {
    delimiters: [{ left: '\\[', right: '\\]', display: true },
                 { left: '\\(', right: '\\)', display: false }],
    throwOnError: false
  });
})();

// Colours for Julia code (<code class="language-julia">)
(function () {
  var KW = /^(?:using|import|export|module|struct|mutable|abstract|type|primitive|end|function|macro|return|if|elseif|else|for|while|in|do|begin|let|const|local|global|try|catch|finally|break|continue|true|false|nothing|where)$/;
  var RE = /(#=[\s\S]*?=#|#.*)|("(?:\\.|[^"\\])*")|(@[A-Za-z_][\w.]*)|((?<![\w)\]}:']):[A-Za-z_]\w*!?)|(\b\d+(?:\.\d*)?(?:[eE][-+]?\d+)?\b)|([A-Za-z_][\w!]*)(?=\()|\b([A-Za-z_][\w!]*)\b/g;
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function kind(m) {
    var t = m[0];
    if (m[1]) return 'com';
    if (m[2]) return 'str';
    if (m[3]) return 'mac';
    if (m[4]) return 'sym';
    if (m[5]) return 'num';
    if (KW.test(t)) return 'kw';
    if (/^[A-Z]/.test(t)) return 'ty';
    return m[6] ? 'fn' : null;
  }
  document.querySelectorAll('code.language-julia').forEach(function (code) {
    var src = code.textContent, out = '', last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(src))) {
      var k = kind(m);
      if (k === 'ty' && src.charAt(m.index - 1) === '.') k = null;   // a field, e.g. res.L
      out += esc(src.slice(last, m.index)) +
             (k ? '<span class="tok-' + k + '">' + esc(m[0]) + '</span>' : esc(m[0]));
      last = RE.lastIndex;
    }
    code.innerHTML = out + esc(src.slice(last));
  });
})();

// "Copy" buttons on code blocks
(function () {
  var COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>';
  var DONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  document.querySelectorAll('.copy').forEach(function (btn) {
    btn.innerHTML = COPY;
    btn.setAttribute('aria-label', 'Copy the code');
    btn.title = 'Copy';
    btn.addEventListener('click', function () {
      var text = document.getElementById(btn.dataset.target).innerText;
      navigator.clipboard.writeText(text).then(function () {
        btn.innerHTML = DONE;
        btn.classList.add('copied');
        btn.title = 'Copied';
        setTimeout(function () {
          btn.innerHTML = COPY;
          btn.classList.remove('copied');
          btn.title = 'Copy';
        }, 1500);
      });
    });
  });
})();

// a link to a closed panel (e.g. #quickstart) opens it
function openTarget() {
  var el = location.hash && document.getElementById(location.hash.slice(1));
  if (el && el.tagName === 'DETAILS') el.open = true;
}
window.addEventListener('hashchange', openTarget);
openTarget();

// light / dark toggle; the choice is remembered in this browser
(function () {
  var root = document.documentElement;
  var btn = document.querySelector('.theme-toggle');
  function label() {
    var text = root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    btn.setAttribute('aria-label', text);
    btn.title = text;
  }
  label();
  btn.addEventListener('click', function () {
    var t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = t;
    try { localStorage.setItem('nstherm-theme', t); } catch (e) {}
    label();
  });
  // follow the system setting while the visitor has not chosen
  if (window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: dark)');
    var follow = function (e) {
      var saved;
      try { saved = localStorage.getItem('nstherm-theme'); } catch (_) {}
      if (!saved) { root.dataset.theme = e.matches ? 'dark' : 'light'; label(); }
    };
    if (mq.addEventListener) mq.addEventListener('change', follow);
  }
})();

// GitHub stars, forks and latest tag, from GitHub's public API.
// Kept for an hour in the browser (the API allows 60 requests per hour per visitor).
// If GitHub cannot be reached, the widget stays a plain link with the version above.
(function () {
  var REPO = 'fabbri-lorenzo/NSTherm', KEY = 'nstherm-repo', TTL = 3600 * 1000;
  function fmt(n) {
    return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n);
  }
  function show(d) {
    var v = document.querySelector('[data-repo="version"] .n');
    if (d.version) v.textContent = d.version;
    [['stars', d.stars], ['forks', d.forks]].forEach(function (x) {
      var el = document.querySelector('[data-repo="' + x[0] + '"]');
      if (typeof x[1] === 'number') { el.querySelector('.n').textContent = fmt(x[1]); el.hidden = false; }
    });
  }
  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (cached && Date.now() - cached.t < TTL) { show(cached); return; }
  if (!window.fetch) return;
  function get(path) {
    return fetch('https://api.github.com/repos/' + REPO + path).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  Promise.all([get(''), get('/tags?per_page=1').catch(function () { return []; })])
    .then(function (res) {
      var d = { t: Date.now(), stars: res[0].stargazers_count, forks: res[0].forks_count,
                version: res[1].length ? res[1][0].name : null };
      try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
      show(d);
    })
    .catch(function () { if (cached) show(cached); });
})();

// top bar: a shadow once the page has scrolled under it
(function () {
  var bar = document.querySelector('.topbar');
  if (!bar) return;
  function update() { bar.classList.toggle('scrolled', window.scrollY > 4); }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();

// User Manual: the chapter menu at the left (a drop-down menu on phones), the
// Previous/Next links at the bottom, and the chapter cards of manual.html,
// all made from MANUAL_CHAPTERS.
(function () {
  var nav = document.querySelector('.manual-nav');
  var pager = document.querySelector('.pager');
  var cards = document.querySelector('.chapter-cards');
  if (!nav && !pager && !cards) return;
  var here = document.body.dataset.page || location.pathname.split('/').pop() || 'manual.html';
  var k = -1;
  MANUAL_CHAPTERS.forEach(function (c, i) { if (c.file === here) k = i; });

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  // links to the sections of this page, shown under the current chapter
  // when the "On this page" column is hidden (narrower screens)
  function sectionLinks() {
    var ol = el('ol', 'mn-sections');
    document.querySelectorAll('main > section[id]').forEach(function (s) {
      var h = s.querySelector('h2');
      if (!h) return;
      var a = el('a', '', h.textContent.trim());
      a.href = '#' + s.id;
      ol.appendChild(el('li')).appendChild(a);
    });
    return ol;
  }
  function chapterList(withSections) {
    var ol = el('ol');
    MANUAL_CHAPTERS.forEach(function (c, i) {
      var li = el('li');
      var a = el('a');
      a.href = c.file;
      a.appendChild(el('span', 'num', i ? String(i) : ''));
      a.appendChild(el('span', 't', c.title));
      if (i === k) a.setAttribute('aria-current', 'page');
      li.appendChild(a);
      if (i === k && withSections) li.appendChild(sectionLinks());
      ol.appendChild(li);
    });
    return ol;
  }

  if (nav) {
    var title = el('p', 'mn-title');
    var home = el('a', '', 'User Manual');
    home.href = 'manual.html';
    title.appendChild(home);
    nav.appendChild(title);
    nav.appendChild(chapterList(true));

    var menu = el('details', 'chapter-menu');
    var sum = el('summary');
    sum.appendChild(el('span', 'cm-label', 'User Manual'));
    sum.appendChild(el('span', 'cm-current', k > 0 ? k + '. ' + MANUAL_CHAPTERS[k].title : 'Overview'));
    menu.appendChild(sum);
    menu.appendChild(chapterList(false));
    var main = document.querySelector('main');
    main.insertBefore(menu, main.firstChild);
  }

  if (pager && k >= 0) {
    var card = function (i, dir) {
      var c = MANUAL_CHAPTERS[i];
      var a = el('a', dir);
      a.href = c.file;
      a.appendChild(el('span', 'dir', dir === 'prev' ? '← Previous' : 'Next →'));
      a.appendChild(el('span', 't', (i ? i + '. ' : '') + c.title));
      return a;
    };
    if (k > 0) pager.appendChild(card(k - 1, 'prev'));
    if (k < MANUAL_CHAPTERS.length - 1) pager.appendChild(card(k + 1, 'next'));
  }

  if (cards) {
    MANUAL_CHAPTERS.forEach(function (c, i) {
      if (!i) return;
      var a = el('a');
      a.href = c.file;
      a.appendChild(el('span', 'num', 'Chapter ' + i));
      a.appendChild(el('span', 't', c.title));
      a.appendChild(el('span', 'b', c.blurb));
      cards.appendChild(a);
    });
  }
})();

// "On this page": one entry per section (its h2) and, below it, one entry per
// subsection heading (h3) or panel that has an id. The entries of the part
// being read are highlighted (also in the chapter menu of the manual).
(function () {
  var toc = document.querySelector('.toc');
  if (!toc) return;
  var sections = [].slice.call(document.querySelectorAll('main > section[id]'));
  if (sections.length < 2) return;

  function link(id, text) {
    var a = document.createElement('a');
    a.href = '#' + id;
    a.textContent = text;
    return a;
  }
  function subTitle(el) {
    if (el.tagName === 'DETAILS') return el.querySelector('summary').firstChild.textContent.trim();
    return el.textContent.trim();
  }
  var title = document.createElement('h2');
  title.textContent = 'On this page';
  var list = document.createElement('ol');
  var tops = [], subs = [];
  sections.forEach(function (sec) {
    var h = sec.querySelector('h2');
    if (!h) return;
    var li = document.createElement('li');
    var a = li.appendChild(link(sec.id, h.textContent.trim()));
    tops.push({ el: sec, a: a });
    var items = sec.querySelectorAll('h3[id], details.panel[id]');
    if (items.length) {
      var sub = document.createElement('ol');
      [].forEach.call(items, function (el) {
        var item = document.createElement('li');
        var a2 = item.appendChild(link(el.id, subTitle(el)));
        subs.push({ el: el, a: a2, sec: sec });
        sub.appendChild(item);
      });
      li.appendChild(sub);
    }
    list.appendChild(li);
  });
  toc.appendChild(title);
  toc.appendChild(list);
  var mnLinks = [].slice.call(document.querySelectorAll('.mn-sections a'));

  // a click on a panel's entry opens the panel, also when the address already ends with it
  toc.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    var el = a && document.getElementById(a.hash.slice(1));
    if (el && el.tagName === 'DETAILS') el.open = true;
  });

  var ticking = false;
  function spy() {
    ticking = false;
    var bar = document.querySelector('.topbar');
    var line = (bar && getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0) + 80;
    var cur = tops[0], curSub = null;
    tops.forEach(function (t) { if (t.el.getBoundingClientRect().top <= line) cur = t; });
    // at the very bottom, the last section is the one being read
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      cur = tops[tops.length - 1];
    }
    subs.forEach(function (s) {
      if (s.sec === cur.el && s.el.getBoundingClientRect().top <= line) curSub = s;
    });
    tops.forEach(function (t) { t.a.classList.toggle('active', t === cur); });
    subs.forEach(function (s) { s.a.classList.toggle('active', s === curSub); });
    mnLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + cur.el.id); });
    // a long list scrolls by itself: keep the highlighted entry in view
    if (toc.scrollHeight > toc.clientHeight + 1) {
      var act = (curSub || cur).a;
      if (act.offsetTop < toc.scrollTop + 40 || act.offsetTop > toc.scrollTop + toc.clientHeight - 40) {
        toc.scrollTop = act.offsetTop - toc.clientHeight / 2;
      }
    }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(spy); }
  }, { passive: true });
  window.addEventListener('resize', spy);
  spy();
})();

// a "#" link after each section and subsection heading, to copy a link to it
// (added last, so that the lists above take the headings' text without it)
document.querySelectorAll('main section[id] > h2, main h3[id]').forEach(function (h) {
  var a = document.createElement('a');
  a.className = 'anchor';
  a.href = '#' + (h.id || h.parentElement.id);
  a.setAttribute('aria-label', 'Link to this section');
  a.textContent = '#';
  h.appendChild(a);
});
