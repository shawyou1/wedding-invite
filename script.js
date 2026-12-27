'use strict';

const weddingDate = new Date('2027-03-09T18:30:00+05:30');
const countdownNumbers = [...document.querySelectorAll('.countdown-number')];
const countdownStatus = document.querySelector('#countdown-status');
const timeUnits = [
  { key: 'days', divisor: 86400000 },
  { key: 'hours', divisor: 3600000, remainder: 24 },
  { key: 'minutes', divisor: 60000, remainder: 60 },
  { key: 'seconds', divisor: 1000, remainder: 60 },
];

function updateCountdown() {
  let remaining = Math.max(0, weddingDate.getTime() - Date.now());

  timeUnits.forEach((unit, index) => {
    const value = Math.floor(remaining / unit.divisor) % (unit.remainder || Infinity);
    const nextValue = String(value).padStart(2, '0');
    const counter = countdownNumbers[index];

    if (counter.textContent !== nextValue) {
      counter.textContent = nextValue;
      counter.classList.remove('tick');
      void counter.offsetWidth;
      counter.classList.add('tick');
    }
  });

  countdownStatus.querySelector('.hi').textContent = remaining === 0 ? 'आज है हमारे जीवन का शुभदिन!' : 'इस मधुर दिन की प्रतीक्षा में';
  countdownStatus.querySelector('.en-line').textContent = remaining === 0 ? 'Today is the day!' : 'Time left until the wedding';
}
updateCountdown();
window.setInterval(updateCountdown, 1000);

const progress = document.querySelector('.scroll-progress');
let scrollFrame = 0;
window.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = window.requestAnimationFrame(() => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percent = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    progress.style.width = `${percent}%`;
    scrollFrame = 0;
  });
}, { passive: true });

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item, index) => {
    item.style.setProperty('--delay', `${Math.min(index % 3, 2) * 100}ms`);
    revealObserver.observe(item);
  });
} else {
  revealItems.forEach((item) => item.classList.add('visible'));
}

const heroArt = document.querySelector('.hero-art');
const artInner = heroArt.querySelector('.art-inner');
if (window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  heroArt.addEventListener('pointermove', (event) => {
    const bounds = heroArt.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    artInner.style.setProperty('--px', `${x * 18}px`);
    artInner.style.setProperty('--py', `${y * 18}px`);
  });
  heroArt.addEventListener('pointerleave', () => {
    artInner.style.setProperty('--px', '0px');
    artInner.style.setProperty('--py', '0px');
  });
}
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.detail-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const bounds = card.getBoundingClientRect();
      const rotateY = ((event.clientX - bounds.left) / bounds.width - 0.5) * 5;
      const rotateX = ((event.clientY - bounds.top) / bounds.height - 0.5) * -5;
      card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

const galleryApiUrl = 'https://script.google.com/macros/s/AKfycbxmORvYhRBUcbx6Rg10PBwL5gmwIlAx1bQHmMWUMrPZfKPSzSeouafvOhW8ngZexnZv/exec';
const hiddenPhotosApiUrl = '/api/hidden-photos';
const galleryGrid = document.querySelector('#gallery-grid');
const galleryPrevious = document.querySelector('#gallery-previous');
const galleryNext = document.querySelector('#gallery-next');
const galleryStatus = document.querySelector('#gallery-page-status');
const galleryEnabled = Boolean(galleryGrid && galleryPrevious && galleryNext && galleryStatus);
const photosPerPage = 10;
let allGalleryPhotos = [];
let hiddenPhotoIds = new Set();
let galleryPhotos = [];
let galleryPageCount = 0;
let currentGalleryPage = 0;

function setGalleryStatus(hindi, english) {
  galleryStatus.querySelector('.hi').textContent = hindi;
  galleryStatus.querySelector('.en-line').textContent = english;
}

function showGalleryError(message) {
  galleryGrid.replaceChildren();
  galleryPrevious.disabled = true;
  galleryNext.disabled = true;
  setGalleryStatus('तस्वीरें लोड नहीं हो सकीं।', message);
  console.error(`Google Drive gallery: ${message}`);
}

