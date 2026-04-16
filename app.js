// ── Login Logic ──
function showPhoneLogin() {
  document.getElementById('login-phone-card').classList.remove('hidden');
  document.getElementById('login-otp-card').classList.add('hidden');
  document.getElementById('login-email-card').classList.add('hidden');
}

function showEmailLogin() {
  document.getElementById('login-email-card').classList.remove('hidden');
  document.getElementById('login-phone-card').classList.add('hidden');
  document.getElementById('login-otp-card').classList.add('hidden');
}

function getOTP() {
  const phone = document.getElementById('phone-input').value.trim();
  const err = document.getElementById('phone-error');
  if (!/^\d{10}$/.test(phone)) { err.classList.remove('hidden'); return; }
  err.classList.add('hidden');
  document.getElementById('otp-phone-display').textContent = phone;
  document.getElementById('login-phone-card').classList.add('hidden');
  document.getElementById('login-otp-card').classList.remove('hidden');
  document.getElementById('otp1').focus();
}

function verifyOTP() {
  const otp = ['otp1','otp2','otp3','otp4'].map(id => document.getElementById(id).value).join('');
  const err = document.getElementById('otp-error');
  if (otp !== '1234') { err.classList.remove('hidden'); return; }
  err.classList.add('hidden');
  launchApp();
}

function loginEmail() {
  const email = document.getElementById('email-input').value.trim();
  const pass  = document.getElementById('pass-input').value;
  const err   = document.getElementById('email-error');
  if (email !== 'user@netpaysense.com' || pass !== 'demo123') {
    err.classList.remove('hidden'); return;
  }
  err.classList.add('hidden');
  launchApp();
}

function launchApp() {
  document.getElementById('login-page').classList.add('hidden');
  document.getElementById('app-header').classList.remove('hidden');
  document.getElementById('dashboard-panel').classList.remove('hidden');
  document.getElementById('bottom-nav').classList.remove('hidden');
  
  sessionStorage.setItem('nps_logged_in', '1');
}

function goToLocationChecker() {
  document.getElementById('dashboard-panel').classList.add('hidden');
  document.getElementById('app-main').classList.remove('hidden');
}

function getMyLocation() {
  const btn = document.getElementById('geo-btn');
  btn.textContent = '⏳ Fetching location...';
  btn.disabled = true;

  if (!navigator.geolocation) {
    useLiveLocation(12.9716, 77.5946, 'Bengaluru');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async pos => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      let name = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
        const data = await res.json();
        const a = data.address;
        const area = a.suburb || a.neighbourhood || a.village || a.town || a.city || a.county || '';
        const city = a.city || a.town || a.state_district || '';
        name = area ? (city && city !== area ? `${area}, ${city}` : area) : name;
      } catch {}
      useLiveLocation(lat, lng, name);
    },
    () => useLiveLocation(12.9716, 77.5946, 'Bengaluru')
  );
}

function useLiveLocation(lat, lng, name) {
  const btn = document.getElementById('geo-btn');
  btn.textContent = '📍 Get My Location';
  btn.disabled = false;

  // Switch to main app flow
  document.getElementById('dashboard-panel').classList.add('hidden');
  document.getElementById('app-main').classList.remove('hidden');

  // Set input and run check with real coords
  document.getElementById('loc-input').value = name;
  runCheckWithCoords(name, lat, lng);
}

function runCheckWithCoords(name, lat, lng) {
  const btn = document.getElementById('check-btn');
  btn.textContent = 'Checking…';
  btn.disabled = true;

  goStep(2);
  runAnalyzingWithCoords(name, lat, lng, btn);
}

function runAnalyzingWithCoords(name, lat, lng, btn) {
  const steps = ['a1','a2','a3','a4'];
  const delays = [600, 1200, 1900, 2600];
  steps.forEach((id, i) => {
    setTimeout(() => document.getElementById(id).classList.add('done'), delays[i]);
  });

  setTimeout(() => {
    currentSig = SIGNALS[hash(name + 'sig') % SIGNALS.length];
    
    currentLat = lat;
    currentLng = lng;

    document.getElementById('loc-name').textContent = name;
    document.getElementById('loc-coords').textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    populateSignal(currentSig);
    populateRecs(currentSig.tier);
    populateNetworkComparison(currentSig);
    saveRecent(name, { lat, lng }, currentSig);

    btn.textContent = 'Check';
    btn.disabled = false;
    goStep(3);
  }, 3200);
}

