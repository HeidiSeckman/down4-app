const SUPABASE_URL = 'https://kidnwdpvwxziwqhdcwwb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpZG53ZHB2d3h6aXdxaGRjd3diIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NDY2NzMsImV4cCI6MjExMTUyMjY3M30.ZMc-tZIzg1QpEFaC5FEzjrVRQEoED9ZnIgh37PyPaE0';

let sbClient = null;
let currentUser = null;
let liveDrops = [];
let livePlans = [];
let isPreviewingMyPage = false;

const myVibeProfile = {
  name: '',
  age: '',
  city: '',
  gender: '',
  interestedIn: 'Everyone',
  bio: '',
  anthem: '',
  youtubeUrl: '',
  avatarUrl: '',
  galleryUrls: []
};

const container = document.getElementById('screen-container');
const navButtons = document.querySelectorAll('.nav-btn');
const bottomNav = document.querySelector('.bottom-nav');

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isMutualVibeMatch(myGender, myPref, otherGender, otherPref) {
  const g1 = (myGender || '').trim();
  const p1 = (myPref || 'Everyone').trim();
  const g2 = (otherGender || '').trim();
  const p2 = (otherPref || 'Everyone').trim();

  const iWantThem = (p1 === 'Everyone') || (p1 === 'Women' && g2 === 'Woman') || (p1 === 'Men' && g2 === 'Man');
  const theyWantMe = (p2 === 'Everyone') || !g1 || (p2 === 'Women' && g1 === 'Woman') || (p2 === 'Men' && g1 === 'Man');
  return iWantThem && theyWantMe;
}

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

function setAuthStateUI(isLoggedIn) {
  const pill = document.getElementById('auth-pill');
  if (pill) pill.textContent = isLoggedIn ? 'SIGN OUT' : 'LOGIN';
  if (bottomNav) bottomNav.style.display = isLoggedIn ? 'flex' : 'none';
  if (!isLoggedIn) {
    navButtons.forEach(function(b) { b.classList.remove('active'); });
  }
}
function renderAuthScreen() {
  currentUser = null;
  setAuthStateUI(false);

  container.innerHTML = [
    '<div class="card" style="text-align:center;margin-top:16px;">',
    '<img src="down4-logo.png" alt="Down4" style="width:96px;height:96px;border-radius:22px;margin-bottom:12px;border:2px solid #ff1e8a;box-shadow:0 0 22px rgba(255,30,138,0.45);" />',
    '<h2 style="font-size:22px;margin-bottom:4px;">Welcome to Down4</h2>',
    '<p style="color:#4dd0e1;font-size:11px;letter-spacing:2px;margin-bottom:16px;">SKIP THE SWIPE</p>',
    '<input id="auth-email" class="neon-input" type="email" placeholder="Email address" autocomplete="email" />',
    '<input id="auth-pass" class="neon-input" type="password" placeholder="Password (6+ chars)" autocomplete="current-password" />',
    '<button type="button" id="btn-signin" class="btn-glow">SIGN IN</button>',
    '<button type="button" id="btn-signup" class="btn-glow" style="background:transparent;border:1.5px solid #4dd0e1;color:#4dd0e1;box-shadow:none;">CREATE ACCOUNT</button>',
    '</div>'
  ].join('');

  const emailInput = document.getElementById('auth-email');
  const passInput = document.getElementById('auth-pass');
  document.getElementById('btn-signin').onclick = function() { handleAuth('signin'); };
  document.getElementById('btn-signup').onclick = function() { handleAuth('signup'); };
  passInput.onkeydown = function(e) { if (e.key === 'Enter') handleAuth('signin'); };
  emailInput.onkeydown = function(e) { if (e.key === 'Enter') passInput.focus(); };
}

