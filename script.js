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
const galleryGrid = document.querySelector('#gallery-grid');
const galleryPrevious = document.querySelector('#gallery-previous');
const galleryNext = document.querySelector('#gallery-next');
const galleryStatus = document.querySelector('#gallery-page-status');
const photosPerPage = 10;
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

    image.src = `https://drive.google.com/thumbnail?id=${encodeURIComponent(photo.id)}&sz=w1200`;
    image.alt = `Shared album photo ${photoNumber} (${photo.name})`;
    image.loading = 'lazy';
    image.decoding = 'async';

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

  window[callbackName] = (response) => {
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
    galleryPhotos = response.files.filter((photo) => {
      if (seenIds.has(photo.id)) {
        return false;
      }
      seenIds.add(photo.id);
      return true;
    });
    if (galleryPhotos.length !== response.files.length) {
      console.warn('Google Drive gallery: duplicate photo IDs were ignored.');
    }

    if (galleryPhotos.length === 0) {
      galleryPrevious.disabled = true;
      galleryNext.disabled = true;
      setGalleryStatus('इस Drive फ़ोल्डर में कोई तस्वीर नहीं मिली।', 'No photos found in this Drive folder.');
      return;
    }

    currentGalleryPage = 0;
    renderGalleryPage();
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

loadGalleryFromDrive();
