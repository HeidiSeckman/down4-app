const SUPABASE_URL = 'https://kidnwdpvwxziwqhdcwwb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_0I0tUZqGK1OdXujCUye3HQ_XXHEzcNn';

let sbClient = null;
let currentUser = null;
let liveDrops = new Array();
let livePlans = new Array();

const myVibeProfile = {
  name: '',
  anthem: '',
  youtubeUrl: ''
};

const container = document.getElementById('screen-container');
const navButtons = document.querySelectorAll('.nav-btn');

function getYoutubeEmbedBase() {
  return 'https://' + '://youtube.com' + '/embed/';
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

function renderAuthScreen() {
  container.innerHTML = new Array(
    '<div class="card" style="text-align:center;margin-top:16px;">',
    '<img src="down4-logo.png" alt="Down4" style="width:96px;height:96px;border-radius:22px;margin-bottom:12px;border:2px solid #ff1e8a;box-shadow:0 0 22px rgba(255,30,138,0.45);" />',
    '<h2 style="font-size:22px;margin-bottom:4px;">Welcome to Down4</h2>',
    '<p style="color:#4dd0e1;font-size:11px;letter-spacing:2px;margin-bottom:18px;">SKIP THE SWIPE</p>',
    '<input id="auth-email" class="neon-input" type="email" placeholder="Email address" />',
    '<input id="auth-pass" class="neon-input" type="password" placeholder="Password (6+ chars)" />',
    '<button type="button" id="btn-signin" class="btn-glow">SIGN IN</button>',
    '<button type="button" id="btn-signup" class="btn-glow" style="background:transparent;border:1.5px solid #4dd0e1;color:#4dd0e1;box-shadow:none;">CREATE ACCOUNT</button>',
    '</div>'
  ).join('');

  document.getElementById('btn-signin').onclick = function() { handleAuth('signin'); };
  document.getElementById('btn-signup').onclick = function() { handleAuth('signup'); };
}

async function handleAuth(mode) {
  if (!sbClient) {
    alert('Paste your real Supabase URL and Anon Key into lines 1 and 2 of app.js first.');
    return;
  }
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-pass').value.trim();
  if (!email || !password) {
    alert('Enter both an email and password.');
    return;
  }
  const res = mode === 'signup'
    ? await sbClient.auth.signUp({ email: email, password: password })
    : await sbClient.auth.signInWithPassword({ email: email, password: password });

  if (res.error) {
    alert(res.error.message);
    return;
  }
  currentUser = res.data.user;
  document.getElementById('auth-pill').textContent = '● LIVE SYNC';
  await loadSupabaseData();
  renderDrop();
}
async function loadSupabaseData() {
  if (!sbClient) return;
  const profRes = await sbClient.from('down4_profiles').select('*').limit(10);
  if (profRes.data) {
    liveDrops = profRes.data.filter(function(p) { return !currentUser || p.id !== currentUser.id; });
  }
  const planRes = await sbClient.from('down4_plans').select('*').order('created_at', { ascending: false });
  if (planRes.data) livePlans = planRes.data;
}

function renderDrop() {
  if (!currentUser) { renderAuthScreen(); return; }
  let html = '<h2 style="text-align:center;margin-bottom:16px;font-size:21px;">Today\'s Curated Drop</h2>';
  if (liveDrops.length === 0) {
    html += '<div class="card" style="text-align:center;padding:28px 18px;"><h3>No Live Drops Yet</h3><p style="color:#9aa0b2;font-size:13px;margin-top:6px;">Real member profiles will appear here as people join.</p></div>';
  }
  container.innerHTML = html;
}

function renderPlans() {
  if (!currentUser) { renderAuthScreen(); return; }
  let html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="font-size:20px;">Live Down4 Board</h2><button type="button" id="btn-open-plan" style="background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:7px 14px;border-radius:999px;font-weight:800;font-size:12px;cursor:pointer;">+ POST PLAN</button></div>';
  if (livePlans.length === 0) {
    html += '<div class="card" style="text-align:center;padding:28px 18px;"><h3>No Active Plans Yet</h3><p style="color:#9aa0b2;font-size:13px;margin-top:6px;">Tap + POST PLAN to post what you are down for.</p></div>';
  } else {
    livePlans.forEach(function(p) {
      html += '<div class="card"><span style="color:#4dd0e1;font-size:11px;font-weight:800;">' + p.category + '</span><h3 style="margin:6px 0;">' + p.title + '</h3><p style="color:#9aa0b2;font-size:13px;">' + p.plan_time + '</p></div>';
    });
  }
  container.innerHTML = html;
  document.getElementById('btn-open-plan').onclick = async function() {
    const title = prompt('What are you down 4? (e.g., Iced coffee & vinyl hunting)');
    if (!title || !sbClient) return;
    const exp = new Date(Date.now() + 86400000).toISOString();
    const res = await sbClient.from('down4_plans').insert(new Array({ user_id: currentUser.id, category: 'HANGOUT', title: title, plan_time: 'Tonight', expires_at: exp })).select();
    if (res.data && res.data.length > 0) livePlans.unshift(res.data.at(0));
    renderPlans();
  };
}

function renderChats() {
  if (!currentUser) { renderAuthScreen(); return; }
  container.innerHTML = '<h2 style="font-size:20px;margin-bottom:12px;">Active Chats (0/3 Slots)</h2><div class="card" style="text-align:center;padding:28px 18px;"><h3>No Active Chats Yet</h3><p style="color:#9aa0b2;font-size:13px;margin-top:6px;">Matches and plan requests appear here.</p></div>';
}

function renderProfile() {
  if (!currentUser) { renderAuthScreen(); return; }
  const ytId = extractYouTubeId(myVibeProfile.youtubeUrl);
  const player = ytId ? '<div style="margin-top:14px;border-radius:14px;overflow:hidden;border:1px solid #4dd0e1;"><iframe width="100%" height="90" src="' + getYoutubeEmbedBase() + ytId + '" frameborder="0" allow="encrypted-media"></iframe></div>' : '';
  container.innerHTML = new Array(
    '<div class="card" style="text-align:center;">',
    '<img src="down4-logo.png" alt="Down4" style="width:84px;height:84px;border-radius:20px;margin-bottom:10px;border:2px solid #ff1e8a;" />',
    '<h2>My Vibe & Anthem</h2>',
    '<p style="color:#4dd0e1;font-size:12px;margin:6px 0 12px;">Signed in: ' + currentUser.email + '</p>',
    '<input id="my-display-name" class="neon-input" value="' + myVibeProfile.name + '" placeholder="Your Display Name" />',
    '<input id="my-song-title" class="neon-input" value="' + myVibeProfile.anthem + '" placeholder="Song Title — Artist" />',
    '<input id="my-song-url" class="neon-input" value="' + myVibeProfile.youtubeUrl + '" placeholder="Paste YouTube link here..." />',
    '<button type="button" id="btn-save-vibe" class="btn-glow">SAVE PROFILE & ANTHEM</button>',
    player,
    '</div>'
  ).join('');
  document.getElementById('btn-save-vibe').onclick = async function() {
    myVibeProfile.name = document.getElementById('my-display-name').value.trim();
    myVibeProfile.anthem = document.getElementById('my-song-title').value.trim();
    myVibeProfile.youtubeUrl = document.getElementById('my-song-url').value.trim();
    await sbClient.from('down4_profiles').upsert(new Array({ id: currentUser.id, display_name: myVibeProfile.name || 'Member', age: 25, anthem: myVibeProfile.anthem }));
    renderProfile();
  };
}

navButtons.forEach(function(btn) {
  btn.onclick = function() {
    navButtons.forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
    const tab = btn.getAttribute('data-tab');
    if (tab === 'drop') renderDrop();
    if (tab === 'plans') renderPlans();
    if (tab === 'chats') renderChats();
    if (tab === 'profile') renderProfile();
  };
});

document.getElementById('auth-pill').onclick = renderAuthScreen;
renderAuthScreen();

(function loadSupabaseSdk() {
  const s = document.createElement('script');
  s.src = 'https://' + 'cdn.jsdelivr.net' + '/npm/@supabase/supabase-js@2';
  s.onload = function() {
    if (SUPABASE_URL.indexOf('https://') === 0 && window.supabase) {
      sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      sbClient.auth.getSession().then(function(res) {
        if (res.data && res.data.session) {
          currentUser = res.data.session.user;
          document.getElementById('auth-pill').textContent = '● LIVE SYNC';
          loadSupabaseData().then(renderDrop);
        }
      });
    }
  };
  document.body.appendChild(s);
})();