async function handleAuth(mode) {
  if (!sbClient) { alert('Supabase is still connecting. Wait one second and try again.'); return; }
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-pass').value.trim();
  if (!email || !password) { alert('Enter both an email and password.'); return; }
  if (password.length < 6) { alert('Password must be at least 6 characters.'); return; }

  const signInBtn = document.getElementById('btn-signin');
  const signUpBtn = document.getElementById('btn-signup');
  signInBtn.disabled = true;
  signUpBtn.disabled = true;

  try {
    const res = mode === 'signup'
      ? await sbClient.auth.signUp({ email: email, password: password })
      : await sbClient.auth.signInWithPassword({ email: email, password: password });

    if (res.error) { alert(res.error.message); return; }
    if (!res.data || !res.data.session) {
      alert('Turn OFF "Confirm email" in Supabase Authentication -> Providers -> Email so you can log in immediately.');
      return;
    }
    currentUser = res.data.user;
    setAuthStateUI(true);
    await loadSupabaseData();
    navButtons.forEach(function(b) { b.classList.remove('active'); });
    const profileTab = document.querySelector('[data-tab="profile"]');
    if (profileTab) profileTab.classList.add('active');
    renderProfile();
  } catch (err) {
    alert('Connection error: ' + (err && err.message ? err.message : 'Check your Supabase URL and Key.'));
  } finally {
    if (document.getElementById('btn-signin')) {
      signInBtn.disabled = false;
      signUpBtn.disabled = false;
    }
  }
}
async function loadSupabaseData() {
  if (!sbClient || !currentUser) return;

  myVibeProfile.name = '';
  myVibeProfile.age = '';
  myVibeProfile.city = '';
  myVibeProfile.gender = '';
  myVibeProfile.interestedIn = 'Everyone';
  myVibeProfile.bio = '';
  myVibeProfile.anthem = '';
  myVibeProfile.youtubeUrl = '';
  myVibeProfile.avatarUrl = '';
  myVibeProfile.galleryUrls = [];

  const myRes = await sbClient.from('down4_profiles').select('*').eq('id', currentUser.id).maybeSingle();
  if (myRes.data) {
    myVibeProfile.name = myRes.data.display_name || '';
    myVibeProfile.age = myRes.data.age || '';
    myVibeProfile.city = myRes.data.city || '';
    myVibeProfile.gender = myRes.data.gender || '';
    myVibeProfile.interestedIn = myRes.data.interested_in || 'Everyone';
    myVibeProfile.bio = myRes.data.bio || '';
    myVibeProfile.anthem = myRes.data.anthem || '';
    myVibeProfile.youtubeUrl = myRes.data.youtube_url || '';
    myVibeProfile.avatarUrl = myRes.data.avatar_url || '';
    myVibeProfile.galleryUrls = Array.isArray(myRes.data.gallery_urls) ? myRes.data.gallery_urls : [];
  }

  const profRes = await sbClient.from('down4_profiles').select('*').limit(30);
  if (profRes.data) {
    liveDrops = profRes.data.filter(function(p) {
      if (p.id === currentUser.id) return false;
      return isMutualVibeMatch(myVibeProfile.gender, myVibeProfile.interestedIn, p.gender, p.interested_in);
    });
  }

  const planRes = await sbClient.from('down4_plans').select('*').order('created_at', { ascending: false });
  if (planRes.data) {
    livePlans = planRes.data.filter(function(pl) {
      if (pl.user_id === currentUser.id) return true;
      return isMutualVibeMatch(myVibeProfile.gender, myVibeProfile.interestedIn, pl.poster_gender, pl.poster_interested_in);
    });
  }
}

