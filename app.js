const SUPABASE_URL = 'https://kidnwdpvwxziwqhdcwwb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_0I0tUZqGK1OdXujCUye3HQ_XXHEzcNn';

function extractYouTubeId(url) {
  if (!url) return '';
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : '';
}

const sampleDrops = [
  {
    name: 'Maya, 26',
    vibe: '94% Vibe Match',
    photo: 'https://unsplash.com',
    anthem: 'Midnight City — M83',
    youtubeUrl: 'https://youtube.com',
    tags: ['Late Night Drive', 'Coffee Run', 'Indie Music']
  },
  {
    name: 'Liam, 28',
    vibe: '91% Vibe Match',
    photo: 'https://unsplash.com',
    anthem: 'Do I Wanna Know? — Arctic Monkeys',
    youtubeUrl: 'https://youtube.com',
    tags: ['Trivia Night', 'Co-Op Gaming', 'Tacos']
  }
];

const myVibeProfile = {
  name: 'Heidi',
  anthem: 'My Custom Anthem',
  youtubeUrl: 'https://youtube.com'
};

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

let playingIdx = -1;

function toggleAnthem(idx) {
  playingIdx = playingIdx === idx ? -1 : idx;
  renderDrop();
}
const container = document.getElementById('screen-container');
const navButtons = document.querySelectorAll('.nav-btn');

function renderDrop() {
  let html = '<h2 style="text-align:center;margin-bottom:16px;font-size:21px;font-weight:800;">Today\'s Curated Drop</h2>';
  sampleDrops.forEach(function(person, idx) {
    const isPlaying = playingIdx === idx;
    const ytId = extractYouTubeId(person.youtubeUrl);
    const icon = isPlaying ? '❚❚' : '▶';
    const tagsHtml = person.tags.map(function(t) {
      return '<span class="vibe-tag">' + t + '</span>';
    }).join('');

    let playerHtml = '';
    if (isPlaying && ytId) {
      const embedSrc = 'https://youtube.com' + ytId + '?autoplay=1';
      playerHtml = [
        '<div style="margin:10px 0;border-radius:14px;overflow:hidden;border:1px solid #4dd0e1;">',
        '<iframe width="100%" height="84" src="' + embedSrc + '" frameborder="0" allow="autoplay; encrypted-media"></iframe>',
        '</div>'
      ].join('');
    }

    html += [
      '<div class="drop-card" style="background-image:url(\'' + person.photo + '\');">',
      '<div class="drop-overlay">',
      '<div style="display:flex;justify-content:space-between;align-items:center;">',
      '<h3 style="font-size:26px;font-weight:800;">' + person.name + '</h3>',
      '<span class="match-badge">' + person.vibe + '</span>',
      '</div>',
      '<div class="anthem-bar" style="cursor:pointer;" onclick="toggleAnthem(' + idx + ')">',
      '<div class="anthem-fill" style="width:' + (isPlaying ? '100%' : '62%') + ';"></div>',
      '<span class="anthem-text">' + icon + ' &nbsp;♪ ' + person.anthem + '</span>',
      '</div>',
      playerHtml,
      '<div>' + tagsHtml + '</div>',
      '<button class="btn-glow" onclick="this.textContent=\'♥ VIBE SENT\'">I\'M DOWN 4 THIS</button>',
      '</div></div>'
    ].join('');
  });
  container.innerHTML = html;
}

function openPlanDrawer() {
  document.getElementById('plan-drawer-backdrop').classList.add('open');
}

function closePlanDrawer() {
  document.getElementById('plan-drawer-backdrop').classList.remove('open');
}

function submitNewPlan() {
  const cat = document.getElementById('plan-cat').value;
  const title = document.getElementById('plan-title').value.trim();
  const time = document.getElementById('plan-time').value.trim() || 'Tonight • 8:00 PM';
  if (!title) return;
  samplePlans.unshift({
    category: cat,
    title: title,
    host: 'You',
    time: time,
    expires: 'Expires in 24h'
  });
  closePlanDrawer();
  renderPlans();
}