// OTP box auto-advance
document.addEventListener('DOMContentLoaded', () => {
  ['otp1','otp2','otp3','otp4'].forEach((id, i, arr) => {
    const el = document.getElementById(id);
    el.addEventListener('input', () => {
      if (el.value && i < arr.length - 1) document.getElementById(arr[i+1]).focus();
    });
  });

  // Auto-login if session exists
  if (sessionStorage.getItem('nps_logged_in')) launchApp();
});

// ── App Logic ──
const COORDS = [
  { lat: 12.9716, lng: 77.6079 }, { lat: 12.9352, lng: 77.6245 },
  { lat: 13.0827, lng: 80.2707 }, { lat: 19.0760, lng: 72.8777 },
  { lat: 28.6139, lng: 77.2090 }, { lat: 17.3850, lng: 78.4867 },
  { lat: 22.5726, lng: 88.3639 }, { lat: 12.2958, lng: 76.6394 },
  { lat: 15.3173, lng: 75.7139 }, { lat: 26.9124, lng: 75.7873 },
];

const SIGNALS = [
  { dbm: -58,  type: '5G', label: 'Excellent Signal', tier: 'good', bars: 5, upi: 'High – 96%',   badge: 'Low Risk'    },
  { dbm: -65,  type: '5G', label: 'Excellent Signal', tier: 'good', bars: 5, upi: 'High – 91%',   badge: 'Low Risk'    },
  { dbm: -72,  type: '4G', label: 'Good Signal',      tier: 'good', bars: 4, upi: 'High – 84%',   badge: 'Low Risk'    },
  { dbm: -80,  type: '4G', label: 'Good Signal',      tier: 'good', bars: 3, upi: 'Medium – 72%', badge: 'Low Risk'    },
  { dbm: -88,  type: '4G', label: 'Moderate Signal',  tier: 'mid',  bars: 3, upi: 'Medium – 61%', badge: 'Medium Risk' },
  { dbm: -95,  type: '3G', label: 'Moderate Signal',  tier: 'mid',  bars: 2, upi: 'Medium – 48%', badge: 'Medium Risk' },
  { dbm: -102, type: '4G', label: 'Poor Signal',      tier: 'poor', bars: 1, upi: 'Low – 32%',    badge: 'High Risk'   },
  { dbm: -110, type: '4G', label: 'Poor Signal',      tier: 'poor', bars: 1, upi: 'Low – 28%',    badge: 'High Risk'   },
  { dbm: -115, type: '2G', label: 'Very Poor Signal', tier: 'poor', bars: 1, upi: 'Low – 14%',    badge: 'High Risk'   },
];

const RECS = {
  good: [
    { icon: '📱', text: '<strong>Use Airtel / Jio</strong> — network is stable and fast' },
    { icon: '✅', text: '<strong>Safe to proceed</strong> with UPI payments now' },
    { icon: '⚡', text: '<strong>Fast transactions</strong> expected under 5 seconds' },
    { icon: '🔒', text: '<strong>Low risk</strong> of payment failure or timeout' },
  ],
  mid: [
    { icon: '🔄', text: '<strong>Switch to Jio</strong> for better network stability' },
    { icon: '⏱️', text: '<strong>Wait 10–15 minutes</strong> and retry the payment' },
    { icon: '💵', text: '<strong>Carry Cash as Backup</strong> in case payment fails' },
  ],
  poor: [
    { icon: '🔄', text: '<strong>Switch to Vi / BSNL</strong> for better coverage here' },
    { icon: '⏱️', text: '<strong>Wait 10–15 minutes</strong> and retry the payment' },
    { icon: '💵', text: '<strong>Carry Cash as Backup</strong> — payments likely to fail' },
  ],
};

let currentSig = null;
let recents = JSON.parse(localStorage.getItem('nps_recents') || '[]');

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

function runCheck() {
  const raw = document.getElementById('loc-input').value.trim();
  if (!raw) { shake(document.getElementById('loc-input')); return; }

  const btn = document.getElementById('check-btn');
  btn.textContent = 'Checking…';
  btn.disabled = true;

  // Go to analyzing screen
  goStep(2);
  runAnalyzing(raw, btn);
}