function buildPublicProfileCard(p, isPreview) {
  const bg = p.avatar_url ? 'background-image:url(\'' + escapeHtml(p.avatar_url) + '\');' : '';
  const genderTag = p.gender ? ' • ' + escapeHtml(p.gender) : '';
  const title = escapeHtml(p.display_name || 'Member') + (p.age ? ', ' + escapeHtml(p.age) : '') + genderTag;
  const sub = (p.city ? escapeHtml(p.city) + ' • ' : '') + escapeHtml(p.bio || 'No bio added yet.');
  const ytId = extractYouTubeId(p.youtube_url || '');
  const player = ytId
    ? '<div style="margin:10px 0;border-radius:14px;overflow:hidden;border:1px solid #4dd0e1;"><iframe width="100%" height="84" src="' + getYoutubeEmbedBase() + ytId + '" frameborder="0" allow="encrypted-media"></iframe></div>'
    : '';
  const gallery = (p.gallery_urls && p.gallery_urls.length > 0)
    ? '<div style="display:flex;gap:8px;overflow-x:auto;margin-top:10px;">' +
      p.gallery_urls.map(function(u) {
        return '<img src="' + escapeHtml(u) + '" style="width:68px;height:68px;object-fit:cover;border-radius:12px;border:1px solid rgba(255,255,255,0.2);" />';
      }).join('') + '</div>'
    : '';
  const actionBtn = isPreview
    ? '<button type="button" id="btn-back-edit" class="btn-glow">← BACK TO EDIT PAGE</button>'
    : '<button type="button" class="btn-glow" onclick="this.textContent=\'♥ VIBE SENT\'">I\'M DOWN 4 THIS</button>';

  return [
    '<div class="drop-card" style="' + bg + '">',
    '<div class="drop-overlay">',
    '<h3 style="font-size:23px;font-weight:800;">' + title + '</h3>',
    '<p style="color:#d4d8e2;font-size:13px;margin:6px 0 10px;">' + sub + '</p>',
    '<div class="anthem-bar"><div class="anthem-fill"></div><span class="anthem-text">♪ ' + escapeHtml(p.anthem || 'No Anthem Set') + '</span></div>',
    player,
    gallery,
    actionBtn,
    '</div></div>'
  ].join('');
}
function renderDrop() {
  if (!currentUser) { renderAuthScreen(); return; }
  let html = '<h2 style="text-align:center;margin-bottom:16px;font-size:21px;">Today\'s Curated Drop</h2>';
  if (!myVibeProfile.gender) {
    html += '<div class="card" style="text-align:center;padding:24px 18px;border:1px solid #ff1e8a;"><h3>Set Your Vibe First</h3><p style="color:#9aa0b2;font-size:13px;margin-top:6px;">Pick your gender and who you are Down 4 in <b>My Vibe</b> so we only show mutual matches.</p></div>';
  } else if (liveDrops.length === 0) {
    html += '<div class="card" style="text-align:center;padding:28px 18px;"><h3>No Live Drops Yet</h3><p style="color:#9aa0b2;font-size:13px;margin-top:6px;">No matching members nearby yet. Check back soon!</p></div>';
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
      const tag = p.poster_gender ? ' • ' + escapeHtml(p.poster_gender) : '';
      html += '<div class="card"><span style="color:#4dd0e1;font-size:11px;font-weight:800;">' + escapeHtml(p.category) + tag + '</span><h3 style="margin:6px 0;">' + escapeHtml(p.title) + '</h3><p style="color:#9aa0b2;font-size:13px;">' + escapeHtml(p.plan_time) + '</p></div>';
    });
  }
  container.innerHTML = html;

  document.getElementById('btn-open-plan').onclick = async function() {
    if (!myVibeProfile.gender) { alert('Please select your gender in My Vibe before posting a plan.'); return; }
    const title = prompt('What are you down 4? (e.g., Iced coffee & vinyl hunting)');
    if (!title || !title.trim() || !sbClient) return;
    const exp = new Date(Date.now() + 86400000).toISOString();
    const res = await sbClient.from('down4_plans').insert([{
      user_id: currentUser.id, category: 'HANGOUT', title: title.trim(), plan_time: 'Tonight',
      expires_at: exp, poster_gender: myVibeProfile.gender, poster_interested_in: myVibeProfile.interestedIn
    }]).select();
    if (res.error) { alert('Could not post plan: ' + res.error.message); return; }
    if (res.data && res.data.length > 0) livePlans.unshift(res.data.item ? res.data.item(0) : res.data);
    renderPlans();
  };
}
async function uploadProfilePhoto(file) {
  if (!file || !sbClient || !currentUser) return;
  const uploadBtn = document.getElementById('btn-upload-photo');
  if (uploadBtn) { uploadBtn.disabled = true; uploadBtn.textContent = 'UPLOADING...'; }
  try {
    const ext = (file.name && file.name.indexOf('.') !== -1) ? file.name.split('.').pop().toLowerCase() : 'jpg';
    const path = currentUser.id + '/' + Date.now() + '.' + ext;
    const upRes = await sbClient.storage.from('down4-photos').upload(path, file, { cacheControl: '3600', upsert: true });
    if (upRes.error) { alert('Upload failed: ' + upRes.error.message); return; }
    const pub = sbClient.storage.from('down4-photos').getPublicUrl(path);
    const url = pub.data.publicUrl;
    myVibeProfile.avatarUrl = url;
    if (myVibeProfile.galleryUrls.indexOf(url) === -1) myVibeProfile.galleryUrls.push(url);
    await saveFullProfile(true);
  } catch (err) {
    alert('Photo error: ' + (err && err.message ? err.message : 'Upload failed'));
  } finally {
    if (document.getElementById('btn-upload-photo')) {
      document.getElementById('btn-upload-photo').disabled = false;
      document.getElementById('btn-upload-photo').textContent = '+ UPLOAD PHOTO';
    }
  }
}

