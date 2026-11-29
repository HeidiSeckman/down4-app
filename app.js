const SUPABASE_URL = 'https://kidnwdpvwxziwqhdcwwb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpZG53ZHB2d3h6aXdxaGRjd3diIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NDY2NzMsImV4cCI6MjExMTUyMjY3M30.ZMc-tZIzg1QpEFaC5FEzjrVRQEoED9ZnIgh37PyPaE0';

let sbClient = null;
let currentUser = null;
let liveDrops = new Array();
let livePlans = new Array();
let isPreviewingMyPage = false;

const myVibeProfile = {
  name: '',
  age: '',
  city: '',
  bio: '',
  anthem: '',
  youtubeUrl: '',
  avatarUrl: '',
  galleryUrls: new Array()
};

const container = document.getElementById('screen-container');
const navButtons = document.querySelectorAll('.nav-btn');

function getYoutubeEmbedBase() {
  const domain = 'www.youtube-nocookie' + '.com';
  return window.location.protocol + '//' + domain + '/embed/';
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

function renderAuthScreen(pendingEmail) {
  const notice = pendingEmail
    ? '<div style="background:rgba(77,208,225,0.12);border:1px solid #4dd0e1;padding:12px;border-radius:14px;margin-bottom:14px;font-size:13px;color:#e4f8fb;">Check <strong>' + pendingEmail + '</strong> and click the confirmation link before signing in!</div>'
    : '';

  container.innerHTML = new Array(
    '<div class="card" style="text-align:center;margin-top:16px;">',
    '<img src="down4-logo.png" alt="Down4" style="width:96px;height:96px;border-radius:22px;margin-bottom:12px;border:2px solid #ff1e8a;box-shadow:0 0 22px rgba(255,30,138,0.45);" />',
    '<h2 style="font-size:22px;margin-bottom:4px;">Welcome to Down4</h2>',
    '<p style="color:#4dd0e1;font-size:11px;letter-spacing:2px;margin-bottom:16px;">SKIP THE SWIPE</p>',
    notice,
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
    alert('Supabase is still connecting. Wait one second and try again.');
    return;
  }
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-pass').value.trim();
  if (!email || !password) {
    alert('Enter both an email and password.');
    return;
  }
  if (mode === 'signup') {
    const res = await sbClient.auth.signUp({ email: email, password: password });
    if (res.error) { alert(res.error.message); return; }
    if (!res.data.session) { renderAuthScreen(email); return; }
    currentUser = res.data.user;
  } else {
    const res = await sbClient.auth.signInWithPassword({ email: email, password: password });
    if (res.error) { alert(res.error.message); return; }
    currentUser = res.data.user;
  }
  document.getElementById('auth-pill').textContent = 'SIGN OUT';
  await loadSupabaseData();
  navButtons.forEach(function(b) { b.classList.remove('active'); });
  document.querySelector('[data-tab="profile"]').classList.add('active');
  renderProfile();
}
async function loadSupabaseData() {
  if (!sbClient || !currentUser) return;
  const myRes = await sbClient.from('down4_profiles').select('*').eq('id', currentUser.id).maybeSingle();
  if (myRes.data) {
    myVibeProfile.name = myRes.data.display_name || '';
    myVibeProfile.age = myRes.data.age || '';
    myVibeProfile.city = myRes.data.city || '';
    myVibeProfile.bio = myRes.data.bio || '';
    myVibeProfile.anthem = myRes.data.anthem || '';
    myVibeProfile.youtubeUrl = myRes.data.youtube_url || '';
    myVibeProfile.avatarUrl = myRes.data.avatar_url || '';
    myVibeProfile.galleryUrls = myRes.data.gallery_urls || new Array();
  }
  const profRes = await sbClient.from('down4_profiles').select('*').limit(15);
  if (profRes.data) {
    liveDrops = profRes.data.filter(function(p) { return p.id !== currentUser.id; });
  }
  const planRes = await sbClient.from('down4_plans').select('*').order('created_at', { ascending: false });
  if (planRes.data) livePlans = planRes.data;
}

function buildPublicProfileCard(p, isPreview) {
  const bg = p.avatar_url ? 'background-image:url(\'' + p.avatar_url + '\');' : '';
  const title = (p.display_name || 'Member') + (p.age ? ', ' + p.age : '');
  const sub = (p.city ? p.city + ' • ' : '') + (p.bio || 'No bio added yet.');
  const ytId = extractYouTubeId(p.youtube_url || '');
  const player = ytId
    ? '<div style="margin:10px 0;border-radius:14px;overflow:hidden;border:1px solid #4dd0e1;"><iframe width="100%" height="84" src="' + getYoutubeEmbedBase() + ytId + '" frameborder="0" allow="encrypted-media"></iframe></div>'
    : '';
  const gallery = (p.gallery_urls && p.gallery_urls.length > 0)
    ? '<div style="display:flex;gap:8px;overflow-x:auto;margin-top:10px;">' + p.gallery_urls.map(function(u) { return '<img src="' + u + '" style="width:68px;height:68px;object-fit:cover;border-radius:12px;border:1px solid rgba(255,255,255,0.2);" />'; }).join('') + '</div>'
    : '';
  const actionBtn = isPreview
    ? '<button type="button" id="btn-back-edit" class="btn-glow">← BACK TO EDIT PAGE</button>'
    : '<button type="button" class="btn-glow" onclick="this.textContent=\'♥ VIBE SENT\'">I\'M DOWN 4 THIS</button>';

  return new Array(
    '<div class="drop-card" style="' + bg + '">',
    '<div class="drop-overlay">',
    '<h3 style="font-size:25px;font-weight:800;">' + title + '</h3>',
    '<p style="color:#d4d8e2;font-size:13px;margin:6px 0 10px;">' + sub + '</p>',
    '<div class="anthem-bar"><div class="anthem-fill"></div><span class="anthem-text">♪ ' + (p.anthem || 'No Anthem Set') + '</span></div>',
    player,
    gallery,
    actionBtn,
    '</div></div>'
  ).join('');
}

function renderDrop() {
  if (!currentUser) { renderAuthScreen(); return; }
  let html = '<h2 style="text-align:center;margin-bottom:16px;font-size:21px;">Today\'s Curated Drop</h2>';
  if (liveDrops.length === 0) {
    html += '<div class="card" style="text-align:center;padding:28px 18px;"><h3>No Live Drops Yet</h3><p style="color:#9aa0b2;font-size:13px;margin-top:6px;">Build your profile in My Vibe first! Other confirmed members will appear here.</p></div>';
  } else {
    liveDrops.forEach(function(p) { html += buildPublicProfileCard(p, false); });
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
async function uploadProfilePhoto(file) {
  if (!file || !sbClient || !currentUser) return;
  const ext = file.name.split('.').at(-1) || 'jpg';
  const path = currentUser.id + '/' + Date.now() + '.' + ext;
  const upRes = await sbClient.storage.from('down4-photos').upload(path, file);
  if (upRes.error) { alert('Upload failed: ' + upRes.error.message); return; }
  const pub = sbClient.storage.from('down4-photos').getPublicUrl(path);
  const url = pub.data.publicUrl;
  if (!myVibeProfile.avatarUrl) myVibeProfile.avatarUrl = url;
  myVibeProfile.galleryUrls.push(url);
  await saveFullProfile(true);
}

async function saveFullProfile(silent) {
  if (!sbClient || !currentUser) return;
  const nameEl = document.getElementById('my-display-name');
  if (nameEl) {
    myVibeProfile.name = nameEl.value.trim();
    myVibeProfile.age = parseInt(document.getElementById('my-age').value, 10) || 25;
    myVibeProfile.city = document.getElementById('my-city').value.trim();
    myVibeProfile.bio = document.getElementById('my-bio').value.trim();
    myVibeProfile.anthem = document.getElementById('my-song-title').value.trim();
    myVibeProfile.youtubeUrl = document.getElementById('my-song-url').value.trim();
  }
  const res = await sbClient.from('down4_profiles').upsert(new Array({
    id: currentUser.id, display_name: myVibeProfile.name || 'Member', age: myVibeProfile.age || 25,
    city: myVibeProfile.city, bio: myVibeProfile.bio, anthem: myVibeProfile.anthem,
    youtube_url: myVibeProfile.youtubeUrl, avatar_url: myVibeProfile.avatarUrl, gallery_urls: myVibeProfile.galleryUrls
  }));
  if (res.error) { alert(res.error.message); return; }
  if (!silent) alert('Profile saved live!');
  renderProfile();
}

async function deleteAccountPermanently() {
  if (!sbClient || !currentUser) return;
  const ok = confirm('Permanently delete your Down4 account, photos, and profile? This cannot be undone.');
  if (!ok) return;
  const res = await sbClient.rpc('delete_own_account');
  if (res.error) { alert('Error: ' + res.error.message); return; }
  await sbClient.auth.signOut();
  currentUser = null;
  document.getElementById('auth-pill').textContent = 'LOGIN';
  alert('Your account has been permanently deleted.');
  renderAuthScreen();
}

function renderChats() {
  if (!currentUser) { renderAuthScreen(); return; }
  container.innerHTML = '<h2 style="font-size:20px;margin-bottom:12px;">Active Chats (0/3 Slots)</h2><div class="card" style="text-align:center;padding:28px 18px;"><h3>No Active Chats Yet</h3><p style="color:#9aa0b2;font-size:13px;margin-top:6px;">Matches and plan requests appear here.</p></div>';
}

function renderProfile() {
  if (!currentUser) { renderAuthScreen(); return; }
  if (isPreviewingMyPage) {
    const previewObj = {
      display_name: myVibeProfile.name, age: myVibeProfile.age, city: myVibeProfile.city,
      bio: myVibeProfile.bio, anthem: myVibeProfile.anthem, youtube_url: myVibeProfile.youtubeUrl,
      avatar_url: myVibeProfile.avatarUrl, gallery_urls: myVibeProfile.galleryUrls
    };
    container.innerHTML = '<p style="text-align:center;color:#4dd0e1;font-size:12px;margin-bottom:10px;">PUBLIC VIEW — HOW OTHERS SEE YOU</p>' + buildPublicProfileCard(previewObj, true);
    document.getElementById('btn-back-edit').onclick = function() { isPreviewingMyPage = false; renderProfile(); };
    return;
  }

  const mainPic = myVibeProfile.avatarUrl || 'down4-logo.png';
  const ytId = extractYouTubeId(myVibeProfile.youtubeUrl);
  const player = ytId ? '<div style="margin-top:12px;border-radius:14px;overflow:hidden;border:1px solid #4dd0e1;"><iframe width="100%" height="84" src="' + getYoutubeEmbedBase() + ytId + '" frameborder="0" allow="encrypted-media"></iframe></div>' : '';
  const thumbs = myVibeProfile.galleryUrls.map(function(u) {
    return '<img src="' + u + '" style="width:74px;height:74px;object-fit:cover;border-radius:12px;border:1px solid #4dd0e1;" />';
  }).join('');

  container.innerHTML = new Array(
    '<div class="card" style="text-align:center;">',
    '<div style="display:flex;justify-content:flex-end;"><button type="button" id="btn-view-public" style="background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:6px 12px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;">👁 VIEW MY PAGE</button></div>',
    '<img src="' + mainPic + '" alt="Profile" style="width:96px;height:96px;object-fit:cover;border-radius:24px;margin-bottom:10px;border:2px solid #ff1e8a;box-shadow:0 0 18px rgba(255,30,138,0.4);" />',
    '<h2>Build My Page</h2>',
    '<p style="color:#4dd0e1;font-size:12px;margin:4px 0 12px;">' + currentUser.email + '</p>',
    '<label style="display:inline-block;background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:800;cursor:pointer;margin-bottom:10px;">+ UPLOAD PHOTO<input id="photo-file-input" type="file" accept="image/*" style="display:none;" /></label>',
    '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:10px;">' + thumbs + '</div>',
    '<input id="my-display-name" class="neon-input" value="' + myVibeProfile.name + '" placeholder="Display Name" />',
    '<div style="display:flex;gap:8px;"><input id="my-age" class="neon-input" type="number" value="' + myVibeProfile.age + '" placeholder="Age" /><input id="my-city" class="neon-input" value="' + myVibeProfile.city + '" placeholder="City" /></div>',
    '<textarea id="my-bio" class="neon-input" rows="3" placeholder="Write your bio & what you are down for...">' + myVibeProfile.bio + '</textarea>',
    '<input id="my-song-title" class="neon-input" value="' + myVibeProfile.anthem + '" placeholder="Profile Anthem (Song — Artist)" />',
    '<input id="my-song-url" class="neon-input" value="' + myVibeProfile.youtubeUrl + '" placeholder="Paste YouTube link..." />',
    '<button type="button" id="btn-save-vibe" class="btn-glow">SAVE MY PAGE</button>',
    player,
    '<div style="margin-top:18px;display:flex;justify-content:space-between;align-items:center;padding-top:12px;border-top:1px solid rgba(255,255,255,0.08);">',
    '<button type="button" id="btn-signout" style="background:none;border:none;color:#9aa0b2;font-size:12px;cursor:pointer;">Sign Out</button>',
    '<button type="button" id="btn-delete-acct" style="background:none;border:none;color:#ff4d6d;font-size:12px;font-weight:700;cursor:pointer;">Delete Account</button>',
    '</div></div>'
  ).join('');

  document.getElementById('btn-view-public').onclick = function() { isPreviewingMyPage = true; renderProfile(); };
  document.getElementById('photo-file-input').onchange = function(e) {
    if (e.target.files && e.target.files.length > 0) uploadProfilePhoto(e.target.files.item(0));
  };
  document.getElementById('btn-save-vibe').onclick = function() { saveFullProfile(false); };
  document.getElementById('btn-signout').onclick = async function() {
    await sbClient.auth.signOut();
    currentUser = null;
    document.getElementById('auth-pill').textContent = 'LOGIN';
    renderAuthScreen();
  };
  document.getElementById('btn-delete-acct').onclick = deleteAccountPermanently;
}

navButtons.forEach(function(btn) {
  btn.onclick = function() {
    isPreviewingMyPage = false;
    navButtons.forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
    const tab = btn.getAttribute('data-tab');
    if (tab === 'drop') renderDrop();
    if (tab === 'plans') renderPlans();
    if (tab === 'chats') renderChats();
    if (tab === 'profile') renderProfile();
  };
});

document.getElementById('auth-pill').onclick = async function() {
  if (!currentUser) {
    renderAuthScreen();
  } else {
    if (sbClient) await sbClient.auth.signOut();
    currentUser = null;
    document.getElementById('auth-pill').textContent = 'LOGIN';
    renderAuthScreen();
  }
};

renderAuthScreen();

(function loadSupabaseSdk() {
  const s = document.createElement('script');
  const cdn = 'cdn.jsdelivr' + '.net';
  s.src = window.location.protocol + '//' + cdn + '/npm/@supabase/supabase-js@2';
  s.onload = function() {
    if (SUPABASE_URL.indexOf('https://') === 0 && window.supabase) {
      sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      sbClient.auth.getSession().then(function(res) {
        if (res.data && res.data.session) {
          currentUser = res.data.session.user;
          document.getElementById('auth-pill').textContent = 'SIGN OUT';
          loadSupabaseData().then(renderDrop);
        } else {
          document.getElementById('auth-pill').textContent = 'LOGIN';
          renderAuthScreen();
        }
      });
    }
  };
  document.body.appendChild(s);
})();
