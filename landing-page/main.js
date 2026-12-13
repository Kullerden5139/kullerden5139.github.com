(function () {
  'use strict';

  // Mobile navigation drawer
  var menuBtn = document.getElementById('mobileMenuBtn');
  var drawer = document.getElementById('mobileDrawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var isOpen = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  // APK Download modal (when user clicks APK İndir)
  var apkModal = document.getElementById('apkDownloadModal');
  var apkTriggers = document.querySelectorAll('[data-open-apk-modal]');
  var apkCloseBtns = document.querySelectorAll('[data-close-apk-modal]');

  function openApkModal() {
    if (!apkModal) return;
    apkModal.classList.add('open');
    apkModal.setAttribute('aria-hidden', 'false');
  }

  function closeApkModal() {
    if (!apkModal) return;
    apkModal.classList.remove('open');
    apkModal.setAttribute('aria-hidden', 'true');
  }

  apkTriggers.forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      openApkModal();
    });
  });

  apkCloseBtns.forEach(function (btn) {
    btn.addEventListener('click', closeApkModal);
  });

  if (apkModal) {
    apkModal.addEventListener('click', function (e) {
      if (e.target === apkModal) closeApkModal();
    });
  }

  // Gallery Filtering & Lightbox
  var filterBtns = document.querySelectorAll('[data-gallery-filter]');
  var galleryCards = document.querySelectorAll('[data-gallery-category]');

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cat = btn.getAttribute('data-gallery-filter');
      filterBtns.forEach(function (b) {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');

      galleryCards.forEach(function (card) {
        var cardCat = card.getAttribute('data-gallery-category');
        if (cat === 'all' || cardCat === cat) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  var lightbox = document.getElementById('galleryLightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxTitle = document.getElementById('lightboxTitle');
  var lightboxDesc = document.getElementById('lightboxDesc');
  var lightboxMeta = document.getElementById('lightboxMeta');
  var lightboxClose = document.getElementById('lightboxClose');
  var lightboxPrev = document.getElementById('lightboxPrev');
  var lightboxNext = document.getElementById('lightboxNext');
  var currentCardIndex = -1;

  function visibleCards() {
    return Array.prototype.filter.call(galleryCards, function (c) {
      return c.style.display !== 'none';
    });
  }

  function showLightboxAt(index) {
    var cards = visibleCards();
    if (!cards.length || !lightbox) return;
    currentCardIndex = (index + cards.length) % cards.length;
    var card = cards[currentCardIndex];
    var img = card.querySelector('img');
    var title = card.getAttribute('data-title') || '';
    var desc = card.getAttribute('data-desc') || '';
    var meta = card.getAttribute('data-meta') || '';

    if (lightboxImg && img) {
      lightboxImg.src = img.getAttribute('src') || '';
      lightboxImg.alt = img.getAttribute('alt') || title;
    }
    if (lightboxTitle) lightboxTitle.textContent = title;
    if (lightboxDesc) lightboxDesc.textContent = desc;
    if (lightboxMeta) lightboxMeta.textContent = meta;

    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
  }

  galleryCards.forEach(function (card) {
    card.addEventListener('click', function () {
      var cards = visibleCards();
      var idx = cards.indexOf(card);
      showLightboxAt(idx >= 0 ? idx : 0);
    });
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxPrev) {
    lightboxPrev.addEventListener('click', function () {
      showLightboxAt(currentCardIndex - 1);
    });
  }
  if (lightboxNext) {
    lightboxNext.addEventListener('click', function () {
      showLightboxAt(currentCardIndex + 1);
    });
  }
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }

  // Privacy Policy Language Switcher (TR / EN)
  var langBtns = document.querySelectorAll('[data-policy-lang]');
  var langSections = document.querySelectorAll('[data-lang-block]');

  function setPolicyLang(lang) {
    if (!langSections.length) return;
    langBtns.forEach(function (b) {
      var active = b.getAttribute('data-policy-lang') === lang;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    langSections.forEach(function (sec) {
      sec.style.display = sec.getAttribute('data-lang-block') === lang ? 'flex' : 'none';
    });
  }

  langBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetLang = btn.getAttribute('data-policy-lang') || 'tr';
      setPolicyLang(targetLang);
    });
  });

  if (langSections.length) {
    var params = new URLSearchParams(window.location.search);
    var urlLang = params.get('lang');
    setPolicyLang(urlLang === 'en' ? 'en' : 'tr');
  }

  // Escape key closes open modals
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeLightbox();
      closeApkModal();
    } else if (lightbox && lightbox.classList.contains('open')) {
      if (e.key === 'ArrowLeft') showLightboxAt(currentCardIndex - 1);
      if (e.key === 'ArrowRight') showLightboxAt(currentCardIndex + 1);
    }
  });
})();
