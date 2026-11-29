const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

const sampleDrops = [
  {
    name: 'Maya, 26',
    vibe: '94% Vibe Match',
    bio: 'Vinyl collector, iced oat latte enthusiast, and always down for late-night drives with good playlists.',
    anthem: 'Midnight City — M83',
    tags: ['Late Night Drive', 'Coffee Run', 'Indie Music']
  },
  {
    name: 'Liam, 28',
    vibe: '91% Vibe Match',
    bio: 'Building indie games by day, dominating pub trivia by night. Looking for a co-op partner.',
    anthem: 'Do I Wanna Know? — Arctic Monkeys',
    tags: ['Trivia Night', 'Co-Op Gaming', 'Tacos']
  }
];

const samplePlans = [
  {
    category: 'COFFEE & BOOKS',
    title: 'Iced coffee & browsing old records',
    host: 'Maya, 26',
    time: 'Tonight • 7:00 PM',
    expires: 'Expires in 6h'
  },
  {
    category: 'CHILL / VIRTUAL',
    title: 'Mario Kart tournament or horror movie watch party',
    host: 'Liam, 28',
    time: 'Tomorrow • 8:30 PM',
    expires: 'Expires in 22h'
  }
];

const sampleChats = [
  { name: 'Maya', preview: 'That coffee spot sounds awesome! See you at 7?', timer: '41h left' },
  { name: 'Liam', preview: 'Pick your Mario Kart character, no mercy 😂', timer: '36h left' }
];

const container = document.getElementById('screen-container');
const navButtons = document.querySelectorAll('.nav-btn');

function renderDrop() {
  let html = '<h2 style="margin-bottom:12px;font-size:18px;">Today\'s Curated Drop</h2>';
  sampleDrops.forEach(function(person) {
    const tagsHtml = person.tags.map(function(t) {
      return '<span class="vibe-tag">' + t + '</span>';
    }).join('');
    html += [
      '<div class="card">',
      '<div style="display:flex;justify-content:space-between;align-items:center;">',
      '<h3 style="font-size:20px;">' + person.name + '</h3>',
      '<span style="color:#d81b7a;font-weight:800;font-size:12px;">' + person.vibe + '</span>',
      '</div>',
      '<p style="color:#9aa0b2;margin:10px 0;font-size:14px;line-height:1.45;">' + person.bio + '</p>',
      '<div style="font-size:12px;color:#4dd0e1;margin-bottom:8px;">♪ ' + person.anthem + '</div>',
      '<div>' + tagsHtml + '</div>',
      '<button class="btn-primary" onclick="this.textContent=\'♥ VIBE SENT\'">I\'M DOWN 4 THIS</button>',
      '</div>'
    ].join('');
  });
  container.innerHTML = html;
}

function renderPlans() {
  let html = '<h2 style="margin-bottom:12px;font-size:18px;">Live Down4 Board</h2>';
  samplePlans.forEach(function(plan) {
    html += [
      '<div class="card">',
      '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;">',
      '<span style="color:#4dd0e1;">' + plan.category + '</span>',
      '<span style="color:#d81b7a;">' + plan.expires + '</span>',
      '</div>',
      '<h3 style="font-size:17px;margin:8px 0;">' + plan.title + '</h3>',
      '<p style="color:#9aa0b2;font-size:13px;">Hosted by ' + plan.host + ' • ' + plan.time + '</p>',
      '<button class="btn-primary" onclick="this.textContent=\'✓ REQUESTED TO JOIN\'">JOIN THIS PLAN</button>',
      '</div>'
    ].join('');
  });
  container.innerHTML = html;
}

function renderChats() {
  let html = '<h2 style="margin-bottom:6px;font-size:18px;">Active Chats (2/3 Slots)</h2>';
  html += '<p style="color:#9aa0b2;font-size:12px;margin-bottom:14px;">Chats auto-expire after 48h to keep vibes moving.</p>';
  sampleChats.forEach(function(chat) {
    html += [
      '<div class="card" style="padding:14px;">',
      '<div style="display:flex;justify-content:space-between;">',
      '<strong>' + chat.name + '</strong>',
      '<span style="color:#4dd0e1;font-size:11px;font-weight:700;">' + chat.timer + '</span>',
      '</div>',
      '<p style="color:#9aa0b2;font-size:13px;margin-top:6px;">' + chat.preview + '</p>',
      '</div>'
    ].join('');
  });
  container.innerHTML = html;
}

function renderProfile() {
  container.innerHTML = [
    '<div class="card" style="text-align:center;">',
    '<img src="assets/down4-logo.png" alt="Down4" style="width:92px;height:92px;border-radius:20px;margin-bottom:12px;border:2px solid #d81b7a;" />',
    '<h2 style="font-size:20px;">Down4 Preview Mode</h2>',
    '<p style="color:#4dd0e1;font-size:12px;letter-spacing:1.5px;margin:4px 0 12px;">SKIP THE SWIPE</p>',
    '<p style="color:#9aa0b2;font-size:13px;line-height:1.5;">Ready for Render deployment & Supabase live sync.</p>',
    '</div>'
  ].join('');
}

navButtons.forEach(function(btn) {
  btn.addEventListener('click', function() {
    navButtons.forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
    const tab = btn.getAttribute('data-tab');
    if (tab === 'drop') renderDrop();
    if (tab === 'plans') renderPlans();
    if (tab === 'chats') renderChats();
    if (tab === 'profile') renderProfile();
  });
});

renderDrop();