function runAnalyzing(raw, btn) {
  const steps = ['a1','a2','a3','a4'];
  const delays = [600, 1200, 1900, 2600];

  steps.forEach((id, i) => {
    setTimeout(() => {
      document.getElementById(id).classList.add('done');
    }, delays[i]);
  });

  setTimeout(() => {
    const h = hash(raw);
    const coords = COORDS[h % COORDS.length];
    currentSig = SIGNALS[hash(raw + 'sig') % SIGNALS.length];
    
    currentLat = coords.lat;
    currentLng = coords.lng;

    // Populate results
    document.getElementById('loc-name').textContent = raw;
    document.getElementById('loc-coords').textContent = `${coords.lat}, ${coords.lng}`;
    populateSignal(currentSig);
    populateRecs(currentSig.tier);
    populateNetworkComparison(currentSig);

    // Save to recents
    saveRecent(raw, coords, currentSig);

    btn.textContent = 'Check';
    btn.disabled = false;

    goStep(3);
  }, 3200);
}

function populateSignal(sig) {
  const qEl = document.getElementById('sig-quality');
  qEl.textContent = sig.label;
  qEl.className = `signal-quality ${sig.tier}`;
  document.getElementById('sig-dbm').textContent = `${sig.dbm} dBm (${sig.type})`;

  const upiVal = document.getElementById('upi-value');
  upiVal.textContent = sig.upi;
  upiVal.className = `upi-value ${sig.tier}`;

  const upiWrap = document.getElementById('upi-icon-wrap');
  upiWrap.className = `upi-icon-wrap ${sig.tier}`;
  document.getElementById('upi-icon').textContent = sig.tier === 'good' ? '✅' : sig.tier === 'mid' ? '⚠️' : '🚨';

  const badge = document.getElementById('upi-badge');
  badge.textContent = sig.badge;
  badge.className = `upi-badge ${sig.tier}`;
}

function populateRecs(tier) {
  const list = document.getElementById('rec-list');
  list.innerHTML = '';
  RECS[tier].forEach(r => {
    const li = document.createElement('li');
    li.innerHTML = `<div class="rec-icon-box">${r.icon}</div><span>${r.text}</span>`;
    list.appendChild(li);
  });
}

function saveRecent(name, coords, sig) {
  // Remove duplicate
  recents = recents.filter(r => r.name.toLowerCase() !== name.toLowerCase());
  recents.unshift({ name, lat: coords.lat, lng: coords.lng, tier: sig.tier, badge: sig.badge });
  if (recents.length > 5) recents = recents.slice(0, 5);
  localStorage.setItem('nps_recents', JSON.stringify(recents));
  renderRecents();
}

function renderRecents() {
  const section = document.getElementById('recents-section');
  const list = document.getElementById('recents-list');
  if (recents.length === 0) { section.classList.add('hidden'); return; }
  section.classList.remove('hidden');
  list.innerHTML = '';
  recents.forEach(r => {
    const div = document.createElement('div');
    div.className = 'recent-item fade-in';
    div.innerHTML = `
      <div class="recent-left">
        <span class="recent-icon">📍</span>
        <div>
          <p class="recent-name">${r.name}</p>
          <p class="recent-coords">${r.lat}, ${r.lng}</p>
        </div>
      </div>
      <span class="recent-badge ${r.tier}">${r.badge}</span>`;
    div.onclick = () => {
      document.getElementById('loc-input').value = r.name;
      runCheck();
    };
    list.appendChild(div);
  });
}

function goStep(step) {
  document.querySelectorAll('.step-panel').forEach(p => p.classList.add('hidden'));
  const panel = document.getElementById(`panel-${step}`);
  panel.classList.remove('hidden');
  panel.classList.add('fade-in');

  if (step === 2) resetAnalyzingSteps();
  if (step === 3 && currentSig) animateBars(currentSig.bars, currentSig.tier);

  document.querySelector('.main').scrollTop = 0;
}

function resetAnalyzingSteps() {
  ['a1','a2','a3','a4'].forEach(id => document.getElementById(id).classList.remove('done'));
}

function animateBars(count, tier) {
  const cols = document.querySelectorAll('.bar-col');
  cols.forEach(col => { col.className = 'bar-col'; });
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      cols.forEach((col, i) => {
        if (i < count) setTimeout(() => col.classList.add('lit', tier), i * 100);
      });
    });
  });
}

function submitFeedback(choice) {
  document.getElementById('feedback-btns').classList.add('hidden');
  document.getElementById('back-from-5').classList.add('hidden');
  const thanks = document.getElementById('feedback-thanks');
  thanks.classList.remove('hidden');
  document.getElementById('thanks-text').textContent = choice === 'yes'
    ? '🎉 Great! Glad the payment went through successfully.'
    : '🙏 Sorry to hear that. Try switching your SIM or moving to a better signal area.';
}