function renderPlans() {
  let html = [
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">',
    '<h2 style="font-size:20px;">Live Down4 Board</h2>',
    '<button onclick="openPlanDrawer()" style="background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:7px 14px;border-radius:999px;font-weight:800;font-size:12px;cursor:pointer;">+ POST PLAN</button>',
    '</div>'
  ].join('');

  samplePlans.forEach(function(plan) {
    html += [
      '<div class="card">',
      '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;">',
      '<span style="color:#4dd0e1;">' + plan.category + '</span>',
      '<span style="color:#ff1e8a;">' + plan.expires + '</span>',
      '</div>',
      '<h3 style="font-size:17px;margin:8px 0;">' + plan.title + '</h3>',
      '<p style="color:#9aa0b2;font-size:13px;">Hosted by ' + plan.host + ' • ' + plan.time + '</p>',
      '<button class="btn-glow" onclick="this.textContent=\'✓ REQUESTED TO JOIN\'">JOIN THIS PLAN</button>',
      '</div>'
    ].join('');
  });

  html += [
    '<div id="plan-drawer-backdrop" class="drawer-backdrop" onclick="if(event.target===this)closePlanDrawer()">',
    '<div class="plan-drawer">',
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">',
    '<h3 style="font-size:18px;">Post What You\'re Down 4</h3>',
    '<button onclick="closePlanDrawer()" style="background:none;border:none;color:#9aa0b2;font-size:18px;cursor:pointer;">✕</button>',
    '</div>',
    '<select id="plan-cat" class="neon-input">',
    '<option value="LATE NIGHT DRIVE">Late Night Drive</option>',
    '<option value="COFFEE & BOOKS">Coffee & Books</option>',
    '<option value="CO-OP GAMING">Co-Op Gaming</option>',
    '<option value="LIVE MUSIC / TRIVIA">Live Music / Trivia</option>',
    '</select>',
    '<input id="plan-title" class="neon-input" placeholder="e.g., Grabbing iced coffee & vinyl hunting" />',
    '<input id="plan-time" class="neon-input" placeholder="When? (e.g., Tonight • 7:30 PM)" />',
    '<button class="btn-glow" onclick="submitNewPlan()">DROP ON BOARD</button>',
    '</div></div>'
  ].join('');

  container.innerHTML = html;
}

function renderChats() {
  let html = '<h2 style="margin-bottom:6px;font-size:20px;">Active Chats (2/3 Slots)</h2>';
  html += '<p style="color:#9aa0b2;font-size:12px;margin-bottom:14px;">Chats auto-expire after 48h to keep vibes moving.</p>';
  sampleChats.forEach(function(chat) {
    html += [
      '<div class="card" style="padding:16px;">',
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

function saveMyAnthem() {
  const titleInput = document.getElementById('my-song-title').value.trim();
  const urlInput = document.getElementById('my-song-url').value.trim();
  if (titleInput) myVibeProfile.anthem = titleInput;
  if (urlInput) myVibeProfile.youtubeUrl = urlInput;
  renderProfile();
}

function renderProfile() {
  const ytId = extractYouTubeId(myVibeProfile.youtubeUrl);
  const previewPlayer = ytId
    ? '<div style="margin-top:14px;border-radius:14px;overflow:hidden;border:1px solid #4dd0e1;"><iframe width="100%" height="90" src="https://youtube.com' + ytId + '" frameborder="0" allow="encrypted-media"></iframe></div>'
    : '';

  container.innerHTML = [
    '<div class="card" style="text-align:center;">',
    '<img src="assets/down4-logo.png" alt="Down4" style="width:88px;height:88px;border-radius:20px;margin-bottom:10px;border:2px solid #ff1e8a;box-shadow:0 0 20px rgba(255,30,138,0.4);" />',
    '<h2 style="font-size:20px;">My Vibe & Anthem</h2>',
    '<p style="color:#4dd0e1;font-size:11px;letter-spacing:1.8px;margin:4px 0 12px;">SKIP THE SWIPE</p>',
    '<input id="my-song-title" class="neon-input" value="' + myVibeProfile.anthem + '" placeholder="Song Title — Artist" />',
    '<input id="my-song-url" class="neon-input" value="' + myVibeProfile.youtubeUrl + '" placeholder="Paste YouTube link here..." />',
    '<button class="btn-glow" onclick="saveMyAnthem()">UPDATE PROFILE ANTHEM</button>',
    previewPlayer,
    '</div>'
  ].join('');
}

navButtons.forEach(function(btn) {
  btn.addEventListener('click', function() {
    playingIdx = -1;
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