async function saveFullProfile(silent) {
  if (!sbClient || !currentUser) return;
  const nameEl = document.getElementById('my-display-name');
  if (nameEl) {
    const parsedAge = parseInt(document.getElementById('my-age').value, 10);
    if (!parsedAge || parsedAge < 18) {
      alert('Down4 is strictly 18+ adults only. Please enter a valid age (18 or older).');
      return;
    }
    if (!myVibeProfile.gender) {
      alert('Please select your gender (Woman, Man, or Non-binary) before saving.');
      return;
    }
    myVibeProfile.name = nameEl.value.trim();
    myVibeProfile.age = parsedAge;
    myVibeProfile.city = document.getElementById('my-city').value.trim();
    myVibeProfile.bio = document.getElementById('my-bio').value.trim();
    myVibeProfile.anthem = document.getElementById('my-song-title').value.trim();
    myVibeProfile.youtubeUrl = document.getElementById('my-song-url').value.trim();
  }

  const res = await sbClient.from('down4_profiles').upsert([{
    id: currentUser.id, display_name: myVibeProfile.name || 'Member', age: myVibeProfile.age || 18,
    city: myVibeProfile.city, gender: myVibeProfile.gender, interested_in: myVibeProfile.interestedIn,
    bio: myVibeProfile.bio, anthem: myVibeProfile.anthem, youtube_url: myVibeProfile.youtubeUrl,
    avatar_url: myVibeProfile.avatarUrl, gallery_urls: myVibeProfile.galleryUrls
  }]);
  if (res.error) { alert('Save error: ' + res.error.message); return; }
  await loadSupabaseData();
  if (!silent) alert('Profile saved live!');
  renderProfile();
}

async function deleteAccountPermanently() {
  if (!sbClient || !currentUser) return;
  if (!confirm('Permanently delete your Down4 account, photos, and profile? This cannot be undone.')) return;
  const res = await sbClient.rpc('delete_own_account');
  if (res.error) { alert('Error: ' + res.error.message); return; }
  await sbClient.auth.signOut();
  currentUser = null;
  alert('Your account has been permanently deleted.');
  renderAuthScreen();
}
function renderChats() {
  if (!currentUser) { renderAuthScreen(); return; }
  container.innerHTML = '<h2 style="font-size:20px;margin-bottom:12px;">Active Chats (0/3 Slots)</h2><div class="card" style="text-align:center;padding:28px 18px;"><h3>No Active Chats Yet</h3><p style="color:#9aa0b2;font-size:13px;margin-top:6px;">Matches and plan requests appear here.</p></div>';
}

function buildPillRow(label, options, selectedVal, cssClass) {
  const btns = options.map(function(opt) {
    const active = selectedVal === opt;
    const style = active
      ? 'background:rgba(255,30,138,0.22);border:1.5px solid #ff1e8a;color:#fff;box-shadow:0 0 12px rgba(255,30,138,0.45);'
      : 'background:rgba(77,208,225,0.08);border:1px solid rgba(77,208,225,0.45);color:#9aa0b2;';
    return '<button type="button" class="' + cssClass + '" data-val="' + opt + '" style="' + style + 'padding:7px 14px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;">' + opt + '</button>';
  }).join('');
  return '<div style="margin-top:12px;text-align:left;"><p style="font-size:11px;font-weight:800;letter-spacing:1px;color:#4dd0e1;margin-bottom:6px;">' + label + '</p><div style="display:flex;gap:8px;flex-wrap:wrap;">' + btns + '</div></div>';
}

