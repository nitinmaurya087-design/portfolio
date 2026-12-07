(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  /* 1. 3D Interactive Experience Deck */
  var expMount = document.getElementById('ex3-mount');
  if (expMount) {
    var EXPERIENCES = [
      {
        num: '01',
        role: 'Data Analyst Intern',
        org: 'Bluestock Fintech',
        meta: 'Remote · Part-time · Dates editable',
        points: [
          'Exposure to data analysis workflows in a fintech environment.',
          'Worked with structured data-related tasks and developed analytical thinking and problem-solving skills.',
          'Collaborated with team members in a remote working environment.'
        ]
      },
      {
        num: '02',
        role: 'Content & Social Media Lead',
        org: 'PW IOI Robotics Club',
        meta: 'Student Leadership',
        points: [
          'Lead content and social media activities to support the club’s digital presence.',
          'Manage content planning and publishing, creating posters, videos, announcements, and promotional creatives.',
          'Support technical event and robotics project communication in collaboration with robotics team members.'
        ]
      },
      {
        num: '03',
        role: 'Web Developer & Digital Support',
        org: 'Property Squar',
        meta: 'Web & Digital',
        points: [
          'Maintain and update website content, improve website structure and page layouts, and support responsive experiences.',
          'Create digital creatives, support social media content, and assist with Meta/Facebook advertising activities.'
        ]
      },
      {
        num: '04',
        role: 'Event Coordinator',
        org: 'RIFT Hackathon 2026',
        meta: 'Hackathon Coordination',
        points: [
          'Supported event communication, student participation coordination, and event-related operations.'
        ]
      },
      {
        num: '05',
        role: 'Project Workshop Contributor',
        org: 'APHILION',
        meta: 'Research Concept Communication',
        points: [
          'Contributed to communicating a proposed high-altitude balloon-based atmospheric microplastic sampling project concept.',
          'Explained the proposed workflow and research approach while supporting project demonstrations and workshop communication.'
        ]
      }
    ];

    var activeIdx = 0;
    var N = EXPERIENCES.length;

    var railsHtml = EXPERIENCES.map(function (e, i) {
      return '<button type="button" class="ex3-rail' + (i === 0 ? ' is-active' : '') + '" data-ex-idx="' + i + '">' +
        '<span class="ex3-num">' + e.num + '</span>' +
        '<span><span class="ex3-rail-title">' + e.role + '</span><span class="ex3-rail-org">' + e.org + '</span></span>' +
        '<span class="ex3-rail-arr" aria-hidden="true">→</span></button>';
    }).join('');

    var cardsHtml = EXPERIENCES.map(function (e, i) {
      var pos = i < 3 ? String(i) : 'hide';
      var pts = e.points.map(function (p) { return '<li>' + p + '</li>'; }).join('');
      return '<article class="ex3-card" data-pos="' + pos + '" data-card-idx="' + i + '">' +
        '<div class="ex3-card-top"><span class="ex3-badge">' + e.meta + '</span><span class="ex3-index">' + e.num + ' / 0' + N + '</span></div>' +
        '<div><h3>' + e.role + '</h3><p class="ex3-card-org">' + e.org + '</p></div>' +
        '<ul>' + pts + '</ul>' +
        '</article>';
    }).join('');

    expMount.innerHTML =
      '<div class="ex3-layout">' +
      '  <div class="ex3-rails" role="tablist" aria-label="Experience milestones">' + railsHtml + '</div>' +
      '  <div class="ex3-stage-wrap">' +
      '    <div class="ex3-stage" id="ex3-stage">' + cardsHtml + '</div>' +
      '    <div class="ex3-controls">' +
      '      <div class="ex3-nav-btns">' +
      '        <button type="button" class="ex3-btn" id="ex3-prev" aria-label="Previous experience">← Prev</button>' +
      '        <button type="button" class="ex3-btn" id="ex3-next" aria-label="Next experience">Next →</button>' +
      '      </div>' +
      '      <span class="ex3-hint">Interactive 3D Deck · Move cursor or select</span>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var rails = [].slice.call(expMount.querySelectorAll('.ex3-rail'));
    var cards = [].slice.call(expMount.querySelectorAll('.ex3-card'));
    var stage = document.getElementById('ex3-stage');

    function setExperience(next) {
      activeIdx = ((next % N) + N) % N;
      rails.forEach(function (r, i) {
        r.classList.toggle('is-active', i === activeIdx);
      });
      cards.forEach(function (c, i) {
        var offset = ((i - activeIdx) + N) % N;
        c.setAttribute('data-pos', offset < 3 ? String(offset) : 'hide');
        if (offset !== 0) {
          c.style.removeProperty('--rx');
          c.style.removeProperty('--ry');
        }
      });
    }

    rails.forEach(function (r, i) {
      r.addEventListener('click', function () { setExperience(i); });
    });
    document.getElementById('ex3-prev').addEventListener('click', function () { setExperience(activeIdx - 1); });
    document.getElementById('ex3-next').addEventListener('click', function () { setExperience(activeIdx + 1); });

    if (finePointer && !reduce && stage) {
      stage.addEventListener('pointermove', function (e) {
        var activeCard = cards[activeIdx];
        if (!activeCard) return;
        var rect = stage.getBoundingClientRect();
        var x = (e.clientX - rect.left) / Math.max(1, rect.width);
        var y = (e.clientY - rect.top) / Math.max(1, rect.height);
        var rx = ((0.5 - y) * 9).toFixed(2) + 'deg';
        var ry = ((x - 0.5) * 11).toFixed(2) + 'deg';
        activeCard.style.setProperty('--rx', rx);
        activeCard.style.setProperty('--ry', ry);
        activeCard.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        activeCard.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      stage.addEventListener('pointerleave', function () {
        var activeCard = cards[activeIdx];
        if (!activeCard) return;
        activeCard.style.setProperty('--rx', '0deg');
        activeCard.style.setProperty('--ry', '0deg');
      });
    }
  }

  /* 2. 3D Achievements & Certifications Deck (matching Experience 3D Deck) */
  var achMount = document.getElementById('ach3-mount');
  if (achMount) {
    var ACH_ICONS = {
      trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
      cert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
      code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
    };

    var ACHIEVEMENTS = [
      { num: '01', badge: 'Leadership', icon: 'trophy', title: 'Team Leader — Smart India Hackathon (SIH)', org: 'National Hackathon', desc: 'Led team ideation, architecture planning, and prototype presentation for Smart India Hackathon.' },
      { num: '02', badge: 'Coordination', icon: 'trophy', title: 'Event Coordinator — RIFT Hackathon 2026', org: 'RIFT Hackathon', desc: 'Coordinated event communication, participant onboarding, and on-ground hackathon operations.' },
      { num: '03', badge: 'Winner', icon: 'trophy', title: 'Winner — Inter-College Football Tournament', org: 'PW Institute of Innovation', desc: 'Won the inter-college football championship representing PW Institute of Innovation.' },
      { num: '04', badge: 'Certification', icon: 'cert', title: 'IBM SkillsBuild — Learn Programming with JavaScript', org: 'IBM SkillsBuild', desc: 'Completed structured JavaScript programming fundamentals and problem-solving coursework.' },
      { num: '05', badge: 'Martial Arts', icon: 'cert', title: 'Yellow Belt — Bino Ryu Karate International', org: 'Bino Ryu Karate International', desc: 'Earned Yellow Belt certification in Bino Ryu Karate International.' },
      { num: '06', badge: 'Participant', icon: 'code', title: 'CodeRush 2.0', org: 'Competitive Programming', desc: 'Participated in timed algorithmic problem-solving rounds at CodeRush 2.0.' },
      { num: '07', badge: 'Participant', icon: 'code', title: 'Innovex Storm Hackathon', org: 'SRM Institute of Science & Technology', desc: 'Built and pitched a rapid prototype at SRM Institute of Science & Technology.' },
      { num: '08', badge: 'Participant', icon: 'code', title: 'ML Spark Machine Learning Challenge', org: 'University of Hyderabad', desc: 'Participated in the ML Spark challenge hosted by University of Hyderabad.' },
      { num: '09', badge: 'Participant', icon: 'code', title: 'Guess It Mate Competition', org: 'Delhi Technological University', desc: 'Competed in the analytical and problem-solving event at Delhi Technological University.' },
      { num: '10', badge: 'Participant', icon: 'code', title: 'Flagship Case Competition', org: 'Hindu College Business Summit 2026', desc: 'Presented structured business case analysis at Hindu College Business Summit 2026.' },
      { num: '11', badge: 'Participation', icon: 'cert', title: 'Commercio Artikel Article Writing Competition', org: 'Trade Winds 2026', desc: 'Contributed an article entry to Commercio Artikel at Trade Winds 2026.' }
    ];

    var achIdx = 0;
    var AN = ACHIEVEMENTS.length;

    var achRailsHtml = ACHIEVEMENTS.map(function (a, i) {
      return '<button type="button" class="ex3-rail' + (i === 0 ? ' is-active' : '') + '" data-ach-idx="' + i + '">' +
        '<span class="ex3-num">' + a.num + '</span>' +
        '<span><span class="ex3-rail-title">' + a.title + '</span><span class="ex3-rail-org">' + a.org + ' · ' + a.badge + '</span></span>' +
        '<span class="ex3-rail-arr" aria-hidden="true">→</span></button>';
    }).join('');

    var achCardsHtml = ACHIEVEMENTS.map(function (a, i) {
      var pos = i < 3 ? String(i) : 'hide';
      return '<article class="ex3-card" data-pos="' + pos + '" data-ach-card="' + i + '">' +
        '<div class="ex3-card-top"><span class="ex3-badge">' + a.badge + '</span><span class="ex3-index">' + a.num + ' / ' + AN + '</span></div>' +
        '<div class="ach3-card-icon" aria-hidden="true">' + (ACH_ICONS[a.icon] || '') + '</div>' +
        '<div><h3>' + a.title + '</h3><p class="ex3-card-org">' + a.org + '</p></div>' +
        '<p style="margin:0;color:#d4d7df;font-size:15px;line-height:1.6;transform:translateZ(18px)">' + a.desc + '</p>' +
        '</article>';
    }).join('');

    achMount.innerHTML =
      '<div class="ex3-layout">' +
      '  <div class="ex3-rails ach3-rails" role="tablist" aria-label="Achievements and certifications">' + achRailsHtml + '</div>' +
      '  <div class="ex3-stage-wrap">' +
      '    <div class="ex3-stage" id="ach3-stage">' + achCardsHtml + '</div>' +
      '    <div class="ex3-controls">' +
      '      <div class="ex3-nav-btns">' +
      '        <button type="button" class="ex3-btn" id="ach3-prev" aria-label="Previous achievement">← Prev</button>' +
      '        <button type="button" class="ex3-btn" id="ach3-next" aria-label="Next achievement">Next →</button>' +
      '      </div>' +
      '      <span class="ex3-hint">Interactive 3D Deck · Move cursor or select</span>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var achRails = [].slice.call(achMount.querySelectorAll('.ex3-rail'));
    var achCards = [].slice.call(achMount.querySelectorAll('.ex3-card'));
    var achStage = document.getElementById('ach3-stage');

    function setAchievement(next) {
      achIdx = ((next % AN) + AN) % AN;
      achRails.forEach(function (r, i) {
        r.classList.toggle('is-active', i === achIdx);
      });
      achCards.forEach(function (c, i) {
        var offset = ((i - achIdx) + AN) % AN;
        c.setAttribute('data-pos', offset < 3 ? String(offset) : 'hide');
        if (offset !== 0) {
          c.style.removeProperty('--rx');
          c.style.removeProperty('--ry');
        }
      });
    }

    achRails.forEach(function (r, i) {
      r.addEventListener('click', function () {
        setAchievement(i);
      });
    });
    document.getElementById('ach3-prev').addEventListener('click', function () { setAchievement(achIdx - 1); });
    document.getElementById('ach3-next').addEventListener('click', function () { setAchievement(achIdx + 1); });

    if (finePointer && !reduce && achStage) {
      achStage.addEventListener('pointermove', function (e) {
        var activeCard = achCards[achIdx];
        if (!activeCard) return;
        var rect = achStage.getBoundingClientRect();
        var x = (e.clientX - rect.left) / Math.max(1, rect.width);
        var y = (e.clientY - rect.top) / Math.max(1, rect.height);
        activeCard.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg');
        activeCard.style.setProperty('--ry', ((x - 0.5) * 11).toFixed(2) + 'deg');
        activeCard.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        activeCard.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      achStage.addEventListener('pointerleave', function () {
        var activeCard = achCards[achIdx];
        if (!activeCard) return;
        activeCard.style.setProperty('--rx', '0deg');
        activeCard.style.setProperty('--ry', '0deg');
      });
    }
  }
})();