function applyHiddenFilterAndRender() {
  galleryPhotos = allGalleryPhotos.filter((photo) => !hiddenPhotoIds.has(photo.id));

  if (allGalleryPhotos.length === 0) {
    galleryGrid.replaceChildren();
    galleryPrevious.disabled = true;
    galleryNext.disabled = true;
    setGalleryStatus('इस Drive फ़ोल्डर में कोई तस्वीर नहीं मिली।', 'No photos found in this Drive folder.');
    return;
  }

  if (galleryPhotos.length === 0) {
    galleryGrid.replaceChildren();
    galleryPrevious.disabled = true;
    galleryNext.disabled = true;
    setGalleryStatus('अभी कोई तस्वीर दिखाने के लिए उपलब्ध नहीं है।', 'No photos are currently visible in the gallery.');
    return;
  }

  galleryPageCount = Math.ceil(galleryPhotos.length / photosPerPage);
  currentGalleryPage = Math.min(currentGalleryPage, Math.max(0, galleryPageCount - 1));
  renderGalleryPage();
}

function attachDriveThumbnail(image, photoId, size) {
  const encodedId = encodeURIComponent(photoId);
  const candidates = [
    `https://drive.google.com/thumbnail?id=${encodedId}&sz=w${size}`,
    `https://lh3.googleusercontent.com/d/${encodedId}=w${size}`,
    `https://drive.google.com/thumbnail?id=${encodedId}&sz=w600`,
  ];
  let attempt = 0;

  image.referrerPolicy = 'no-referrer';
  image.loading = 'lazy';
  image.decoding = 'async';

  image.addEventListener('error', () => {
    attempt += 1;
    if (attempt >= candidates.length) return;
    window.setTimeout(() => {
      image.src = candidates[attempt];
    }, 350 * attempt);
  });

  image.src = candidates[0];
}

function renderGalleryPage() {
  const start = currentGalleryPage * photosPerPage;
  const photos = galleryPhotos.slice(start, start + photosPerPage);
  const fragment = document.createDocumentFragment();

  photos.forEach((photo, index) => {
    const link = document.createElement('a');
    const image = document.createElement('img');
    const caption = document.createElement('span');
    const photoNumber = String(start + index + 1).padStart(2, '0');

    link.className = 'gallery-item';
    link.href = `https://drive.google.com/file/d/${encodeURIComponent(photo.id)}/view`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `Open ${photo.name} in Google Drive`);

    image.alt = `Shared album photo ${photoNumber} (${photo.name})`;
    attachDriveThumbnail(image, photo.id, 1200);

    caption.className = 'gallery-caption';
    caption.textContent = photo.name;

    link.append(image, caption);
    fragment.append(link);
  });

  galleryGrid.replaceChildren(fragment);
  galleryPageCount = Math.ceil(galleryPhotos.length / photosPerPage);
  galleryPrevious.disabled = currentGalleryPage === 0;
  galleryNext.disabled = currentGalleryPage === galleryPageCount - 1;
  setGalleryStatus(
    `पृष्ठ ${currentGalleryPage + 1} / ${galleryPageCount} · ${photos.length} तस्वीरें`,
    `Page ${currentGalleryPage + 1} of ${galleryPageCount} · ${photos.length} photos`,
  );
}

if (galleryEnabled) {
  galleryPrevious.addEventListener('click', () => {
    if (currentGalleryPage === 0) return;
    currentGalleryPage -= 1;
    renderGalleryPage();
  });
  galleryNext.addEventListener('click', () => {
    if (currentGalleryPage >= galleryPageCount - 1) return;
    currentGalleryPage += 1;
    renderGalleryPage();
  });
}

async function fetchHiddenPhotoIds() {
  try {
    const response = await fetch(hiddenPhotosApiUrl, { cache: 'no-store' });
    if (!response.ok) {
      console.warn(`Hidden photos API returned ${response.status}; showing all photos.`);
      return new Set();
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.hiddenIds)) return new Set();
    return new Set(data.hiddenIds.filter((id) => typeof id === 'string' && id.length > 0));
  } catch (error) {
    console.warn('Could not load hidden photo IDs; showing all photos.', error);
    return new Set();
  }
}

