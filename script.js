'use strict';

const weddingDate = new Date('2027-03-09T16:00:00-05:00');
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

  countdownStatus.querySelector('.hi').textContent = remaining === 0 ? 'आज है हमारी शादी का दिन!' : 'शादी तक बचा हुआ समय';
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
    artInner.style.setProperty('--px', `${x * 9}px`);
    artInner.style.setProperty('--py', `${y * 9}px`);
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

const rsvpForm = document.querySelector('#rsvp-form');
const attendingSelect = document.querySelector('#attendance');
const guestCount = document.querySelector('#guest-count-wrap');
const guestSelect = document.querySelector('#guests');
const attendanceTranslation = document.querySelector('#attendance-translation');
const guestTranslation = document.querySelector('#guest-translation');
const successPanel = document.querySelector('#success-message');
const successCopy = document.querySelector('#success-copy');

attendingSelect.addEventListener('change', () => {
  const isAttending = attendingSelect.value === 'yes';
  guestCount.hidden = !isAttending;
  guestSelect.disabled = !isAttending;
  attendanceTranslation.textContent = isAttending ? 'Joyfully accepts' : 'Regretfully declines';
});

guestSelect.addEventListener('change', () => {
  guestTranslation.textContent = guestSelect.value === '1' ? 'Just me' : 'Two guests';
});

document.querySelector('#update-rsvp').addEventListener('click', () => {
  successPanel.hidden = true;
  rsvpForm.hidden = false;
  rsvpForm.querySelector('button[type="submit"]').focus();
});

rsvpForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const guestName = new FormData(rsvpForm).get('name').trim();
  const isAttending = attendingSelect.value === 'yes';
  successCopy.querySelector('#success-hi').textContent = isAttending
    ? `धन्यवाद, ${guestName}! आपका जवाब मिल गया है। आपके साथ जश्न मनाने का इंतज़ार रहेगा।`
    : `हमें बताने के लिए धन्यवाद, ${guestName}। आपकी कमी ज़रूर खलेगी।`;
  successCopy.querySelector('#success-en').textContent = isAttending
    ? `Thanks, ${guestName}! Your reply is noted. We can’t wait to celebrate with you.`
    : `Thanks for letting us know, ${guestName}. You’ll be missed, and we’ll be thinking of you.`;
  rsvpForm.hidden = true;
  successPanel.hidden = false;
  successPanel.querySelector('h3').focus();
  if (isAttending && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) tossPetals();
});

function tossPetals() {
  const colors = ['#bb7055', '#d7ae77', '#a4aa87', '#e7c2a8', '#526e58'];
  for (let index = 0; index < 38; index += 1) {
    const petal = document.createElement('span');
    const angle = (Math.PI * 2 * index) / 38;
    const distance = 90 + Math.random() * 210;
    petal.className = 'confetti-petal';
    petal.setAttribute('aria-hidden', 'true');
    petal.style.setProperty('--x', `${Math.cos(angle) * distance}px`);
    petal.style.setProperty('--y', `${Math.sin(angle) * distance - 70}px`);
    petal.style.setProperty('--spin', `${Math.random() * 720 - 360}deg`);
    petal.style.setProperty('--color', colors[index % colors.length]);
    petal.style.left = `${window.innerWidth / 2}px`;
    petal.style.top = `${window.scrollY + window.innerHeight / 2}px`;
    document.body.append(petal);
    window.setTimeout(() => petal.remove(), 1500);
  }
}
