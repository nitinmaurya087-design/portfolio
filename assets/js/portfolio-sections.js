(function () {
  'use strict';

  /* Feedback / Client Reviews — Empty until verified client feedback is published */
  var CLIENT_REVIEWS = [];

  var rvMount = document.getElementById('rv2-mount');
  if (!rvMount) return;

  if (!CLIENT_REVIEWS.length) {
    rvMount.innerHTML =
      '<div class="rv2-empty" role="status">' +
      '  <h3>Feedback coming soon.</h3>' +
      '  <p>Verified client feedback and project notes will appear here once published.</p>' +
      '</div>';
    return;
  }

  var idx = 0;
  var total = CLIENT_REVIEWS.length;
  var paused = false;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  rvMount.innerHTML =
    '<div class="rv2-slider" id="rv2-slider" tabindex="0" aria-roledescription="carousel" aria-label="Sample Client Reviews">' +
    '  <div class="rv2-center">' +
    '    <span class="rv2-count" id="rv2-count">01 / ' + String(total).padStart(2, '0') + '</span>' +
    '    <div class="rv2-img-inner" id="rv2-img-wrap"><img id="rv2-img" alt=""></div>' +
    '  </div>' +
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
  var imgWrap = document.getElementById('rv2-img-wrap');
  var textWrap = document.getElementById('rv2-text-wrap');
  var imgEl = document.getElementById('rv2-img');
  var affilEl = document.getElementById('rv2-affil');
  var nameEl = document.getElementById('rv2-name');
  var quoteEl = document.getElementById('rv2-quote');
  var countEl = document.getElementById('rv2-count');
  var progEl = document.getElementById('rv2-progress');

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
