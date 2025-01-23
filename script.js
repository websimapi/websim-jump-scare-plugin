// Constants
const STORAGE_KEY = 'jumpscarePlugin';
const POSITION_KEY = 'jumpscarePosition';
const JUMPSCARE_URLS = [
  'https://i.imgur.com/scary1.jpg',
  'https://i.imgur.com/scary2.jpg',
  'https://i.imgur.com/scary3.jpg'
];

// DOM Elements
const plugin = document.getElementById('jumpscarePlugin');
const toggleButton = document.getElementById('toggleButton');
const content = document.getElementById('pluginContent');
const urlInput = document.getElementById('urlInput');
const addUrlBtn = document.getElementById('addUrl');
const urlList = document.getElementById('urlList');
const jumpscareContainer = document.getElementById('jumpscareContainer');

// State
let watchUrls = loadWatchUrls();
let isDragging = false;
let dragOffset = { x: 0, y: 0 };
let touchStartTime = 0;
let touchStartPosition = { x: 0, y: 0 };

// Load position
const savedPosition = localStorage.getItem(POSITION_KEY);
if (savedPosition) {
  const { x, y } = JSON.parse(savedPosition);
  plugin.style.left = `${x}px`;
  plugin.style.top = `${y}px`;
}

// Event Listeners
toggleButton.addEventListener('mousedown', startDragging);
document.addEventListener('mousemove', drag);
document.addEventListener('mouseup', stopDragging);
toggleButton.addEventListener('click', toggleContent);
addUrlBtn.addEventListener('click', addUrl);

// Touch events for mobile
toggleButton.addEventListener('touchstart', handleTouchStart, { passive: false });
document.addEventListener('touchmove', handleTouchMove, { passive: false });
document.addEventListener('touchend', handleTouchEnd);

// Functions
function loadWatchUrls() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function saveWatchUrls() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(watchUrls));
  renderUrlList();
}

function handleTouchStart(e) {
  e.preventDefault();
  touchStartTime = Date.now();
  touchStartPosition = {
    x: e.touches[0].clientX,
    y: e.touches[0].clientY
  };
  startDragging(e);
}

function handleTouchMove(e) {
  e.preventDefault();
  drag(e);
}

function handleTouchEnd(e) {
  const touchEndTime = Date.now();
  const touchDuration = touchEndTime - touchStartTime;
  const touchEndPosition = {
    x: e.changedTouches[0].clientX,
    y: e.changedTouches[0].clientY
  };
  
  const distance = Math.hypot(
    touchEndPosition.x - touchStartPosition.x,
    touchEndPosition.y - touchStartPosition.y
  );

  // If the touch was short and didn't move much, consider it a tap
  if (touchDuration < 200 && distance < 10) {
    toggleContent(e);
  }
  
  stopDragging();
}

function startDragging(e) {
  if (e.target !== toggleButton) return;
  isDragging = true;
  const rect = plugin.getBoundingClientRect();
  
  if (e.type === 'mousedown') {
    dragOffset.x = e.clientX - rect.left;
    dragOffset.y = e.clientY - rect.top;
  } else if (e.type === 'touchstart') {
    dragOffset.x = e.touches[0].clientX - rect.left;
    dragOffset.y = e.touches[0].clientY - rect.top;
  }
}

function drag(e) {
  if (!isDragging) return;
  
  let clientX, clientY;
  if (e.type === 'mousemove') {
    clientX = e.clientX;
    clientY = e.clientY;
  } else if (e.type === 'touchmove') {
    clientX = e.touches[0].clientX;
    clientY = e.touches[0].clientY;
  }
  
  const x = Math.min(Math.max(0, clientX - dragOffset.x), window.innerWidth - 40);
  const y = Math.min(Math.max(0, clientY - dragOffset.y), window.innerHeight - 40);
  
  plugin.style.left = `${x}px`;
  plugin.style.top = `${y}px`;
  
  localStorage.setItem(POSITION_KEY, JSON.stringify({ x, y }));
  e.preventDefault();
}

function stopDragging() {
  isDragging = false;
}

function toggleContent(e) {
  if (isDragging) return;
  content.classList.toggle('hidden');
  e.stopPropagation();
}

function addUrl() {
  const url = urlInput.value.trim();
  if (url && !watchUrls.includes(url)) {
    watchUrls.push(url);
    saveWatchUrls();
    urlInput.value = '';
  }
}

function removeUrl(url) {
  watchUrls = watchUrls.filter(u => u !== url);
  saveWatchUrls();
}

function renderUrlList() {
  urlList.innerHTML = '';
  watchUrls.forEach(url => {
    const li = document.createElement('li');
    li.innerHTML = `
      <span>${url}</span>
      <button class="delete-btn" onclick="removeUrl('${url}')">×</button>
    `;
    urlList.appendChild(li);
  });
}

function triggerJumpscare() {
  const imgId = 'jumpscareImg';
  const container = document.getElementById('jumpscareContainer');
  
  // Create placeholder image
  const img = document.createElement('img');
  img.id = imgId;
  img.alt = 'BOO!';
  container.appendChild(img);
  
  // Randomly select a jumpscare URL
  const jumpscareUrl = JUMPSCARE_URLS[Math.floor(Math.random() * JUMPSCARE_URLS.length)];
  
  // Set the source and show the image
  img.onload = () => {
    container.style.display = 'flex';
    setTimeout(() => {
      container.style.display = 'none';
      img.remove();
    }, 1000);
  };
  img.src = jumpscareUrl;
}

// Check current page and iframes
function checkPage() {
  const currentUrl = window.location.href;
  if (watchUrls.some(url => currentUrl.includes(url))) {
    triggerJumpscare();
  }
  
  // Check iframes
  const iframes = document.querySelectorAll('iframe');
  iframes.forEach(iframe => {
    try {
      const iframeUrl = iframe.src;
      if (watchUrls.some(url => iframeUrl.includes(url))) {
        triggerJumpscare();
      }
    } catch (e) {
      // Handle cross-origin iframe errors silently
    }
  });
}

// Initialize
renderUrlList();
document.addEventListener('click', (e) => {
  if (!plugin.contains(e.target)) {
    content.classList.add('hidden');
  }
});

// Check periodically for matches
setInterval(checkPage, 1000);

// Initial check
checkPage();