function resetApp() {
  document.getElementById('loc-input').value = '';
  document.getElementById('feedback-btns').classList.remove('hidden');
  document.getElementById('feedback-thanks').classList.add('hidden');
  document.getElementById('back-from-5').classList.remove('hidden');
  currentSig = null;
  goStep(1);
}

function reveal(id) {
  const el = document.getElementById(id);
  el.classList.remove('hidden');
  void el.offsetWidth;
  el.classList.add('fade-in');
}

function shake(el) {
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = 'shake 0.35s ease';
  el.addEventListener('animationend', () => el.style.animation = '', { once: true });
}

document.getElementById('loc-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') runCheck();
});

// Load recents on start
renderRecents();

// ── New Features: AI Assistant & Multi-Network ──

function populateNetworkComparison(sig) {
  const list = document.getElementById('dynamic-network-list');
  const btn = document.getElementById('dynamic-switch-btn');
  if (!list || !btn) return;
  
  let html = '';
  
  // Dynamic recommendations based on current signal
  if (sig.tier === 'good' && sig.type === '5G') {
    html += `
      <div class="net-item best">
        <div class="net-item-left"><span class="net-icon">📡</span><div><span class="net-name">WiFi</span><span class="net-badge safe">98% Success</span></div></div><span class="net-status check">✅</span>
      </div>
      <div class="net-item">
        <div class="net-item-left"><span class="net-icon">5G</span><div><span class="net-name">5G (Current)</span><span class="net-badge safe">96% Success</span></div></div><span class="net-status check">✅</span>
      </div>
      <div class="net-item">
        <div class="net-item-left"><span class="net-icon">4G</span><div><span class="net-name">4G</span><span class="net-badge safe">85% Success</span></div></div><span class="net-status alert">⚠️</span>
      </div>`;
      btn.textContent = 'Switch to WiFi (Best) 🚀';
      btn.style.background = '#16a34a';
      btn.onclick = () => switchNetwork('WiFi', 'Good');
  } else if (sig.tier === 'mid') {
    html += `
      <div class="net-item best">
        <div class="net-item-left"><span class="net-icon">📡</span><div><span class="net-name">WiFi</span><span class="net-badge safe">95% Success</span></div></div><span class="net-status check">✅</span>
      </div>
      <div class="net-item">
        <div class="net-item-left"><span class="net-icon">${sig.type}</span><div><span class="net-name">${sig.type} (Current)</span><span class="net-badge risky">61% Success</span></div></div><span class="net-status alert">⚠️</span>
      </div>
      <div class="net-item">
        <div class="net-item-left"><span class="net-icon">📱</span><div><span class="net-name">Hotspot</span><span class="net-badge poor">40% Success</span></div></div><span class="net-status cross">❌</span>
      </div>`;
      btn.textContent = 'Switch to WiFi (Best) 🚀';
      btn.style.background = '#16a34a';
      btn.onclick = () => switchNetwork('WiFi', 'Good');
  } else {
     // Poor
     html += `
      <div class="net-item best">
        <div class="net-item-left"><span class="net-icon">5G</span><div><span class="net-name">5G</span><span class="net-badge safe">86% Success</span></div></div><span class="net-status check">✅</span>
      </div>
      <div class="net-item">
        <div class="net-item-left"><span class="net-icon">📡</span><div><span class="net-name">WiFi</span><span class="net-badge safe">81% Success</span></div></div><span class="net-status check">✅</span>
      </div>
      <div class="net-item">
        <div class="net-item-left"><span class="net-icon">${sig.type}</span><div><span class="net-name">${sig.type} (Current)</span><span class="net-badge poor">30% Success</span></div></div><span class="net-status cross">❌</span>
      </div>`;
      btn.textContent = 'Switch to 5G (Best) 🚀';
      btn.style.background = '#16a34a';
      btn.onclick = () => switchNetwork('5G', 'Good');
  }
  
  list.innerHTML = html;
}

function switchNetwork(netName = 'WiFi', status = 'Good') {
  const btn = document.querySelector('.switch-net-btn');
  btn.textContent = 'Switching...';
  btn.disabled = true;
  
  setTimeout(() => {
    btn.textContent = `Switched to ${netName} ✅`;
    btn.style.background = '#059669';
    // Simulate updating the dashboard main signal view
    document.getElementById('sig-quality').textContent = 'Excellent Signal';
    document.getElementById('sig-quality').className = 'signal-quality good';
    document.getElementById('sig-dbm').textContent = `-55 dBm (${netName})`;
    
    document.getElementById('upi-value').textContent = 'High - 92%';
    document.getElementById('upi-value').className = 'upi-value good';
    
    document.getElementById('upi-icon-wrap').className = 'upi-icon-wrap good';
    document.getElementById('upi-icon').textContent = '✅';
    
    document.getElementById('upi-badge').className = 'upi-badge good';
    document.getElementById('upi-badge').textContent = 'Low Risk';
    
    animateBars(5, 'good');
  }, 1200);
}

