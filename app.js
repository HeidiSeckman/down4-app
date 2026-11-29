const SUPABASE_URL = 'https://kidnwdpvwxziwqhdcwwb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_0I0tUZqGK1OdXujCUye3HQ_XXHEzcNn';

const sbClient = (SUPABASE_URL.indexOf('http') === 0 && window.supabase)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

let currentUser = null;
let playingIdx = -1;
let activeChatIdx = -1;

function extractYouTubeId(url) {
  if (!url) return '';
  if (url.indexOf('youtu.be/') !== -1) {
    return url.split('youtu.be/')[1].split('?')[0].substring(0, 11);
  }
  if (url.indexOf('v=') !== -1) {
    return url.split('v=')[1].split('&')[0].substring(0, 11);
  }
  if (url.indexOf('/embed/') !== -1) {
    return url.split('/embed/')[1].split('?')[0].substring(0, 11);
  }
  return '';
}

const sampleDrops = [
  {
    name: 'Maya, 26',
    vibe: '94% Vibe Match',
    photo: '',
    anthem: 'Midnight City — M83',
    youtubeUrl: 'https://youtube.com',
    tags: ['Late Night Drive', 'Coffee Run', 'Indie Music']
  },
  {
    name: 'Liam, 28',
    vibe: '91% Vibe Match',
    photo: '',
    anthem: 'Do I Wanna Know? — Arctic Monkeys',
    youtubeUrl: 'https://youtube.com',
    tags: ['Trivia Night', 'Co-Op Gaming', 'Tacos']
  }
];

const myVibeProfile = {
  name: 'Heidi',
  anthem: 'Midnight City — M83',
  youtubeUrl: 'https://youtube.com'
};

let livePlans = [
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
  {
    name: 'Maya',
    timer: '41h left',
    messages: [
      { from: 'them', text: 'Hey! Saw we both matched on Indie Music.' },
      { from: 'them', text: 'That coffee spot sounds awesome! See you at 7?' }
    ]
  },
  {
    name: 'Liam',
    timer: '36h left',
    messages: [
      { from: 'them', text: 'Pick your Mario Kart character, no mercy 😂' }
    ]
  }
];
const container = document.getElementById('screen-container');
const navButtons = document.querySelectorAll('.nav-btn');

async function initSupabase() {
  if (!sbClient) return;
  const sessionRes = await sbClient.auth.getSession();
  if (sessionRes.data && sessionRes.data.session) {
    currentUser = sessionRes.data.session.user;
    const authPill = document.getElementById('auth-pill');
    if (authPill) authPill.textContent = '● LIVE SYNC';
  }
  const res = await sbClient.from('down4_plans').select('*').order('created_at', { ascending: false });
  if (res.data && res.data.length > 0) {
    const dbPlans = res.data.map(function(row) {
      return {
        category: row.category,
        title: row.title,
        host: 'Member',
        time: row.plan_time,
        expires: 'Live DB'
      };
    });
    livePlans = dbPlans.concat(livePlans);
  }
}