function renderProfile() {
  if (!currentUser) { renderAuthScreen(); return; }
  if (isPreviewingMyPage) {
    const previewObj = {
      display_name: myVibeProfile.name, age: myVibeProfile.age, city: myVibeProfile.city,
      gender: myVibeProfile.gender, bio: myVibeProfile.bio, anthem: myVibeProfile.anthem,
      youtube_url: myVibeProfile.youtubeUrl, avatar_url: myVibeProfile.avatarUrl, gallery_urls: myVibeProfile.galleryUrls
    };
    container.innerHTML = '<p style="text-align:center;color:#4dd0e1;font-size:12px;margin-bottom:10px;">PUBLIC VIEW — HOW OTHERS SEE YOU</p>' + buildPublicProfileCard(previewObj, true);
    document.getElementById('btn-back-edit').onclick = function() { isPreviewingMyPage = false; renderProfile(); };
    return;
  }

  const mainPic = myVibeProfile.avatarUrl || 'down4-logo.png';
  const ytId = extractYouTubeId(myVibeProfile.youtubeUrl);
  const player = ytId ? '<div style="margin-top:12px;border-radius:14px;overflow:hidden;border:1px solid #4dd0e1;"><iframe width="100%" height="84" src="' + getYoutubeEmbedBase() + ytId + '" frameborder="0" allow="encrypted-media"></iframe></div>' : '';
  const thumbs = myVibeProfile.galleryUrls.map(function(u, idx) {
    const borderStyle = u === myVibeProfile.avatarUrl ? '2px solid #ff1e8a' : '1px solid #4dd0e1';
    return '<img src="' + escapeHtml(u) + '" data-idx="' + idx + '" class="vibe-thumb" style="width:74px;height:74px;object-fit:cover;border-radius:12px;border:' + borderStyle + ';cursor:pointer;" />';
  }).join('');

  const genderPills = buildPillRow('I AM', ['Woman', 'Man', 'Non-binary'], myVibeProfile.gender, 'gender-pill');
  const prefPills = buildPillRow('DOWN 4', ['Women', 'Men', 'Everyone'], myVibeProfile.interestedIn, 'pref-pill');

  container.innerHTML = [
    '<div class="card" style="text-align:center;">',
    '<div style="display:flex;justify-content:space-between;align-items:center;"><span style="font-size:10px;font-weight:800;color:#ff1e8a;border:1px solid #ff1e8a;padding:3px 8px;border-radius:999px;">18+ ONLY</span><button type="button" id="btn-view-public" style="background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:6px 12px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;">👁 VIEW MY PAGE</button></div>',
    '<img id="profile-main-avatar" src="' + escapeHtml(mainPic) + '" alt="Profile" style="width:96px;height:96px;object-fit:cover;border-radius:24px;margin:10px 0;border:2px solid #ff1e8a;box-shadow:0 0 18px rgba(255,30,138,0.4);cursor:pointer;" />',
    '<h2>Build My Page</h2>',
    '<p style="color:#4dd0e1;font-size:12px;margin:4px 0 12px;">' + escapeHtml(currentUser.email) + '</p>',
    '<button type="button" id="btn-upload-photo" style="display:inline-block;background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:800;cursor:pointer;margin-bottom:10px;">+ UPLOAD PHOTO</button>',
    '<input id="photo-file-input" type="file" accept="image/*" style="position:absolute;left:-9999px;opacity:0;" />',
    '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:10px;">' + thumbs + '</div>',
    '<input id="my-display-name" class="neon-input" value="' + escapeHtml(myVibeProfile.name) + '" placeholder="Display Name" />',
    '<div style="display:flex;gap:8px;"><input id="my-age" class="neon-input" type="number" min="18" value="' + escapeHtml(myVibeProfile.age) + '" placeholder="Age (18+)" /><input id="my-city" class="neon-input" value="' + escapeHtml(myVibeProfile.city) + '" placeholder="City" /></div>',
    genderPills,
    prefPills,
    '<textarea id="my-bio" class="neon-input" rows="3" placeholder="Write your bio & what you are down for...">' + escapeHtml(myVibeProfile.bio) + '</textarea>',
    '<input id="my-song-title" class="neon-input" value="' + escapeHtml(myVibeProfile.anthem) + '" placeholder="Profile Anthem (Song — Artist)" />',
    '<input id="my-song-url" class="neon-input" value="' + escapeHtml(myVibeProfile.youtubeUrl) + '" placeholder="Paste YouTube link..." />',
    '<button type="button" id="btn-save-vibe" class="btn-glow">SAVE MY PAGE</button>',
    player,
    '<div style="margin-top:18px;display:flex;justify-content:space-between;align-items:center;padding-top:12px;border-top:1px solid rgba(255,255,255,0.08);">',
    '<button type="button" id="btn-signout" style="background:none;border:none;color:#9aa0b2;font-size:12px;cursor:pointer;">Sign Out</button>',
    '<button type="button" id="btn-delete-acct" style="background:none;border:none;color:#ff4d6d;font-size:12px;font-weight:700;cursor:pointer;">Delete Account</button>',
    '</div></div>'
  ].join('');
  document.querySelectorAll('.gender-pill').forEach(function(b) {
    b.onclick = function() { myVibeProfile.gender = b.getAttribute('data-val'); renderProfile(); };
  });
  document.querySelectorAll('.pref-pill').forEach(function(b) {
    b.onclick = function() { myVibeProfile.interestedIn = b.getAttribute('data-val'); renderProfile(); };
  });

  const fileInput = document.getElementById('photo-file-input');
  document.getElementById('btn-upload-photo').onclick = function() { fileInput.click(); };
  document.getElementById('profile-main-avatar').onclick = function() { fileInput.click(); };
  fileInput.onchange = function(e) {
    const file = e.target.files ? e.target.files.item(0) : null;
    if (file) uploadProfilePhoto(file);
  };

  document.querySelectorAll('.vibe-thumb').forEach(function(img) {
    img.onclick = async function() {
      const idx = parseInt(img.getAttribute('data-idx'), 10);
      if (!isNaN(idx) && myVibeProfile.galleryUrls.at(idx)) {
        myVibeProfile.avatarUrl = myVibeProfile.galleryUrls.at(idx);
        await saveFullProfile(true);
      }
    };
  });

  document.getElementById('btn-view-public').onclick = function() { isPreviewingMyPage = true; renderProfile(); };
  document.getElementById('btn-save-vibe').onclick = function() { saveFullProfile(false); };
  document.getElementById('btn-signout').onclick = async function() {
    if (sbClient) await sbClient.auth.signOut();
    currentUser = null;
    renderAuthScreen();
  };
  document.getElementById('btn-delete-acct').onclick = deleteAccountPermanently;
}