function loadGalleryFromDrive() {
  if (!galleryApiUrl || galleryApiUrl.includes('PASTE_')) {
    setGalleryStatus(
      'गैलरी सक्रिय करने के लिए Apps Script endpoint सेट करें।',
      'Deploy the Drive gallery script and add its web app URL in script.js.',
    );
    return;
  }

  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec\/?$/.test(galleryApiUrl)) {
    showGalleryError('Set galleryApiUrl to the deployed Google Apps Script web app URL.');
    return;
  }

  setGalleryStatus('Drive से तस्वीरें लाई जा रही हैं…', 'Loading photos from Drive…');

  const hiddenIdsPromise = fetchHiddenPhotoIds();
  const callbackName = `galleryCallback_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const requestUrl = new URL(galleryApiUrl);
  const requestScript = document.createElement('script');
  let completed = false;
  let timeoutId;

  function cleanUpRequest() {
    window.clearTimeout(timeoutId);
    requestScript.remove();
    delete window[callbackName];
  }

  function failRequest(message) {
    if (completed) return;
    completed = true;
    cleanUpRequest();
    showGalleryError(message);
  }

  window[callbackName] = async (response) => {
    if (completed) return;
    completed = true;
    cleanUpRequest();

    if (!response || !Array.isArray(response.files)) {
      showGalleryError('The Apps Script endpoint returned an invalid photo list.');
      return;
    }

    const hasInvalidPhoto = response.files.some((photo) => (
      !photo
      || typeof photo.id !== 'string'
      || typeof photo.name !== 'string'
      || !photo.id
      || !photo.name
    ));
    if (hasInvalidPhoto) {
      showGalleryError('The Apps Script endpoint returned invalid photo entries.');
      return;
    }

    const seenIds = new Set();
    allGalleryPhotos = response.files.filter((photo) => {
      if (seenIds.has(photo.id)) {
        return false;
      }
      seenIds.add(photo.id);
      return true;
    });
    if (allGalleryPhotos.length !== response.files.length) {
      console.warn('Google Drive gallery: duplicate photo IDs were ignored.');
    }

    hiddenPhotoIds = await hiddenIdsPromise;
    currentGalleryPage = 0;
    applyHiddenFilterAndRender();
  };

  requestUrl.searchParams.set('callback', callbackName);
  requestUrl.searchParams.set('_', String(Date.now()));
  requestScript.onerror = () => failRequest('Could not contact the Apps Script endpoint. Check its deployment access.');
  requestScript.onload = () => {
    if (!completed) failRequest('The Apps Script endpoint did not return a photo list.');
  };
  timeoutId = window.setTimeout(
    () => failRequest('The Apps Script endpoint timed out. Please try again later.'),
    20000,
  );
  requestScript.src = requestUrl.toString();
  document.head.append(requestScript);
}

if (galleryEnabled) {
  loadGalleryFromDrive();
}

const adminTrigger = document.querySelector('#admin-trigger');
const adminDialog = document.querySelector('#admin-dialog');
const adminClose = document.querySelector('#admin-close');
const adminSubtitle = document.querySelector('#admin-subtitle');
const adminAuthForm = document.querySelector('#admin-auth-form');
const adminPasswordInput = document.querySelector('#admin-password');
const adminAuthStatus = document.querySelector('#admin-auth-status');
const adminAuthCancel = document.querySelector('#admin-auth-cancel');
const adminUnlockButton = document.querySelector('#admin-unlock-button');
const adminManager = document.querySelector('#admin-manager');
const adminCounts = document.querySelector('#admin-counts');
const adminShowAll = document.querySelector('#admin-show-all');
const adminPhotoGrid = document.querySelector('#admin-photo-grid');
const adminPagePrev = document.querySelector('#admin-page-prev');
const adminPageNext = document.querySelector('#admin-page-next');
const adminPageStatus = document.querySelector('#admin-page-status');
const adminSaveStatus = document.querySelector('#admin-save-status');
const adminCancel = document.querySelector('#admin-cancel');
const adminSave = document.querySelector('#admin-save');

const adminPhotosPerPage = 24;
let adminCurrentPage = 0;
let adminPassword = '';
let draftHiddenIds = new Set();

function setAdminMessage(element, message, tone = '') {
  element.textContent = message;
  element.classList.remove('is-error', 'is-success');
  if (tone) element.classList.add(tone);
}

function setAdminSubtitle(hindi, english) {
  adminSubtitle.querySelector('.hi').textContent = hindi;
  adminSubtitle.querySelector('.en-line').textContent = english;
}

function updateAdminCounts() {
  const hiddenInDrive = allGalleryPhotos.filter((photo) => draftHiddenIds.has(photo.id)).length;
  adminCounts.textContent = `${hiddenInDrive} hidden · ${allGalleryPhotos.length} total`;
}

function renderAdminPhotoGrid() {
  const fragment = document.createDocumentFragment();
  const pageCount = Math.max(1, Math.ceil(allGalleryPhotos.length / adminPhotosPerPage));
  adminCurrentPage = Math.min(Math.max(0, adminCurrentPage), pageCount - 1);

  if (allGalleryPhotos.length === 0) {
    const emptyNote = document.createElement('p');
    emptyNote.className = 'admin-status';
    emptyNote.textContent = 'No Drive photos are loaded yet.';
    adminPhotoGrid.replaceChildren(emptyNote);
    adminPagePrev.disabled = true;
    adminPageNext.disabled = true;
    adminPageStatus.textContent = 'Page 0 of 0';
    updateAdminCounts();
    return;
  }

  const start = adminCurrentPage * adminPhotosPerPage;
  const pagePhotos = allGalleryPhotos.slice(start, start + adminPhotosPerPage);

  pagePhotos.forEach((photo) => {
    const isHidden = draftHiddenIds.has(photo.id);
    const card = document.createElement('button');
    const thumbWrap = document.createElement('span');
    const img = document.createElement('img');
    const badge = document.createElement('span');
    const name = document.createElement('span');

    card.type = 'button';
    card.className = 'admin-photo-card';
    card.setAttribute('aria-pressed', String(isHidden));
    card.setAttribute('aria-label', `${photo.name} — ${isHidden ? 'Hidden' : 'Visible'}. Click to toggle.`);

    thumbWrap.className = 'admin-photo-thumb';
    img.alt = photo.name;
    attachDriveThumbnail(img, photo.id, 400);

    badge.className = 'admin-photo-badge';
    badge.textContent = isHidden ? 'Hidden' : 'Visible';

    name.className = 'admin-photo-name';
    name.textContent = photo.name;

    card.addEventListener('click', () => {
      const nextHidden = !draftHiddenIds.has(photo.id);
      if (nextHidden) {
        draftHiddenIds.add(photo.id);
      } else {
        draftHiddenIds.delete(photo.id);
      }
      card.setAttribute('aria-pressed', String(nextHidden));
      card.setAttribute('aria-label', `${photo.name} — ${nextHidden ? 'Hidden' : 'Visible'}. Click to toggle.`);
      badge.textContent = nextHidden ? 'Hidden' : 'Visible';
      setAdminMessage(adminSaveStatus, '');
      updateAdminCounts();
    });

    thumbWrap.append(img, badge);
    card.append(thumbWrap, name);
    fragment.append(card);
  });

  adminPhotoGrid.replaceChildren(fragment);
  adminPhotoGrid.scrollTop = 0;
  adminPagePrev.disabled = adminCurrentPage === 0;
  adminPageNext.disabled = adminCurrentPage >= pageCount - 1;
  adminPageStatus.textContent = `Page ${adminCurrentPage + 1} of ${pageCount} · ${pagePhotos.length} photos`;
  updateAdminCounts();
}

function showAdminAuthView() {
  adminAuthForm.hidden = false;
  adminManager.hidden = true;
  setAdminSubtitle(
    'तस्वीरें छुपाने या दिखाने के लिए पासवर्ड दर्ज करें।',
    'Enter the admin password to hide or show photos.',
  );
  setAdminMessage(adminAuthStatus, '');
  adminPasswordInput.value = '';
  window.setTimeout(() => adminPasswordInput.focus(), 0);
}

function showAdminManagerView() {
  draftHiddenIds = new Set(hiddenPhotoIds);
  adminAuthForm.hidden = true;
  adminManager.hidden = false;
  setAdminSubtitle(
    'छुपाने के लिए तस्वीरों पर क्लिक करें, फिर Save changes दबाएँ।',
    'Click photos to toggle visibility, then click Save changes.',
  );
  setAdminMessage(adminSaveStatus, '');
  renderAdminPhotoGrid();
}

function openAdminDialog() {
  if (!adminDialog) return;
  if (adminPassword) {
    showAdminManagerView();
  } else {
    showAdminAuthView();
  }
  if (!adminDialog.open) {
    adminDialog.showModal();
  }
}

function closeAdminDialog() {
  if (adminDialog && adminDialog.open) {
    adminDialog.close();
  }
}

if (adminTrigger && adminDialog) {
  adminTrigger.addEventListener('click', openAdminDialog);
  adminClose.addEventListener('click', closeAdminDialog);
  adminAuthCancel.addEventListener('click', closeAdminDialog);
  adminCancel.addEventListener('click', closeAdminDialog);

  adminDialog.addEventListener('click', (event) => {
    if (event.target === adminDialog) closeAdminDialog();
  });

  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      openAdminDialog();
    }
  });

  adminAuthForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const candidate = adminPasswordInput.value;
    if (!candidate) return;

    adminUnlockButton.disabled = true;
    setAdminMessage(adminAuthStatus, 'Checking password…');

    try {
      const response = await fetch(hiddenPhotosApiUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-admin-password': candidate,
        },
        body: JSON.stringify({ verifyOnly: true }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setAdminMessage(adminAuthStatus, data.error || 'Could not verify admin password.', 'is-error');
        return;
      }

      adminPassword = candidate;
      if (Array.isArray(data.hiddenIds)) {
        hiddenPhotoIds = new Set(data.hiddenIds);
        applyHiddenFilterAndRender();
      }
      showAdminManagerView();
    } catch {
      setAdminMessage(
        adminAuthStatus,
        'Admin API is unavailable. Deploy to Netlify or run with netlify dev.',
        'is-error',
      );
    } finally {
      adminUnlockButton.disabled = false;
    }
  });

  adminShowAll.addEventListener('click', () => {
    draftHiddenIds.clear();
    renderAdminPhotoGrid();
    setAdminMessage(adminSaveStatus, 'All photos marked visible. Click Save changes to apply.');
  });

  adminPagePrev.addEventListener('click', () => {
    if (adminCurrentPage === 0) return;
    adminCurrentPage -= 1;
    renderAdminPhotoGrid();
  });

  adminPageNext.addEventListener('click', () => {
    const pageCount = Math.ceil(allGalleryPhotos.length / adminPhotosPerPage);
    if (adminCurrentPage >= pageCount - 1) return;
    adminCurrentPage += 1;
    renderAdminPhotoGrid();
  });

  adminSave.addEventListener('click', async () => {
    adminSave.disabled = true;
    setAdminMessage(adminSaveStatus, 'Saving…');

    try {
      const response = await fetch(hiddenPhotosApiUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-admin-password': adminPassword,
        },
        body: JSON.stringify({ hiddenIds: [...draftHiddenIds] }),
      });

      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        adminPassword = '';
        showAdminAuthView();
        setAdminMessage(adminAuthStatus, 'Session password is no longer valid. Please unlock again.', 'is-error');
        return;
      }

      if (!response.ok) {
        setAdminMessage(adminSaveStatus, data.error || 'Could not save changes.', 'is-error');
        return;
      }

      hiddenPhotoIds = new Set(Array.isArray(data.hiddenIds) ? data.hiddenIds : draftHiddenIds);
      applyHiddenFilterAndRender();
      setAdminMessage(adminSaveStatus, 'Saved! Hidden photos will not load for guests.', 'is-success');
    } catch {
      setAdminMessage(adminSaveStatus, 'Could not reach the admin API. Please try again.', 'is-error');
    } finally {
      adminSave.disabled = false;
    }
  });
}
