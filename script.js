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
let lastTap = 0; // For double tap detection

// Load position with bounds checking
function loadPosition() {
  const savedPosition = localStorage.getItem(POSITION_KEY);
  if (savedPosition) {
    const { x, y } = JSON.parse(savedPosition);
    // Ensure the plugin stays within viewport bounds
    const maxX = window.innerWidth - plugin.offsetWidth;
    const maxY = window.innerHeight - plugin.offsetHeight;
    plugin.style.left = `${Math.min(Math.max(0, x), maxX)}px`;
    plugin.style.top = `${Math.min(Math.max(0, y), maxY)}px`;
  } else {
    // Default position for new installations
    plugin.style.right = '20px';
    plugin.style.top = '20px';
  }
}

// Initialize position
loadPosition();

// Enhanced touch event handling
function handleTouchStart(e) {
  if (e.target !== toggleButton) return;
  
  const currentTime = new Date().getTime();
  const tapLength = currentTime - lastTap;
  
  if (tapLength < 300 && tapLength > 0) {
    // Double tap detected
    e.preventDefault();
    toggleContent(e);
    return;
  }
  
  lastTap = currentTime;
  
  isDragging = true;
  const touch = e.touches[0];
  const rect = plugin.getBoundingClientRect();
  
  dragOffset.x = touch.clientX - rect.left;
  dragOffset.y = touch.clientY - rect.top;
  
  e.preventDefault();
}

function handleTouchMove(e) {
  if (!isDragging) return;
  
  const touch = e.touches[0];
  
  // Calculate new position
  let x = touch.clientX - dragOffset.x;
  let y = touch.clientY - dragOffset.y;
  
  // Bound checking
  const maxX = window.innerWidth - plugin.offsetWidth;
  const maxY = window.innerHeight - plugin.offsetHeight;
  
  x = Math.min(Math.max(0, x), maxX);
  y = Math.min(Math.max(0, y), maxY);
  
  plugin.style.left = `${x}px`;
  plugin.style.top = `${y}px`;
  
  localStorage.setItem(POSITION_KEY, JSON.stringify({ x, y }));
  e.preventDefault();
}

// Event Listeners
toggleButton.addEventListener('touchstart', handleTouchStart, { passive: false });
document.addEventListener('touchmove', handleTouchMove, { passive: false });
document.addEventListener('touchend', () => isDragging = false);

// Keep existing mouse event listeners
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
  
  e.preventDefault();
}
toggleButton.addEventListener('mousedown', startDragging);
document.addEventListener('mousemove', function(e) {
  if (!isDragging) return;
  
  let clientX, clientY;
  if (e.type === 'mousemove') {
    clientX = e.clientX;
    clientY = e.clientY;
  } else if (e.type === 'touchmove') {
    clientX = e.touches[0].clientX;
    clientY = e.touches[0].clientY;
  }
  
  const x = clientX - dragOffset.x;
  const y = clientY - dragOffset.y;
  
  plugin.style.left = `${x}px`;
  plugin.style.top = `${y}px`;
  
  localStorage.setItem(POSITION_KEY, JSON.stringify({ x, y }));
  e.preventDefault();
});
document.addEventListener('mouseup', function() {
  isDragging = false;
});
toggleButton.addEventListener('click', function(e) {
  if (isDragging) return;
  content.classList.toggle('hidden');
  e.stopPropagation();
});
addUrlBtn.addEventListener('click', function() {
  const url = urlInput.value.trim();
  if (url && !watchUrls.includes(url)) {
    watchUrls.push(url);
    saveWatchUrls();
    urlInput.value = '';
  }
});

// Handle window resize
window.addEventListener('resize', loadPosition);

// Rest of the existing functions
function loadWatchUrls() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function saveWatchUrls() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(watchUrls));
  renderUrlList();
}

function toggleContent(e) {
  if (isDragging) return;
  content.classList.toggle('hidden');
  e.stopPropagation();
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

// Close content when clicking outside
document.addEventListener('click', (e) => {
  if (!plugin.contains(e.target)) {
    content.classList.add('hidden');
  }
});

// Handle touch events outside plugin
document.addEventListener('touchstart', (e) => {
  if (!plugin.contains(e.target)) {
    content.classList.add('hidden');
  }
}, { passive: true });

// Check periodically for matches
setInterval(checkPage, 1000);

// Initial check
checkPage();