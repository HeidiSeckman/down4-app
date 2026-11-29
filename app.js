const SUPABASE_URL = 'https://kidnwdpvwxziwqhdcwwb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_0I0tUZqGK1OdXujCUye3HQ_XXHEzcNn';

const sbClient = (SUPABASE_URL.indexOf('http') === 0 && window.supabase)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

let currentUser = null;
let playingIdx = -1;
let activeChatIdx = -1;

let liveDrops = new Array();
let livePlans = new Array();
let liveChats = new Array();

const myVibeProfile = {
  name: '',
  anthem: '',
  youtubeUrl: ''
};

function ytBase() {
  return 'https://' + '://youtube.com';
}

function extractYouTubeId(url) {
  if (!url) return '';
  let idx = url.indexOf('youtu.be/');
  if (idx !== -1) return url.slice(idx + 9, idx + 20);
  idx = url.indexOf('v=');
  if (idx !== -1) return url.slice(idx + 2, idx + 13);
  idx = url.indexOf('/embed/');
  if (idx !== -1) return url.slice(idx + 7, idx + 18);
  return '';
}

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

  const profRes = await sbClient.from('down4_profiles').select('*').limit(10);
  if (profRes.data) {
    liveDrops = profRes.data.filter(function(p) {
      return !currentUser || p.id !== currentUser.id;
    });
  }

  const planRes = await sbClient.from('down4_plans').select('*').order('created_at', { ascending: false });
  if (planRes.data) {
    livePlans = planRes.data;
  }

  renderDrop();
}

function toggleAnthem(idx) {
  playingIdx = playingIdx === idx ? -1 : idx;
  renderDrop();
}

