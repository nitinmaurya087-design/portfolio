(function () {
  'use strict';

  var mount = document.getElementById('su-mount');
  if (!mount) return;

  var ICONS = {
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    html5: '<svg viewBox="0 0 24 24"><path fill="#E34F26" d="M3 2l1.6 18.1L12 22l7.4-1.9L21 2H3zm14.2 5.9H8.8l.2 2.3h8l-.6 6.8L12 18.2l-4.4-1.2-.3-3.4h2.2l.2 1.7 2.3.6 2.3-.6.3-2.9H7.1L6.5 5.7h11l-.3 2.2z"/></svg>',
    css3: '<svg viewBox="0 0 24 24"><path fill="#1572B6" d="M3 2l1.6 18.1L12 22l7.4-1.9L21 2H3zm13.9 5.9l-.3 3.4h-7l.2 2.2h6.6l-.4 4.1L12 18.7l-4-.9-.3-2.9h2.2l.2 1.4 1.9.5 1.9-.5.2-2.2H7.6l-.5-6.2h9.8z"/></svg>',
    js: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="3" fill="#F7DF1E"/><path fill="#111" d="M10.8 16.6c0 1.4-.8 2.1-2.1 2.1-.9 0-1.6-.4-2-1.1l1.2-.7c.2.4.5.6.8.6.4 0 .6-.2.6-.9v-4.8h1.5v4.8zm6.4.4c0 1.2-.9 1.8-2.3 1.8-1.2 0-2-.5-2.5-1.3l1.2-.7c.3.5.7.8 1.3.8.6 0 .9-.2.9-.6 0-.4-.3-.6-1-.9l-.4-.2c-1-.4-1.7-1-1.7-2.1 0-1.1.8-1.9 2.1-1.9 1 0 1.7.3 2.2 1.1l-1.1.7c-.2-.4-.5-.6-1-.6-.4 0-.7.2-.7.6 0 .4.3.6.9.9l.4.2c1.2.5 1.7 1.1 1.7 2.2z"/></svg>',
    react: '<svg viewBox="0 0 24 24" fill="none" stroke="#61DAFB" stroke-width="1.5"><circle cx="12" cy="12" r="2.1" fill="#61DAFB"/><ellipse cx="12" cy="12" rx="9" ry="3.8"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)"/></svg>',
    java: '<svg viewBox="0 0 24 24" fill="none" stroke="#F89820" stroke-width="1.8" stroke-linecap="round"><path d="M8 14c0 2 8 2 8 0"/><path d="M7 17c2 1.5 8 1.5 10 0"/><path d="M12 4c1 2-1.5 3 0 5"/><path d="M15 5c.8 1.5-1 2.5 0 4"/><path d="M6 11h10v3a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4v-3z"/><path d="M16 11h1.5a1.5 1.5 0 0 1 0 3H16"/></svg>',
    c: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#283593"/><path fill="#fff" d="M15.4 14.3a4.3 4.3 0 1 1 0-4.6l-1.6 1a2.4 2.4 0 1 0 0 2.6l1.6 1z"/></svg>',
    cpp: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#00599C"/><text x="12" y="15" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="800" font-size="7.5">C++</text></svg>',
    node: '<svg viewBox="0 0 24 24"><path fill="#5FA04E" d="M12 2l8.5 4.9v10.2L12 22l-8.5-4.9V6.9L12 2z"/><text x="12" y="15" text-anchor="middle" fill="#0b0f0a" font-family="Arial,sans-serif" font-weight="800" font-size="7">JS</text></svg>',
    express: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="4" fill="#1e293b" stroke="#94a3b8" stroke-width="1.2"/><text x="12" y="14.5" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-weight="700" font-size="7.5">EX</text></svg>',
    api: '<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"><path d="M4 12h4l2-4 4 8 2-4h4"/></svg>',
    mongo: '<svg viewBox="0 0 24 24"><path fill="#47A248" d="M12 2c2.8 3.6 4.5 6.8 4.5 10.2 0 3.7-2 6.4-4.5 8.8-2.5-2.4-4.5-5.1-4.5-8.8C7.5 8.8 9.2 5.6 12 2z"/><path stroke="#A7F3D0" stroke-width="1.2" d="M12 6v15"/></svg>',
    mysql: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="4" fill="#00758F"/><text x="12" y="14.5" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="800" font-size="7">SQL</text></svg>',
    pg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#336791"/><text x="12" y="15" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="800" font-size="8">PG</text></svg>',
    spring: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#6DB33F"/><path fill="#fff" d="M16.5 7.5c-4 .4-7.5 3.1-8.5 6.8-.4 1.3.4 2.4 1.7 2.2 3.8-.6 6.8-3.8 6.8-9z"/></svg>',
    figma: '<svg viewBox="0 0 24 24"><circle cx="14.5" cy="12" r="2.5" fill="#1ABCFE"/><path fill="#0ACF83" d="M7 17a2.5 2.5 0 0 0 2.5 2.5A2.5 2.5 0 0 0 12 17v-2.5H9.5A2.5 2.5 0 0 0 7 17z"/><path fill="#A259FF" d="M7 12a2.5 2.5 0 0 0 2.5 2.5H12v-5H9.5A2.5 2.5 0 0 0 7 12z"/><path fill="#F24E1E" d="M7 7a2.5 2.5 0 0 0 2.5 2.5H12v-5H9.5A2.5 2.5 0 0 0 7 7z"/><path fill="#FF7262" d="M12 4.5v5h2.5a2.5 2.5 0 0 0 0-5H12z"/></svg>',
    tailwind: '<svg viewBox="0 0 24 24"><path fill="#38BDF8" d="M12 6c-2.7 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.8.2 1.3.8 1.9 1.4 1 1 2.1 2.1 4.6 2.1 2.7 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.8-.2-1.3-.8-1.9-1.4C15.6 7.1 14.5 6 12 6zm-5 6c-2.7 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.8.2 1.3.8 1.9 1.4 1 1 2.1 2.1 4.6 2.1 2.7 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.8-.2-1.3-.8-1.9-1.4-1-1-2.1-2.1-4.6-2.1z"/></svg>',
    gsap: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#88CE02"/><text x="12" y="14.5" text-anchor="middle" fill="#0b1302" font-family="Arial,sans-serif" font-weight="800" font-size="6.2">GSAP</text></svg>',
    canva: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#00C4CC"/><text x="12" y="15" text-anchor="middle" fill="#fff" font-family="Georgia,serif" font-weight="700" font-size="10">C</text></svg>',
    capcut: '<svg viewBox="0 0 24 24" fill="none" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round"><path d="M5 7l14 10M19 7L5 17"/><rect x="3" y="5" width="18" height="14" rx="3" stroke="#94a3b8"/></svg>',
    davinci: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="3" fill="#EF4444"/><circle cx="7.5" cy="15.5" r="3" fill="#22C55E"/><circle cx="16.5" cy="15.5" r="3" fill="#3B82F6"/></svg>',
    chatgpt: '<svg viewBox="0 0 24 24" fill="none" stroke="#10A37F" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><path d="M12 4v8l6 3.5M12 12l-6 3.5"/></svg>',
    claude: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#D97757"/><path stroke="#fff" stroke-width="1.8" stroke-linecap="round" d="M12 6v12M6 12h12M7.8 7.8l8.4 8.4M16.2 7.8l-8.4 8.4"/></svg>',
    gemini: '<svg viewBox="0 0 24 24"><path fill="#60A5FA" d="M12 2c1.4 5.2 4.8 8.6 10 10-5.2 1.4-8.6 4.8-10 10-1.4-5.2-4.8-8.6-10-10 5.2-1.4 8.6-4.8 10-10z"/></svg>',
    n8n: '<svg viewBox="0 0 24 24" fill="none" stroke="#EA4B71" stroke-width="1.8"><circle cx="6" cy="12" r="2.2"/><circle cx="18" cy="7" r="2.2"/><circle cx="18" cy="17" r="2.2"/><path d="M8.2 12h3.3l4.3-4.2M11.5 12l4.3 4.2"/></svg>'
  };

  var ORBITS = [
    {
      cls: 'su-ring--r1',
      dir: 'cw',
      dur: '15s',
      items: [
        { name: 'HTML5', cat: 'Programming & Development', icon: 'html5' },
        { name: 'CSS3', cat: 'Programming & Development', icon: 'css3' },
        { name: 'JavaScript', cat: 'Programming & Development', icon: 'js' },
        { name: 'React.js', cat: 'Programming & Development', icon: 'react' },
        { name: 'Figma', cat: 'Frontend & Creative Tools', icon: 'figma' },
        { name: 'Tailwind CSS', cat: 'Frontend & Creative Tools', icon: 'tailwind' }
      ]
    },
    {
      cls: 'su-ring--r2',
      dir: 'ccw',
      dur: '23s',
      items: [
        { name: 'Node.js', cat: 'Programming & Development', icon: 'node' },
        { name: 'Express.js', cat: 'Database', icon: 'express' },
        { name: 'MongoDB', cat: 'Database', icon: 'mongo' },
        { name: 'MySQL', cat: 'Database', icon: 'mysql' },
        { name: 'PostgreSQL', cat: 'Database', icon: 'pg' },
        { name: 'Java', cat: 'Programming & Development', icon: 'java' },
        { name: 'C', cat: 'Programming & Development', icon: 'c' },
        { name: 'C++', cat: 'Programming & Development', icon: 'cpp' }
      ]
    },
    {
      cls: 'su-ring--r3',
      dir: 'cw',
      dur: '32s',
      items: [
        { name: 'Spring Boot', cat: 'Database', icon: 'spring' },
        { name: 'REST APIs', cat: 'Programming & Development', icon: 'api' },
        { name: 'GSAP', cat: 'Frontend & Creative Tools', icon: 'gsap' },
        { name: 'Canva', cat: 'Frontend & Creative Tools', icon: 'canva' },
        { name: 'CapCut', cat: 'Frontend & Creative Tools', icon: 'capcut' },
        { name: 'DaVinci Resolve', cat: 'Frontend & Creative Tools', icon: 'davinci' },
        { name: 'ChatGPT', cat: 'AI & Productivity', icon: 'chatgpt' },
        { name: 'Claude', cat: 'AI & Productivity', icon: 'claude' },
        { name: 'Gemini', cat: 'AI & Productivity', icon: 'gemini' },
        { name: 'n8n', cat: 'AI & Productivity', icon: 'n8n' }
      ]
    }
  ];

  var CATEGORIES = [
    {
      title: 'Programming & Development',
      skills: ['HTML5', 'CSS3', 'JavaScript', 'React.js', 'Node.js', 'Express.js', 'Java', 'C', 'C++', 'REST APIs']
    },
    {
      title: 'Database',
      skills: ['MongoDB', 'MySQL', 'PostgreSQL', 'Express.js', 'Spring Boot']
    },
    {
      title: 'Frontend & Creative Tools',
      skills: ['Figma', 'Tailwind CSS', 'GSAP', 'Canva', 'CapCut', 'DaVinci Resolve']
    },
    {
      title: 'AI & Productivity',
      skills: ['ChatGPT', 'Claude', 'Gemini', 'n8n']
    }
  ];

  var universe = document.createElement('div');
  universe.className = 'su-universe';

  var topbar = document.createElement('div');
  topbar.className = 'su-topbar';
  topbar.innerHTML =
    '<span class="su-kicker">Unified 3D Skills Universe · 24 Technologies</span>' +
    '<span class="su-active-pill" id="su-pill" aria-live="polite">Hover or tap any orbiting skill</span>';
  var pill = topbar.querySelector('#su-pill');

  var stage = document.createElement('div');
  stage.className = 'su-stage';

  var dust = document.createElement('div');
  dust.className = 'su-dust';
  dust.setAttribute('aria-hidden', 'true');
  dust.innerHTML = '<span></span><span></span><span></span><span></span><span></span><span></span>';
  stage.appendChild(dust);

  var core = document.createElement('div');
  core.className = 'su-core';
  core.setAttribute('aria-hidden', 'true');
  core.innerHTML = ICONS.code;
  stage.appendChild(core);

  var nodeMap = {};
  var legMap = {};

  function selectSkill(name, cat) {
    Object.keys(nodeMap).forEach(function (k) {
      nodeMap[k].classList.toggle('is-active', k === name);
    });
    Object.keys(legMap).forEach(function (k) {
      legMap[k].forEach(function (b) { b.classList.toggle('is-active', k === name); });
    });
    pill.textContent = name ? (cat ? name + ' · ' + cat : name) : 'Hover or tap any orbiting skill';
  }

  ORBITS.forEach(function (orb) {
    var ring = document.createElement('div');
    ring.className = 'su-ring ' + orb.cls + ' su-ring--' + orb.dir;
    ring.style.setProperty('--su-dur', orb.dur);

    var total = orb.items.length;
    orb.items.forEach(function (item, idx) {
      var angle = Math.round((360 / total) * idx) + 'deg';
      var node = document.createElement('div');
      node.className = 'su-node';
      node.style.setProperty('--su-ang', angle);

      var inner = document.createElement('div');
      inner.className = 'su-node-inner';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'su-btn';
      btn.setAttribute('aria-label', item.name + ' (' + item.cat + ')');
      btn.innerHTML = (ICONS[item.icon] || '') + '<span class="su-tip" aria-hidden="true">' + item.name + '</span>';

      nodeMap[item.name] = btn;

      btn.addEventListener('pointerenter', function () {
        pill.textContent = item.name + ' · ' + item.cat;
      });
      btn.addEventListener('click', function () {
        var wasActive = btn.classList.contains('is-active');
        if (wasActive) {
          universe.classList.remove('su-paused');
          selectSkill('', '');
        } else {
          universe.classList.add('su-paused');
          selectSkill(item.name, item.cat);
        }
      });

      inner.appendChild(btn);
      node.appendChild(inner);
      ring.appendChild(node);
    });

    stage.appendChild(ring);
  });

  var catsEl = document.createElement('div');
  catsEl.className = 'su-cats';
  CATEGORIES.forEach(function (cat) {
    var box = document.createElement('div');
    box.className = 'su-cat-box';
    var h = document.createElement('h3');
    h.textContent = cat.title;
    var ul = document.createElement('ul');
    ul.className = 'su-legend';

    cat.skills.forEach(function (sk) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'su-leg-btn';
      b.textContent = sk;
      if (!legMap[sk]) legMap[sk] = [];
      legMap[sk].push(b);

      b.addEventListener('click', function () {
        var wasActive = b.classList.contains('is-active');
        if (wasActive) {
          universe.classList.remove('su-paused');
          selectSkill('', '');
        } else {
          universe.classList.add('su-paused');
          selectSkill(sk, cat.title);
        }
      });

      li.appendChild(b);
      ul.appendChild(li);
    });

    box.appendChild(h);
    box.appendChild(ul);
    catsEl.appendChild(box);
  });

  universe.appendChild(topbar);
  universe.appendChild(stage);
  universe.appendChild(catsEl);

  mount.innerHTML = '';
  mount.appendChild(universe);
})();
