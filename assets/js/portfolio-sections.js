(function () {
  'use strict';

  /* Client Reviews — Editorial Testimonial Slider (Illustrative Sample Reviews) */
  var CLIENT_REVIEWS = [
    {
      name: 'Kabir Anand',
      affiliation: 'Website Design & Development · Illustrative Demo',
      quote: 'The site structure was thoughtfully planned from wireframe to launch. Every section feels intentional, and visitors can navigate key offerings without friction.',
      photo: 'assets/reviews/review-1.jpg',
      thumb: 'assets/reviews/review-1.jpg'
    },
    {
      name: 'Rhea Malhotra',
      affiliation: 'Frontend UI & Responsive Design · Illustrative Demo',
      quote: 'Layouts adapted cleanly across desktop and mobile viewports. Typography, spacing, and interactive states stayed consistent even on smaller screens.',
      photo: 'assets/reviews/review-2.jpg',
      thumb: 'assets/reviews/review-2.jpg'
    },
    {
      name: 'Neeraj Verma',
      affiliation: 'Creative Design & Visual Quality · Illustrative Demo',
      quote: 'The dark editorial aesthetic and subtle motion gave the project a distinct personality without overwhelming the content or slowing down the page.',
      photo: 'assets/reviews/review-3.jpg',
      thumb: 'assets/reviews/review-3.jpg'
    },
    {
      name: 'Ananya Deshmukh',
      affiliation: 'Website Performance & UX · Illustrative Demo',
      quote: 'Pages load quickly and form interactions feel immediate. Validation and feedback states are clear, making the overall user flow effortless.',
      photo: 'assets/reviews/review-4.jpg',
      thumb: 'assets/reviews/review-4.jpg'
    },
    {
      name: 'Siddharth Patel',
      affiliation: 'Automation & Technical Implementation · Illustrative Demo',
      quote: 'The backend APIs and automated workflow integration were cleanly structured. Enquiries are stored reliably and notifications fit right into the process.',
      photo: 'assets/reviews/review-5.jpg',
      thumb: 'assets/reviews/review-5.jpg'
    },
    {
      name: 'Meera Kulkarni',
      affiliation: 'Collaboration & Communication · Illustrative Demo',
      quote: 'Clear updates at every milestone and quick iteration on feedback. Technical decisions were explained plainly, keeping the whole build on track.',
      photo: 'assets/reviews/review-6.jpg',
      thumb: 'assets/reviews/review-6.jpg'
    }
  ];

  var rvMount = document.getElementById('rv2-mount');
  if (!rvMount) return;

  if (!CLIENT_REVIEWS.length) {
    rvMount.innerHTML =
      '<div class="rv2-empty" role="status">' +
      '  <h3>Client stories coming soon.</h3>' +
      '  <p>Verified client testimonials and authorized photographs will appear here once published.</p>' +
      '</div>';
    return;
  }

  var idx = 0;
  var total = CLIENT_REVIEWS.length;
  var paused = false;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  rvMount.innerHTML =
    '<div class="rv2-slider" id="rv2-slider" tabindex="0" aria-roledescription="carousel" aria-label="Sample Client Reviews">' +
    '  <div class="rv2-left">' +
    '    <div class="rv2-page-row"><span class="rv2-count" id="rv2-count">01 / ' + String(total).padStart(2, '0') + '</span><span class="rv2-vlabel">REVIEWS</span></div>' +
    '    <div class="rv2-thumbs" id="rv2-thumbs" role="tablist" aria-label="Choose a sample review"></div>' +
    '  </div>' +
    '  <div class="rv2-center"><div class="rv2-img-inner" id="rv2-img-wrap"><img id="rv2-img" alt=""></div></div>' +
    '  <div class="rv2-right">' +
    '    <div class="rv2-text-inner" id="rv2-text-wrap">' +
    '      <span class="rv2-demo-pill">Sample Review · Illustrative Demo</span>' +
    '      <p class="rv2-affil" id="rv2-affil"></p>' +
    '      <h3 class="rv2-name" id="rv2-name"></h3>' +
    '      <blockquote class="rv2-quote" id="rv2-quote"></blockquote>' +
    '    </div>' +
    '    <div class="rv2-progress" aria-hidden="true"><div class="rv2-progress-fill" id="rv2-progress"></div></div>' +
    '    <div class="rv2-nav">' +
    '      <button type="button" class="rv2-btn" id="rv2-prev" aria-label="Previous review">←</button>' +
    '      <button type="button" class="rv2-btn rv2-btn--next" id="rv2-next" aria-label="Next review">→</button>' +
    '    </div>' +
    '  </div>' +
    '</div>';

  var sliderEl = document.getElementById('rv2-slider');
  var thumbsEl = document.getElementById('rv2-thumbs');
  var imgWrap = document.getElementById('rv2-img-wrap');
  var textWrap = document.getElementById('rv2-text-wrap');
  var imgEl = document.getElementById('rv2-img');
  var affilEl = document.getElementById('rv2-affil');
  var nameEl = document.getElementById('rv2-name');
  var quoteEl = document.getElementById('rv2-quote');
  var countEl = document.getElementById('rv2-count');
  var progEl = document.getElementById('rv2-progress');

  var thumbBtns = CLIENT_REVIEWS.map(function (item, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rv2-thumb';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    b.setAttribute('aria-label', 'View sample review from ' + item.name);
    var im = document.createElement('img');
    im.src = item.thumb || item.photo;
    im.alt = item.name;
    im.loading = 'lazy';
    b.appendChild(im);
    b.addEventListener('click', function () {
      paused = true;
      go(i);
    });
    thumbsEl.appendChild(b);
    return b;
  });

  function applySlide(r) {
    imgEl.src = r.photo;
    imgEl.alt = r.name + ' — ' + r.affiliation;
    affilEl.textContent = r.affiliation;
    nameEl.textContent = r.name;
    quoteEl.textContent = '“' + r.quote + '”';
    countEl.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
    if (progEl) {
      progEl.style.width = (((idx + 1) / total) * 100).toFixed(2) + '%';
    }
  }

  function render(animate) {
    var r = CLIENT_REVIEWS[idx];
    if (animate && !reduce) {
      imgWrap.classList.add('anim');
      textWrap.classList.add('anim');
      setTimeout(function () {
        applySlide(r);
        imgWrap.classList.remove('anim');
        textWrap.classList.remove('anim');
      }, 150);
    } else {
      applySlide(r);
    }
    thumbBtns.forEach(function (b, i) {
      b.setAttribute('aria-selected', i === idx ? 'true' : 'false');
    });
  }

  function go(nextIdx) {
    idx = ((nextIdx % total) + total) % total;
    render(true);
  }

  document.getElementById('rv2-prev').addEventListener('click', function () {
    paused = true;
    go(idx - 1);
  });
  document.getElementById('rv2-next').addEventListener('click', function () {
    paused = true;
    go(idx + 1);
  });

  sliderEl.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      paused = true;
      go(idx - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      paused = true;
      go(idx + 1);
    }
  });

  var touchStartX = 0;
  sliderEl.addEventListener('pointerdown', function (e) {
    touchStartX = e.clientX;
  });
  sliderEl.addEventListener('pointerup', function (e) {
    var dx = e.clientX - touchStartX;
    if (Math.abs(dx) > 48) {
      paused = true;
      go(dx < 0 ? idx + 1 : idx - 1);
    }
  });

  sliderEl.addEventListener('pointerenter', function () { paused = true; });
  sliderEl.addEventListener('pointerleave', function () { paused = false; });

  if (!reduce) {
    setInterval(function () {
      if (!paused) go(idx + 1);
    }, 6500);
  }

  render(false);
})();