function renderDrop() {
  let html = '<h2 style="text-align:center;margin-bottom:16px;font-size:21px;font-weight:800;">Today\'s Curated Drop</h2>';
  if (liveDrops.length === 0) {
    html += new Array(
      '<div class="card" style="text-align:center;padding:32px 18px;">',
      '<h3 style="font-size:18px;margin-bottom:8px;">No Live Drops Yet</h3>',
      '<p style="color:#9aa0b2;font-size:13px;line-height:1.5;">Real member profiles from Supabase will appear here as people join Down4.</p>',
      '</div>'
    ).join('');
    container.innerHTML = html;
    return;
  }

  liveDrops.forEach(function(person, idx) {
    const isPlaying = playingIdx === idx;
    const ytId = extractYouTubeId(person.youtube_url || '');
    const icon = isPlaying ? '❚❚' : '▶';
    let playerHtml = '';
    if (isPlaying && ytId) {
      const embedSrc = ytBase() + ytId + '?autoplay=1';
      playerHtml = new Array(
        '<div style="margin:10px 0;border-radius:14px;overflow:hidden;border:1px solid #4dd0e1;">',
        '<iframe width="100%" height="84" src="' + embedSrc + '" frameborder="0" allow="autoplay; encrypted-media"></iframe>',
        '</div>'
      ).join('');
    }
    const bgStyle = person.avatar_url ? 'background-image:url(\'' + person.avatar_url + '\');' : '';
    const titleLabel = person.display_name + (person.age ? ', ' + person.age : '');
    html += new Array(
      '<div class="drop-card" style="' + bgStyle + '">',
      '<div class="drop-overlay">',
      '<h3 style="font-size:26px;font-weight:800;">' + titleLabel + '</h3>',
      '<div class="anthem-bar" style="cursor:pointer;" onclick="toggleAnthem(' + idx + ')">',
      '<div class="anthem-fill" style="width:' + (isPlaying ? '100%' : '62%') + ';"></div>',
      '<span class="anthem-text">' + icon + ' &nbsp;♪ ' + (person.anthem || 'No Anthem Set') + '</span>',
      '</div>',
      playerHtml,
      '<button class="btn-glow" onclick="this.textContent=\'♥ VIBE SENT\'">I\'M DOWN 4 THIS</button>',
      '</div></div>'
    ).join('');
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

  if (!sbClient || !currentUser) {
    alert('Sign in on the My Vibe tab first to post a live plan!');
    return;
  }

  const exp = new Date(Date.now() + 86400000).toISOString();
  const res = await sbClient.from('down4_plans').insert(new Array({
    user_id: currentUser.id, category: cat, title: title, plan_time: time, expires_at: exp
  })).select();

  if (res.data && res.data.length > 0) {
    livePlans.unshift(res.data.at(0));
  }
  closePlanDrawer();
  renderPlans();
}

function renderPlans() {
  let html = new Array(
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">',
    '<h2 style="font-size:20px;">Live Down4 Board</h2>',
    '<button onclick="openPlanDrawer()" style="background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:7px 14px;border-radius:999px;font-weight:800;font-size:12px;cursor:pointer;">+ POST PLAN</button>',
    '</div>'
  ).join('');

  if (livePlans.length === 0) {
    html += new Array(
      '<div class="card" style="text-align:center;padding:28px 18px;">',
      '<h3 style="font-size:17px;margin-bottom:6px;">No Active Plans Yet</h3>',
      '<p style="color:#9aa0b2;font-size:13px;">Tap + POST PLAN to drop the first hangout on the board.</p>',
      '</div>'
    ).join('');
  } else {
    livePlans.forEach(function(plan) {
      html += new Array(
        '<div class="card">',
        '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;">',
        '<span style="color:#4dd0e1;">' + plan.category + '</span>',
        '<span style="color:#ff1e8a;">ACTIVE</span>',
        '</div>',
        '<h3 style="font-size:17px;margin:8px 0;">' + plan.title + '</h3>',
        '<p style="color:#9aa0b2;font-size:13px;">' + plan.plan_time + '</p>',
        '<button class="btn-glow" onclick="this.textContent=\'✓ REQUESTED TO JOIN\'">JOIN THIS PLAN</button>',
        '</div>'
      ).join('');
    });
  }

  html += new Array(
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
  ).join('');
  container.innerHTML = html;
}

function renderChats() {
  let html = '<h2 style="margin-bottom:6px;font-size:20px;">Active Chats (0/3 Slots)</h2>';
  html += '<p style="color:#9aa0b2;font-size:12px;margin-bottom:14px;">Chats auto-expire after 48h to keep vibes moving.</p>';
  html += new Array(
    '<div class="card" style="text-align:center;padding:28px 18px;">',
    '<h3 style="font-size:17px;margin-bottom:6px;">No Active Chats Yet</h3>',
    '<p style="color:#9aa0b2;font-size:13px;">When someone accepts your vibe or plan request, your live chat appears here.</p>',
    '</div>'
  ).join('');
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
  renderProfile();
}

function openAuthModal() {
  navButtons.forEach(function(b) { b.classList.remove('active'); });
  document.querySelector('[data-tab="profile"]').classList.add('active');
  renderProfile();
}

async function saveMyAnthem() {
  const nameInput = document.getElementById('my-display-name').value.trim();
  const titleInput = document.getElementById('my-song-title').value.trim();
  const urlInput = document.getElementById('my-song-url').value.trim();
  myVibeProfile.name = nameInput;
  myVibeProfile.anthem = titleInput;
  myVibeProfile.youtubeUrl = urlInput;

  if (sbClient && currentUser) {
    await sbClient.from('down4_profiles').upsert(new Array({
      id: currentUser.id,
      display_name: nameInput || 'Member',
      age: 25,
      anthem: titleInput
    }));
  }
  renderProfile();
}

function renderProfile() {
  const ytId = extractYouTubeId(myVibeProfile.youtubeUrl);
  const previewPlayer = ytId
    ? '<div style="margin-top:14px;border-radius:14px;overflow:hidden;border:1px solid #4dd0e1;"><iframe width="100%" height="90" src="' + ytBase() + ytId + '" frameborder="0" allow="encrypted-media"></iframe></div>'
    : '';

  const authBox = currentUser
    ? '<p style="color:#4dd0e1;font-size:12px;margin-top:10px;">Connected as ' + currentUser.email + '</p>'
    : new Array(
        '<div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.1);">',
        '<p style="font-size:12px;color:#9aa0b2;">Sign in to save your profile & plans to Supabase</p>',
        '<input id="auth-email" class="neon-input" type="email" placeholder="Email address" />',
        '<input id="auth-pass" class="neon-input" type="password" placeholder="Password" />',
        '<div style="display:flex;gap:8px;margin-top:12px;">',
        '<button class="btn-glow" style="margin-top:0;" onclick="handleAuth(\'signin\')">SIGN IN</button>',
        '<button class="btn-glow" style="margin-top:0;background:transparent;border:1.5px solid #4dd0e1;color:#4dd0e1;box-shadow:none;" onclick="handleAuth(\'signup\')">SIGN UP</button>',
        '</div></div>'
      ).join('');

  container.innerHTML = new Array(
    '<div class="card" style="text-align:center;">',
    '<img src="down4-logo.png" alt="Down4" style="width:88px;height:88px;border-radius:20px;margin-bottom:10px;border:2px solid #ff1e8a;box-shadow:0 0 20px rgba(255,30,138,0.4);" />',
    '<h2 style="font-size:20px;">My Vibe & Anthem</h2>',
    '<p style="color:#4dd0e1;font-size:11px;letter-spacing:1.8px;margin:4px 0 12px;">SKIP THE SWIPE</p>',
    '<input id="my-display-name" class="neon-input" value="' + myVibeProfile.name + '" placeholder="Your Display Name" />',
    '<input id="my-song-title" class="neon-input" value="' + myVibeProfile.anthem + '" placeholder="Song Title — Artist" />',
    '<input id="my-song-url" class="neon-input" value="' + myVibeProfile.youtubeUrl + '" placeholder="Paste YouTube link here..." />',
    '<button class="btn-glow" onclick="saveMyAnthem()">SAVE PROFILE & ANTHEM</button>',
    previewPlayer,
    authBox,
    '</div>'
  ).join('');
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