navButtons.forEach(function(btn) {
  btn.onclick = function() {
    if (!currentUser) { renderAuthScreen(); return; }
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
  if (!currentUser) { renderAuthScreen(); return; }
  if (sbClient) await sbClient.auth.signOut();
  currentUser = null;
  renderAuthScreen();
};

renderAuthScreen();

(function loadSupabaseSdk() {
  const s = document.createElement('script');
  const cdn = 'cdn.jsdelivr' + '.net';
  s.src = window.location.protocol + '//' + cdn + '/npm/@supabase/supabase-js@2';
  s.onload = function() {
    if (SUPABASE_URL.indexOf('https://') === 0 && window.supabase) {
      sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true }
      });
      sbClient.auth.getSession().then(async function(res) {
        if (!res.data || !res.data.session) { renderAuthScreen(); return; }
        const userRes = await sbClient.auth.getUser();
        const u = userRes.data ? userRes.data.user : null;
        if (u) {
          currentUser = u;
          setAuthStateUI(true);
          await loadSupabaseData();
          navButtons.forEach(function(b) { b.classList.remove('active'); });
          const dropTab = document.querySelector('[data-tab="drop"]');
          if (dropTab) dropTab.classList.add('active');
          renderDrop();
        } else {
          await sbClient.auth.signOut();
          renderAuthScreen();
        }
      });
    }
  };
  document.body.appendChild(s);
})();
