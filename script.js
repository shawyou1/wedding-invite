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