function openAiPanel() {
  document.getElementById('ai-panel').classList.remove('hidden');
}

function closeAiPanel() {
  document.getElementById('ai-panel').classList.add('hidden');
}

function submitAiText() {
  const input = document.getElementById('ai-text-in');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  sendAiMsg(text, true);
}

function sendAiMsg(text, fromInput = false) {
  const body = document.getElementById('ai-chat-body');
  
  // Create user message
  const userMsg = document.createElement('div');
  userMsg.className = 'ai-msg user fade-in';
  userMsg.textContent = text;
  body.appendChild(userMsg);
  
  // Scroll to bottom
  body.scrollTop = body.scrollHeight;

  // Add typing indicator or response
  setTimeout(() => {
    const aiMsg = document.createElement('div');
    aiMsg.className = 'ai-msg ai fade-in';
    
    // Generate simple canned AI responses based on keywords
    const lower = text.toLowerCase();
    if (lower.includes('fail')) {
      aiMsg.innerHTML = "Your payment likely failed due to a sudden drop in 4G signal (Latency spiked to 300ms). Switching to <b>WiFi</b> or moving to an open area will resolve this.";
    } else if (lower.includes('now') || lower.includes('can i')) {
      aiMsg.innerHTML = "Currently, your risk is <b>Moderate (67%)</b> on 4G. It's safer to switch to WiFi first, or you can try again if the signal bars turn green.";
    } else {
      aiMsg.innerHTML = "I am an AI Smart Advisor. To improve your payment success, try connecting to a stable WiFi network or toggling Airplane mode.";
    }
    
    body.appendChild(aiMsg);
    body.scrollTop = body.scrollHeight;
  }, 1000);
}

function switchDashboardTab(tabId, el) {
  // Ensure we are viewing the dashboard container, not the location checker flow
  document.getElementById('app-main').classList.add('hidden');
  document.getElementById('dashboard-panel').classList.remove('hidden');
  
  // Hide all dash tabs
  document.getElementById('dash-content').classList.add('hidden');
  document.getElementById('dash-analytics').classList.add('hidden');
  document.getElementById('dash-map').classList.add('hidden');
  
  const target = document.getElementById(tabId);
  if(target) {
    target.classList.remove('hidden');
    target.classList.add('fade-in');
  }
  
  if (tabId === 'dash-map') {
      setTimeout(() => initMap(), 50);
  }
  
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if(el) el.classList.add('active');
}

let map = null;
let mapMarker = null;
let betterNetworkCircle = null;
let currentLat = 12.9716;
let currentLng = 77.5946;

function initMap() {
  const renderMapElements = () => {
    if (!map) {
      // Initialize exactly on dash-map
      map = L.map('real-map').setView([currentLat, currentLng], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
      }).addTo(map);

      // Marker for current location
      mapMarker = L.marker([currentLat, currentLng]).addTo(map)
          .bindPopup('<b>You are here</b>', { closeOnClick: false, autoClose: false }).openPopup();

      // Circle for better network 50m away
      betterNetworkCircle = L.circle([currentLat + 0.001, currentLng + 0.0015], {
          color: '#22c55e',
          fillColor: '#22c55e',
          fillOpacity: 0.2,
          radius: 100
      }).addTo(map).bindPopup('Better Network Zone');
    } else {
      map.invalidateSize();
      map.flyTo([currentLat, currentLng], 16, { duration: 1 });
      mapMarker.setLatLng([currentLat, currentLng]).openPopup();
      betterNetworkCircle.setLatLng([currentLat + 0.001, currentLng + 0.0015]);
    }
  };

  // Render immediately with existing cached coords
  renderMapElements();

  // Instantly attempt to fetch extreme real-time accurate coordinates
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      pos => {
        currentLat = pos.coords.latitude;
        currentLng = pos.coords.longitude;
        // Fly over to the exact GPS coordinates live!
        renderMapElements(); 
      },
      (err) => console.log('Live location err:', err),
      { enableHighAccuracy: true, timeout: 5000 }
    );
  }
}

