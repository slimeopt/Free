/* Offline interactions for the Bookshelf Knowledge landing page snapshot.
 * Everything here runs locally in the browser: no network requests, no Skool login.
 * External links (Log In, Join, profiles, legal, powered by) open the live site in a new tab. */
(function () {
  "use strict";

  var data = window.SKOOL_DATA;
  if (!data) return;

  var doc = document;
  var SVG_NS = "http://www.w3.org/2000/svg";
  var STORAGE_KEY = "bookshelf-knowledge-7329:saved";
  var INITIAL_VISIBLE_REVIEWS = 5;
  var STAR_PATH = "M6.92301 0.557574C7.43768 -0.185858 8.57045 -0.185857 9.08512 0.557574L9.18571 0.728474L10.9005 4.20112L14.8576 4.706C15.9255 4.84229 16.4264 6.1698 15.5841 6.94233L12.7062 9.58099L13.4279 13.3457C13.643 14.4694 12.4429 15.2154 11.5197 14.7314L8.00406 12.8877L4.48844 14.7314C3.56533 15.2153 2.36517 14.4695 2.58024 13.3457L3.30094 9.58099L0.423986 6.94233C-0.41817 6.1698 0.0826769 4.84232 1.15055 4.706L5.1066 4.20112L6.82242 0.728474L6.92301 0.557574Z";

  function byId(id) { return doc.getElementById(id); }
  function make(tag, className, text) {
    var el = doc.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }
  function svgEl(tag, attrs) {
    var el = doc.createElementNS(SVG_NS, tag);
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]);
    return el;
  }
  function externalLink(href, className) {
    var a = doc.createElement("a");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    if (className) a.className = className;
    return a;
  }
  function focusQuietly(el) {
    if (!el || typeof el.focus !== "function") return;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }

  /* ------------------------------------------------------------------ *
   * Back button (the original header keeps a history back control)
   * ------------------------------------------------------------------ */
  var backBtn = byId("header-back-button");
  if (backBtn) {
    if (window.history && window.history.length > 1) backBtn.hidden = false;
    backBtn.addEventListener("click", function () {
      if (window.history && window.history.length > 1) window.history.back();
    });
  }

  /* ------------------------------------------------------------------ *
   * Save toggle (local bookmark only; never talks to Skool)
   * ------------------------------------------------------------------ */
  var saveBtn = byId("save-button");
  var saveLabel = byId("save-label");
  var saveStatus = byId("save-status");
  var saved = readSaved();

  function readSaved() {
    try { return window.localStorage.getItem(STORAGE_KEY) === "1"; } catch (e) { return false; }
  }
  function writeSaved(value) {
    try { window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0"); } catch (e) { /* file:// or private mode */ }
  }
  function syncSaveUI(announce) {
    if (!saveBtn) return;
    saveBtn.classList.toggle("is-saved", saved);
    saveBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    saveBtn.setAttribute("aria-label", saved ? "Saved" : "Save");
    saveBtn.title = saved
      ? "Saved locally in this browser (click to remove)"
      : "Save locally in this browser";
    if (saveLabel) saveLabel.textContent = saved ? "Saved" : "Save";
    if (announce && saveStatus) {
      saveStatus.textContent = saved ? "Saved locally in this browser." : "Removed from local favorites.";
    }
  }
  if (saveBtn) {
    saveBtn.addEventListener("click", function () {
      saved = !saved;
      writeSaved(saved);
      syncSaveUI(true);
    });
    window.addEventListener("storage", function (event) {
      if (event.key !== STORAGE_KEY) return;
      saved = event.newValue === "1";
      syncSaveUI(false);
    });
    syncSaveUI(false);
  }

  /* ------------------------------------------------------------------ *
   * Gallery + lightbox + video modal
   * ------------------------------------------------------------------ */
  var galleryItems = Array.isArray(data.gallery) ? data.gallery : [];
  var imageItems = galleryItems.filter(function (item) { return item.type === "image"; });
  var mainImage = byId("gallery-main-image");
  var mainButton = byId("gallery-main-button");
  var imageThumbs = Array.prototype.slice.call(doc.querySelectorAll(".gallery-thumb-image"));
  var videoThumb = byId("gallery-thumb-video");
  var lightbox = byId("lightbox");
  var lightboxDialog = lightbox ? lightbox.querySelector(".lightbox-dialog") : null;
  var lightboxImage = byId("lightbox-image");
  var lightboxCaption = byId("lightbox-caption");
  var lightboxPrev = byId("lightbox-prev");
  var lightboxNext = byId("lightbox-next");
  var videoModal = byId("video-modal");
  var videoDialog = videoModal ? videoModal.querySelector(".video-dialog") : null;
  var previewVideo = byId("preview-video");
  var activeImageIndex = 0;
  var focusBeforeModal = null;

  function syncBodyScrollLock() {
    var anyOpen = (lightbox && !lightbox.hidden) || (videoModal && !videoModal.hidden);
    doc.body.classList.toggle("modal-open", !!anyOpen);
  }

  function syncGalleryUI() {
    var videoOpen = !!(videoModal && !videoModal.hidden);
    imageThumbs.forEach(function (btn, index) {
      var active = index === activeImageIndex && !videoOpen;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (videoThumb) {
      videoThumb.classList.toggle("is-active", videoOpen);
      videoThumb.setAttribute("aria-expanded", videoOpen ? "true" : "false");
    }
  }

  function updateLightboxContent() {
    var media = imageItems[activeImageIndex];
    if (!media || !lightboxImage) return;
    lightboxImage.src = media.full;
    lightboxImage.alt = media.alt;
    if (lightboxCaption) {
      lightboxCaption.textContent = media.label + " \u00b7 " + (activeImageIndex + 1) + " of " + imageItems.length;
    }
    var multiple = imageItems.length > 1;
    if (lightboxPrev) lightboxPrev.hidden = !multiple;
    if (lightboxNext) lightboxNext.hidden = !multiple;
  }

  function setActiveImage(index) {
    var count = imageItems.length;
    if (!count) return;
    activeImageIndex = ((index % count) + count) % count;
    var media = imageItems[activeImageIndex];
    if (mainImage) {
      mainImage.src = media.preview;
      mainImage.alt = media.alt;
      if (media.previewWidth) mainImage.width = media.previewWidth;
      if (media.previewHeight) mainImage.height = media.previewHeight;
    }
    if (mainButton) mainButton.setAttribute("aria-label", "Open " + media.label + " in full-screen viewer");
    if (lightbox && !lightbox.hidden) updateLightboxContent();
    syncGalleryUI();
  }

  function openLightbox() {
    if (!lightbox || !imageItems.length) return;
    focusBeforeModal = doc.activeElement;
    updateLightboxContent();
    lightbox.hidden = false;
    syncBodyScrollLock();
    var closeBtn = lightbox.querySelector(".lightbox-close");
    focusQuietly(closeBtn || lightboxDialog);
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    syncBodyScrollLock();
    var target = focusBeforeModal && doc.contains(focusBeforeModal) ? focusBeforeModal : mainButton;
    focusBeforeModal = null;
    focusQuietly(target);
  }

  function openVideoModal() {
    if (!videoModal || !videoModal.hidden) return;
    focusBeforeModal = doc.activeElement;
    videoModal.hidden = false;
    syncBodyScrollLock();
    syncGalleryUI();
    var closeBtn = videoModal.querySelector(".video-close");
    focusQuietly(closeBtn || videoDialog);
    if (previewVideo && typeof previewVideo.play === "function") {
      try {
        var playing = previewVideo.play();
        if (playing && typeof playing.catch === "function") playing.catch(function () { /* user can press play */ });
      } catch (e) { /* autoplay or codec restriction: controls remain usable */ }
    }
  }

  function closeVideoModal() {
    if (!videoModal || videoModal.hidden) return;
    if (previewVideo) {
      try { if (typeof previewVideo.pause === "function") previewVideo.pause(); } catch (e) { /* ignore */ }
      try { previewVideo.currentTime = 0; } catch (e) { /* ignore */ }
    }
    videoModal.hidden = true;
    syncBodyScrollLock();
    syncGalleryUI();
    var target = focusBeforeModal && doc.contains(focusBeforeModal) ? focusBeforeModal : videoThumb;
    focusBeforeModal = null;
    focusQuietly(target);
  }

  imageThumbs.forEach(function (btn, index) {
    btn.addEventListener("click", function () { setActiveImage(index); });
  });
  if (mainButton) mainButton.addEventListener("click", openLightbox);
  if (videoThumb) videoThumb.addEventListener("click", openVideoModal);
  if (lightboxPrev) lightboxPrev.addEventListener("click", function () { setActiveImage(activeImageIndex - 1); });
  if (lightboxNext) lightboxNext.addEventListener("click", function () { setActiveImage(activeImageIndex + 1); });

  Array.prototype.forEach.call(doc.querySelectorAll("[data-modal-close]"), function (el) {
    el.addEventListener("click", function () {
      if (el.getAttribute("data-modal-close") === "lightbox") closeLightbox();
      else closeVideoModal();
    });
  });

  function getFocusable(container) {
    if (!container) return [];
    var selector = "a[href], button:not([disabled]), video[controls], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
    return Array.prototype.slice.call(container.querySelectorAll(selector)).filter(function (el) {
      // Fallback children inside <video> are not rendered when playback is supported.
      var inVideoFallback = el.parentElement && el.parentElement.closest("video");
      return !el.hidden && !el.closest("[hidden]") && !inVideoFallback;
    });
  }

  function trapFocus(event, container) {
    var items = getFocusable(container);
    if (!items.length) {
      event.preventDefault();
      focusQuietly(container);
      return;
    }
    var first = items[0];
    var last = items[items.length - 1];
    var active = doc.activeElement;
    if (event.shiftKey) {
      if (active === first || !container.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !container.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }

  setActiveImage(0);

  /* ------------------------------------------------------------------ *
   * Reviews: sort menu, render, expand long text, See more
   * ------------------------------------------------------------------ */
  var reviewsList = byId("reviews-list");
  var seeMoreBtn = byId("see-more-reviews");
  var reviewsStatus = byId("reviews-status");
  var sortButton = byId("sort-reviews-button");
  var sortMenu = byId("sort-menu");
  var sortControl = byId("sort-control");

  var SORT_OPTIONS = [
    { value: "top", label: "Top" },
    { value: "recent", label: "Recent" }
  ];
  var reviewsById = {};
  (data.reviews || []).forEach(function (review) { reviewsById[review.id] = review; });

  var sortMode = "top";
  var visibleCount = INITIAL_VISIBLE_REVIEWS;
  var expandedReviews = {};
  var menuOpen = false;

  function sortLabel(value) {
    return value === "recent" ? "Recent" : "Top";
  }

  function orderedReviews() {
    var ids = (data.reviewOrder && data.reviewOrder[sortMode]) || [];
    return ids.map(function (id) { return reviewsById[id]; }).filter(Boolean);
  }

  function createStar(filled) {
    var wrap = make("div", "sc-8fed85c-0 hhIUwq");
    var svg = svgEl("svg", { viewBox: "0 0 16 15", "aria-hidden": "true", focusable: "false" });
    var path = svgEl("path", { d: STAR_PATH });
    if (filled) {
      path.setAttribute("fill", "currentColor");
      path.setAttribute("fill-rule", "evenodd");
      path.setAttribute("clip-rule", "evenodd");
    } else {
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.1");
      path.setAttribute("stroke-linejoin", "round");
    }
    svg.appendChild(path);
    wrap.appendChild(svg);
    return wrap;
  }

  function createReviewCard(review) {
    var card = make("div", "sc-c95338fa-0 tKWMs sc-ac35ad85-0 cUhehw review-card");
    card.setAttribute("role", "listitem");
    card.setAttribute("data-review-id", review.id);

    // Avatar column
    var avatarCol = make("div", "sc-b0a0f256-0 hYSuFk sc-536c9be3-7 gbZgKL");
    var avatarRow = make("div");
    var avatarLink = externalLink(review.profileUrl, "sc-fa2fe681-1 jtAaQY");
    avatarLink.style.overflow = "visible";
    var avatarBox = make("div", "sc-dfcb58ac-0 eBpdoS");
    var avatarSpan = make("span", "sc-a0271a6f-0 egvPNq");
    avatarSpan.title = review.name;
    var avatarImg = doc.createElement("img");
    avatarImg.src = review.avatar;
    avatarImg.alt = review.name;
    avatarImg.loading = "lazy";
    avatarImg.decoding = "async";
    avatarImg.width = 40;
    avatarImg.height = 40;
    avatarSpan.appendChild(avatarImg);
    avatarBox.appendChild(avatarSpan);
    avatarLink.appendChild(avatarBox);
    avatarRow.appendChild(avatarLink);
    avatarCol.appendChild(avatarRow);
    card.appendChild(avatarCol);

    // Review bubble
    var bubble = make("div", "sc-93e5430e-1 jyWlKK");
    var headerRow = make("div", "sc-c95338fa-0 dfbWJD sc-ac35ad85-0 cUhehw");
    var nameStars = make("div", "sc-c95338fa-0 jokwGG sc-ac35ad85-0 cUhehw");
    nameStars.style.width = "100%";
    nameStars.style.minWidth = "0";

    var nameClip = make("div", "sc-7df7b954-0 carnRu");
    var nameInline = make("div", "sc-b0a0f256-0 hYSuFk sc-536c9be3-7 gbZgKL");
    var nameRow = make("div");
    var nameLink = externalLink(review.profileUrl, "sc-fa2fe681-1 jtAaQY");
    nameLink.style.overflow = "hidden";
    nameLink.title = review.name;
    var nameTypo = make("div", "sc-2d567713-0 fYtzBb");
    var nameInner = make("span", "sc-7df7b954-1 ibNzGP");
    var displayName = review.lastName ? (review.firstName + "\u00a0" + review.lastName) : review.name;
    nameInner.appendChild(make("span", null, displayName));
    nameTypo.appendChild(nameInner);
    nameLink.appendChild(nameTypo);
    nameRow.appendChild(nameLink);
    nameInline.appendChild(nameRow);
    nameClip.appendChild(nameInline);
    nameStars.appendChild(nameClip);

    var stars = make("div", "sc-77d0b3d3-0 UcHWB");
    stars.setAttribute("role", "img");
    stars.setAttribute("aria-label", review.rating + " out of 5 stars");
    stars.title = review.rating + " out of 5 stars";
    for (var s = 1; s <= 5; s++) stars.appendChild(createStar(review.rating >= s));
    nameStars.appendChild(stars);
    headerRow.appendChild(nameStars);
    headerRow.appendChild(make("div", "sc-93e5430e-3 eWAOLG"));
    bubble.appendChild(headerRow);

    var body = make("div", "sc-93e5430e-4 fqNupO review-body");
    body.setAttribute("data-review-body", "");
    if (expandedReviews[review.id]) {
      body.classList.add("is-expanded");
    } else {
      body.classList.add("is-collapsed");
    }
    body.textContent = review.body || "";
    bubble.appendChild(body);

    var meta = make("div", "sc-93e5430e-2 bkKFaK");
    meta.appendChild(doc.createTextNode(review.dateLabel + " \u00b7 "));
    meta.appendChild(make("span", null, review.membershipLabel));
    bubble.appendChild(meta);

    card.appendChild(bubble);
    return card;
  }

  function createReviewFade(review) {
    var fade = make("span", "review-fade");
    fade.appendChild(make("span", "review-fade-dots", "... "));
    var btn = make("button", "review-expand", "See more");
    btn.type = "button";
    btn.setAttribute("aria-label", "See full review by " + review.name);
    fade.appendChild(btn);
    return fade;
  }

  function updateReviewOverflow() {
    if (!reviewsList) return;
    Array.prototype.forEach.call(reviewsList.querySelectorAll(".review-body"), function (body) {
      var card = body.closest(".review-card");
      var id = card ? card.getAttribute("data-review-id") : null;
      var existing = body.querySelector(".review-fade");
      if (id && expandedReviews[id]) {
        body.classList.remove("is-collapsed");
        body.classList.add("is-expanded");
        if (existing) existing.remove();
        return;
      }
      body.classList.remove("is-expanded");
      body.classList.add("is-collapsed");
      var overflows = body.scrollHeight > body.clientHeight + 1;
      if (overflows) {
        if (!existing) {
          var review = reviewsById[id];
          if (review) body.appendChild(createReviewFade(review));
        }
      } else if (existing) {
        existing.remove();
      }
    });
  }

  function scheduleOverflowCheck() {
    updateReviewOverflow();
    if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(updateReviewOverflow);
    if (doc.fonts && doc.fonts.ready && typeof doc.fonts.ready.then === "function") {
      doc.fonts.ready.then(updateReviewOverflow).catch(function () {});
    }
  }

  function renderReviews(focusFromIndex) {
    if (!reviewsList) return;
    var ordered = orderedReviews();
    var total = ordered.length;
    var shown = ordered.slice(0, Math.min(visibleCount, total));

    reviewsList.textContent = "";
    var fragment = doc.createDocumentFragment();
    shown.forEach(function (review) { fragment.appendChild(createReviewCard(review)); });
    reviewsList.appendChild(fragment);

    if (seeMoreBtn) seeMoreBtn.hidden = shown.length >= total;
    scheduleOverflowCheck();

    if (typeof focusFromIndex === "number" && shown[focusFromIndex]) {
      var newCard = reviewsList.querySelectorAll(".review-card")[focusFromIndex];
      if (newCard) {
        newCard.setAttribute("tabindex", "-1");
        try { newCard.focus(); } catch (e) { /* ignore */ }
      }
    }
  }

  function announceReviews(prefix) {
    if (!reviewsStatus) return;
    var total = orderedReviews().length;
    var shown = Math.min(visibleCount, total);
    reviewsStatus.textContent = (prefix ? prefix + " " : "") +
      "Showing " + shown + " of " + total + " reviews, sorted by " + sortLabel(sortMode) + ".";
  }

  if (reviewsList) {
    reviewsList.addEventListener("click", function (event) {
      var target = event.target && event.target.closest ? event.target.closest(".review-expand") : null;
      if (!target) return;
      var card = target.closest(".review-card");
      var id = card ? card.getAttribute("data-review-id") : null;
      if (!id) return;
      expandedReviews[id] = true;
      updateReviewOverflow();
      var body = card.querySelector(".review-body");
      if (body) {
        body.setAttribute("tabindex", "-1");
        focusQuietly(body);
      }
    });
  }

  if (seeMoreBtn) {
    seeMoreBtn.addEventListener("click", function () {
      var ordered = orderedReviews();
      var previous = visibleCount;
      visibleCount = ordered.length;
      renderReviews(previous);
      announceReviews("Showing all reviews.");
    });
  }

  /* ----- sort popover ----- */
  function createCheckIcon() {
    var svg = svgEl("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", "stroke-width": "2.5", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" });
    svg.appendChild(svgEl("path", { d: "M20 6L9 17l-5-5" }));
    return svg;
  }

  function syncSortMenu() {
    if (!sortMenu) return;
    Array.prototype.forEach.call(sortMenu.querySelectorAll('[role="menuitemradio"]'), function (option) {
      var active = option.getAttribute("data-sort") === sortMode;
      option.setAttribute("aria-checked", active ? "true" : "false");
      option.classList.toggle("is-active", active);
      option.tabIndex = active ? 0 : -1;
    });
  }

  function buildSortMenu() {
    if (!sortMenu) return;
    sortMenu.textContent = "";
    SORT_OPTIONS.forEach(function (option) {
      var btn = make("button", "sort-option");
      btn.type = "button";
      btn.setAttribute("role", "menuitemradio");
      btn.setAttribute("data-sort", option.value);
      btn.setAttribute("aria-checked", "false");
      btn.tabIndex = -1;
      btn.appendChild(make("span", "sort-option-label", option.label));
      var check = make("span", "sort-option-check");
      check.appendChild(createCheckIcon());
      btn.appendChild(check);
      btn.addEventListener("click", function () { selectSort(option.value); });
      sortMenu.appendChild(btn);
    });
    syncSortMenu();
  }

  function openSortMenu() {
    if (!sortMenu || !sortButton || menuOpen) return;
    menuOpen = true;
    sortMenu.hidden = false;
    sortButton.setAttribute("aria-expanded", "true");
    if (sortControl) sortControl.classList.add("is-open");
    syncSortMenu();
    var active = sortMenu.querySelector('[aria-checked="true"]') || sortMenu.querySelector(".sort-option");
    focusQuietly(active);
  }

  function closeSortMenu(returnFocus) {
    if (!sortMenu || !menuOpen) return;
    menuOpen = false;
    sortMenu.hidden = true;
    if (sortButton) {
      sortButton.setAttribute("aria-expanded", "false");
      if (returnFocus) focusQuietly(sortButton);
    }
    if (sortControl) sortControl.classList.remove("is-open");
  }

  function selectSort(value) {
    var changed = value !== sortMode;
    if (changed) {
      sortMode = value;
      visibleCount = INITIAL_VISIBLE_REVIEWS;
    }
    syncSortMenu();
    closeSortMenu(true);
    if (changed) {
      renderReviews();
      announceReviews();
    }
  }

  if (sortButton && sortMenu) {
    buildSortMenu();
    sortButton.addEventListener("click", function () {
      if (menuOpen) closeSortMenu(true);
      else openSortMenu();
    });
    sortButton.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!menuOpen) openSortMenu();
      }
    });
    sortMenu.addEventListener("keydown", function (event) {
      var options = Array.prototype.slice.call(sortMenu.querySelectorAll(".sort-option"));
      if (!options.length) return;
      var current = options.indexOf(doc.activeElement);
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        event.stopPropagation();
        var step = event.key === "ArrowDown" ? 1 : -1;
        var next = current === -1 ? (step === 1 ? 0 : options.length - 1) : (current + step + options.length) % options.length;
        options[next].focus();
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        event.stopPropagation();
        options[event.key === "Home" ? 0 : options.length - 1].focus();
      } else if (event.key === "Tab") {
        closeSortMenu(false);
      }
    });
    doc.addEventListener("click", function (event) {
      if (!menuOpen) return;
      if (sortControl && sortControl.contains(event.target)) return;
      closeSortMenu(false);
    });
  }

  /* ------------------------------------------------------------------ *
   * Global keyboard handling for overlays and the sort menu
   * ------------------------------------------------------------------ */
  doc.addEventListener("keydown", function (event) {
    if (lightbox && !lightbox.hidden) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "ArrowLeft" && imageItems.length > 1) {
        event.preventDefault();
        setActiveImage(activeImageIndex - 1);
      } else if (event.key === "ArrowRight" && imageItems.length > 1) {
        event.preventDefault();
        setActiveImage(activeImageIndex + 1);
      } else if (event.key === "Tab") {
        trapFocus(event, lightboxDialog);
      }
      return;
    }
    if (videoModal && !videoModal.hidden) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeVideoModal();
      } else if (event.key === "Tab") {
        trapFocus(event, videoDialog);
      }
      return;
    }
    if (menuOpen && event.key === "Escape") {
      event.preventDefault();
      closeSortMenu(true);
    }
  });

  /* ------------------------------------------------------------------ *
   * Long review overflow recalculates when fonts load or layout changes
   * ------------------------------------------------------------------ */
  if (typeof window.ResizeObserver === "function" && reviewsList) {
    try {
      var lastWidth = 0;
      var resizeObserver = new ResizeObserver(function (entries) {
        var width = entries[0] && entries[0].contentRect ? Math.round(entries[0].contentRect.width) : 0;
        if (width && width !== lastWidth) {
          lastWidth = width;
          updateReviewOverflow();
        }
      });
      resizeObserver.observe(reviewsList);
    } catch (e) { /* optional enhancement */ }
  }
  window.addEventListener("load", updateReviewOverflow);
  var resizeTimer = null;
  window.addEventListener("resize", function () {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(updateReviewOverflow, 120);
  });

  renderReviews();
})();