function toggleAnthem(idx) {
  playingIdx = playingIdx === idx ? -1 : idx;
  renderDrop();
}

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

    const bgStyle = person.photo ? 'background-image:url(\'' + person.photo + '\');' : '';
    html += [
      '<div class="drop-card" style="' + bgStyle + '">',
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

async function submitNewPlan() {
  const cat = document.getElementById('plan-cat').value;
  const title = document.getElementById('plan-title').value.trim();
  const time = document.getElementById('plan-time').value.trim() || 'Tonight • 8:00 PM';
  if (!title) return;

  livePlans.unshift({ category: cat, title: title, host: 'You', time: time, expires: 'Expires in 24h' });
  closePlanDrawer();
  renderPlans();

  if (sbClient && currentUser) {
    const exp = new Date(Date.now() + 86400000).toISOString();
    await sbClient.from('down4_plans').insert([{
      user_id: currentUser.id, category: cat, title: title, plan_time: time, expires_at: exp
    }]);
  }
}

function renderPlans() {
  let html = [
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">',
    '<h2 style="font-size:20px;">Live Down4 Board</h2>',
    '<button onclick="openPlanDrawer()" style="background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:7px 14px;border-radius:999px;font-weight:800;font-size:12px;cursor:pointer;">+ POST PLAN</button>',
    '</div>'
  ].join('');

  livePlans.forEach(function(plan) {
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
function sendChatReply(idx) {
  const input = document.getElementById('chat-reply-input');
  const text = input.value.trim();
  if (!text) return;
  sampleChats[idx].messages.push({ from: 'me', text: text });
  renderChats();
}

function renderChats() {
  if (activeChatIdx >= 0) {
    const chat = sampleChats[activeChatIdx];
    const bubbles = chat.messages.map(function(m) {
      const isMe = m.from === 'me';
      const align = isMe ? 'margin-left:auto;background:rgba(255,30,138,0.22);border:1px solid #ff1e8a;' : 'margin-right:auto;background:#141622;border:1px solid rgba(77,208,225,0.35);';
      return '<div style="max-width:78%;padding:10px 14px;border-radius:16px;margin-bottom:10px;font-size:14px;' + align + '">' + m.text + '</div>';
    }).join('');

    container.innerHTML = [
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">',
      '<button onclick="activeChatIdx=-1;renderChats()" style="background:none;border:1px solid #4dd0e1;color:#4dd0e1;border-radius:999px;padding:4px 12px;cursor:pointer;">← Back</button>',
      '<h2 style="font-size:19px;">' + chat.name + '</h2>',
      '<span style="margin-left:auto;color:#ff1e8a;font-size:11px;font-weight:700;">' + chat.timer + '</span>',
      '</div>',
      '<div class="card" style="min-height:300px;display:flex;flex-direction:column;">' + bubbles + '</div>',
      '<div style="display:flex;gap:8px;">',
      '<input id="chat-reply-input" class="neon-input" style="margin-top:0;" placeholder="Message ' + chat.name + '..." />',
      '<button onclick="sendChatReply(' + activeChatIdx + ')" style="background:#ff1e8a;border:none;color:#050508;font-weight:900;padding:0 18px;border-radius:14px;cursor:pointer;">SEND</button>',
      '</div>'
    ].join('');
    return;
  }

  let html = '<h2 style="margin-bottom:6px;font-size:20px;">Active Chats (2/3 Slots)</h2>';
  html += '<p style="color:#9aa0b2;font-size:12px;margin-bottom:14px;">Tap a chat to message. Auto-expires in 48h.</p>';
  sampleChats.forEach(function(chat, idx) {
    const lastMsg = chat.messages[chat.messages.length - 1].text;
    html += [
      '<div class="card" style="padding:16px;cursor:pointer;" onclick="activeChatIdx=' + idx + ';renderChats()">',
      '<div style="display:flex;justify-content:space-between;">',
      '<strong>' + chat.name + '</strong>',
      '<span style="color:#4dd0e1;font-size:11px;font-weight:700;">' + chat.timer + '</span>',
      '</div>',
      '<p style="color:#9aa0b2;font-size:13px;margin-top:6px;">' + lastMsg + '</p>',
      '</div>'
    ].join('');
  });
  container.innerHTML = html;
}

async function handleAuth(mode) {
  if (!sbClient) {
    alert('Paste your Supabase URL and Anon Key into app.js first!');
    return;
  }
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-pass').value.trim();
  if (!email || !password) return;

  const res = mode === 'signup'
    ? await sbClient.auth.signUp({ email: email, password: password })
    : await sbClient.auth.signInWithPassword({ email: email, password: password });

  if (res.error) {
    alert(res.error.message);
    return;
  }
  currentUser = res.data.user;
  const authPill = document.getElementById('auth-pill');
  if (authPill) authPill.textContent = '● LIVE SYNC';
  if (mode === 'signup' && currentUser) {
    await sbClient.from('down4_profiles').upsert([{
      id: currentUser.id, display_name: myVibeProfile.name, age: 25, anthem: myVibeProfile.anthem
    }]);
  }
  renderProfile();
}

function openAuthModal() {
  navButtons.forEach(function(b) { b.classList.remove('active'); });
  document.querySelector('[data-tab="profile"]').classList.add('active');
  renderProfile();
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

  const authBox = currentUser
    ? '<p style="color:#4dd0e1;font-size:12px;margin-top:10px;">Connected as ' + currentUser.email + '</p>'
    : [
        '<div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.1);">',
        '<p style="font-size:12px;color:#9aa0b2;">Sign in to save plans & profile to Supabase</p>',
        '<input id="auth-email" class="neon-input" type="email" placeholder="Email address" />',
        '<input id="auth-pass" class="neon-input" type="password" placeholder="Password" />',
        '<div style="display:flex;gap:8px;margin-top:12px;">',
        '<button class="btn-glow" style="margin-top:0;" onclick="handleAuth(\'signin\')">SIGN IN</button>',
        '<button class="btn-glow" style="margin-top:0;background:transparent;border:1.5px solid #4dd0e1;color:#4dd0e1;box-shadow:none;" onclick="handleAuth(\'signup\')">SIGN UP</button>',
        '</div></div>'
      ].join('');

  container.innerHTML = [
    '<div class="card" style="text-align:center;">',
    '<img src="down4-logo.png" alt="Down4" style="width:88px;height:88px;border-radius:20px;margin-bottom:10px;border:2px solid #ff1e8a;box-shadow:0 0 20px rgba(255,30,138,0.4);" />',
    '<h2 style="font-size:20px;">My Vibe & Anthem</h2>',
    '<p style="color:#4dd0e1;font-size:11px;letter-spacing:1.8px;margin:4px 0 12px;">SKIP THE SWIPE</p>',
    '<input id="my-song-title" class="neon-input" value="' + myVibeProfile.anthem + '" placeholder="Song Title — Artist" />',
    '<input id="my-song-url" class="neon-input" value="' + myVibeProfile.youtubeUrl + '" placeholder="Paste YouTube link here..." />',
    '<button class="btn-glow" onclick="saveMyAnthem()">UPDATE PROFILE ANTHEM</button>',
    previewPlayer,
    authBox,
    '</div>'
  ].join('');
}

navButtons.forEach(function(btn) {
  btn.addEventListener('click', function() {
    playingIdx = -1;
    activeChatIdx = -1;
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
initSupabase();
