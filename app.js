const SUPABASE_URL = 'https://kidnwdpvwxziwqhdcwwb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpZG53ZHB2d3h6aXdxaGRjd3diIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NDY2NzMsImV4cCI6MjExMTUyMjY3M30.ZMc-tZIzg1QpEFaC5FEzjrVRQEoED9ZnIgh37PyPaE0';

let sbClient = null;
let currentUser = null;
let liveDrops = [];
let livePlans = [];
let liveChats = [];
let activeChatId = null;
let isPreviewingMyPage = false;

const VIBE_TAG_OPTIONS = [
  'Coffee Runs', 'Late Night Drives', 'Live Music', 'Thrift & Vinyl',
  'Foodie', 'Drinks & Rooftops', 'Outdoors', 'Spontaneous'
];

const myVibeProfile = {
  name: '',
  age: '',
  city: '',
  gender: '',
  interestedIn: 'Everyone',
  vibeTags: [],
  blockedUsers: [],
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
  if (!isLoggedIn) navButtons.forEach(function(b) { b.classList.remove('active'); });
}
function openLegalModal(title, bodyText) {
  const existing = document.getElementById('legal-modal');
  if (existing) existing.remove();
  const modal = document.createElement('div');
  modal.id = 'legal-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);display:flex;justify-content:center;align-items:center;padding:18px;z-index:50;';
  modal.innerHTML = [
    '<div class="card" style="max-width:390px;width:100%;max-height:80vh;overflow-y:auto;border:1px solid #4dd0e1;">',
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">',
    '<h3 style="font-size:17px;color:#4dd0e1;">' + escapeHtml(title) + '</h3>',
    '<button type="button" id="close-legal-modal" style="background:none;border:none;color:#ff1e8a;font-size:18px;font-weight:900;cursor:pointer;">✕</button>',
    '</div>',
    '<p style="color:#d4d8e2;font-size:13px;line-height:1.55;white-space:pre-line;">' + escapeHtml(bodyText) + '</p>',
    '</div>'
  ].join('');
  document.body.appendChild(modal);
  document.getElementById('close-legal-modal').onclick = function() { modal.remove(); };
  modal.onclick = function(e) { if (e.target === modal) modal.remove(); };
}
function renderAuthScreen() {
  currentUser = null;
  activeChatId = null;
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
    '<p style="color:#9aa0b2;font-size:11px;line-height:1.5;margin-top:16px;">',
    '18+ Adults Only. By continuing, you agree to our ',
    '<span id="link-terms" style="color:#4dd0e1;text-decoration:underline;cursor:pointer;">Terms</span>, ',
    '<span id="link-privacy" style="color:#4dd0e1;text-decoration:underline;cursor:pointer;">Privacy Policy</span>, and ',
    '<span id="link-safety" style="color:#ff1e8a;text-decoration:underline;cursor:pointer;">Meetup Safety Tips</span>.</p>',
    '<p style="color:#7e8391;font-size:10px;margin-top:10px;">Support & Safety: down4support@lexsocial.space • © 2026 Down4</p>',
    '<div style="margin-top:12px;"><span style="display:inline-block;font-size:10px;font-weight:700;letter-spacing:1px;color:#4dd0e1;background:rgba(77,208,225,0.08);border:1px solid rgba(77,208,225,0.3);padding:4px 12px;border-radius:999px;">Powered by <span style="color:#ff1e8a;font-weight:800;">LeX Social</span></span></div>',
    '</div>'
  ].join('');

  document.getElementById('link-terms').onclick = function() {
    openLegalModal('Terms of Service (18+)', '1. Eligibility: You must be at least 18 years old to use Down4.\n2. Respectful Conduct: Harassment, hate speech, nudity, spam, or impersonation will result in permanent removal.\n3. Your Content: Only upload photos you own or have permission to share.');
  };
  document.getElementById('link-privacy').onclick = function() {
    openLegalModal('Privacy Policy', 'We collect your email, profile details, and uploaded photos solely to operate your Down4 account and match you with nearby members. You can permanently delete your account, photos, and profile data anytime from the My Vibe tab.');
  };
  document.getElementById('link-safety').onclick = function() {
    openLegalModal('In-Person Meetup Safety', 'Down4 does not conduct criminal background checks on users.\n• Always meet in busy, public places for first hangouts.\n• Tell a trusted friend where you are going and who you are meeting.\n• Arrange your own transportation and trust your instincts.');
  };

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
  const myRes = await sbClient.from('down4_profiles').select('*').eq('id', currentUser.id).maybeSingle();
  if (myRes.data) {
    myVibeProfile.name = myRes.data.display_name || '';
    myVibeProfile.age = myRes.data.age || '';
    myVibeProfile.city = myRes.data.city || '';
    myVibeProfile.gender = myRes.data.gender || '';
    myVibeProfile.interestedIn = myRes.data.interested_in || 'Everyone';
    myVibeProfile.vibeTags = Array.isArray(myRes.data.vibe_tags) ? myRes.data.vibe_tags : [];
    myVibeProfile.blockedUsers = Array.isArray(myRes.data.blocked_users) ? myRes.data.blocked_users : [];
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
      if (myVibeProfile.blockedUsers.indexOf(p.id) !== -1) return false;
      return isMutualVibeMatch(myVibeProfile.gender, myVibeProfile.interestedIn, p.gender, p.interested_in);
    });
  }

  const planRes = await sbClient.from('down4_plans').select('*').order('created_at', { ascending: false });
  if (planRes.data) {
    livePlans = planRes.data.filter(function(pl) {
      if (pl.user_id === currentUser.id) return true;
      if (myVibeProfile.blockedUsers.indexOf(pl.user_id) !== -1) return false;
      return isMutualVibeMatch(myVibeProfile.gender, myVibeProfile.interestedIn, pl.poster_gender, pl.poster_interested_in);
    });
  }

  const chatRes = await sbClient.from('down4_chats').select('*').or('user_a.eq.' + currentUser.id + ',user_b.eq.' + currentUser.id).order('created_at', { ascending: false });
  if (chatRes.data) {
    liveChats = chatRes.data.filter(function(c) {
      const otherId = c.user_a === currentUser.id ? c.user_b : c.user_a;
      return myVibeProfile.blockedUsers.indexOf(otherId) === -1;
    });
  }
}
async function handleBlockOrReport(targetId, targetName) {
  if (!sbClient || !currentUser || !targetId) return;
  const choice = prompt('Safety Options for ' + (targetName || 'User') + ':\nType 1 to BLOCK user\nType 2 to REPORT & BLOCK user');
  if (choice !== '1' && choice !== '2') return;

  if (choice === '2') {
    const reason = prompt('Reason for report (e.g., Spam, Fake profile, Harassment):') || 'Reported by user';
    await sbClient.from('down4_reports').insert([{
      reporter_id: currentUser.id, reported_id: targetId, reason: reason.trim()
    }]);
  }

  if (myVibeProfile.blockedUsers.indexOf(targetId) === -1) {
    myVibeProfile.blockedUsers.push(targetId);
    await sbClient.from('down4_profiles').update({ blocked_users: myVibeProfile.blockedUsers }).eq('id', currentUser.id);
  }
  alert(choice === '2' ? 'User reported and blocked.' : 'User blocked.');
  await loadSupabaseData();
  renderDrop();
}

function buildPublicProfileCard(p, isPreview) {
  const bg = p.avatar_url ? 'background-image:url(\'' + escapeHtml(p.avatar_url) + '\');' : '';
  const genderTag = p.gender ? ' • ' + escapeHtml(p.gender) : '';
  const title = escapeHtml(p.display_name || 'Member') + (p.age ? ', ' + escapeHtml(p.age) : '') + genderTag;
  const sub = (p.city ? escapeHtml(p.city) + ' • ' : '') + escapeHtml(p.bio || 'No bio added yet.');
  const tagsHtml = (Array.isArray(p.vibe_tags) && p.vibe_tags.length > 0)
    ? '<div style="margin:6px 0;">' + p.vibe_tags.map(function(t) { return '<span class="vibe-tag">' + escapeHtml(t) + '</span>'; }).join('') + '</div>'
    : '';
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
  const safetyBtn = (!isPreview && p.id)
    ? '<button type="button" class="btn-safety-menu" data-uid="' + escapeHtml(p.id) + '" data-uname="' + escapeHtml(p.display_name || 'Member') + '" style="position:absolute;top:14px;right:14px;background:rgba(5,5,8,0.75);border:1px solid rgba(255,255,255,0.25);color:#fff;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:800;cursor:pointer;">•••</button>'
    : '';
  const actionBtn = isPreview
    ? '<button type="button" id="btn-back-edit" class="btn-glow">← BACK TO EDIT PAGE</button>'
    : '<button type="button" class="btn-glow btn-down4-card" data-uid="' + escapeHtml(p.id) + '" data-uname="' + escapeHtml(p.display_name || 'Member') + '">I\'M DOWN 4 THIS</button>';

  return [
    '<div class="drop-card" style="' + bg + '">',
    safetyBtn,
    '<div class="drop-overlay">',
    '<h3 style="font-size:23px;font-weight:800;">' + title + '</h3>',
    '<p style="color:#d4d8e2;font-size:13px;margin:6px 0 8px;">' + sub + '</p>',
    tagsHtml,
    '<div class="anthem-bar"><div class="anthem-fill"></div><span class="anthem-text">♪ ' + escapeHtml(p.anthem || 'No Anthem Set') + '</span></div>',
    player,
    gallery,
    actionBtn,
    '</div></div>'
  ].join('');
}
async function startOrOpenChat(targetId, targetName, topic) {
  if (!sbClient || !currentUser || !targetId) return;
  if (targetId === currentUser.id) { alert('That is your own post!'); return; }

  let existing = liveChats.find(function(c) {
    return (c.user_a === currentUser.id && c.user_b === targetId) ||
           (c.user_b === currentUser.id && c.user_a === targetId);
  });

  if (!existing) {
    if (liveChats.length >= 3) {
      alert('You already have 3/3 active chat slots full! Close an existing chat in the Chats tab first.');
      return;
    }
    const myName = myVibeProfile.name || currentUser.email.split('@') || 'Member';
    const res = await sbClient.from('down4_chats').insert([{
      user_a: currentUser.id,
      user_b: targetId,
      user_a_name: myName,
      user_b_name: targetName || 'Member',
      topic: topic || 'Down4 Vibe'
    }]).select();
    if (res.error) { alert('Could not open chat: ' + res.error.message); return; }
    if (res.data && res.data.length > 0) {
      existing = res.data.item ? res.data.item(0) : res.data;
      liveChats.unshift(existing);
    }
  }

  if (existing) {
    activeChatId = existing.id;
    navButtons.forEach(function(b) { b.classList.remove('active'); });
    const chatTab = document.querySelector('[data-tab="chats"]');
    if (chatTab) chatTab.classList.add('active');
    renderChats();
  }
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

  document.querySelectorAll('.btn-down4-card').forEach(function(btn) {
    btn.onclick = function() {
      startOrOpenChat(btn.getAttribute('data-uid'), btn.getAttribute('data-uname'), 'Daily Drop Vibe');
    };
  });
  document.querySelectorAll('.btn-safety-menu').forEach(function(btn) {
    btn.onclick = function() {
      handleBlockOrReport(btn.getAttribute('data-uid'), btn.getAttribute('data-uname'));
    };
  });
}
function renderPlans() {
  if (!currentUser) { renderAuthScreen(); return; }
  let html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="font-size:20px;">Live Down4 Board</h2><button type="button" id="btn-open-plan" style="background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:7px 14px;border-radius:999px;font-weight:800;font-size:12px;cursor:pointer;">+ POST PLAN</button></div>';

  if (livePlans.length === 0) {
    html += '<div class="card" style="text-align:center;padding:28px 18px;"><h3>No Active Plans Yet</h3><p style="color:#9aa0b2;font-size:13px;margin-top:6px;">Tap + POST PLAN to post what you are down for.</p></div>';
  } else {
    livePlans.forEach(function(p) {
      const isMine = p.user_id === currentUser.id;
      const meta = (p.poster_name || 'Member') + (p.poster_gender ? ' • ' + p.poster_gender : '') + ' • ' + (p.plan_time || 'Tonight');
      const action = isMine
        ? '<span style="display:inline-block;margin-top:10px;font-size:11px;color:#9aa0b2;">Your live plan</span>'
        : '<button type="button" class="btn-glow btn-join-plan" data-uid="' + escapeHtml(p.user_id) + '" data-uname="' + escapeHtml(p.poster_name || 'Member') + '" data-topic="' + escapeHtml(p.title) + '" style="margin-top:12px;padding:11px;font-size:12px;">I\'M DOWN 4 THIS PLAN</button>';
      html += '<div class="card"><div style="display:flex;justify-content:space-between;"><span style="color:#4dd0e1;font-size:11px;font-weight:800;">' + escapeHtml(p.category) + '</span><span style="color:#9aa0b2;font-size:11px;">' + escapeHtml(meta) + '</span></div><h3 style="margin:6px 0;">' + escapeHtml(p.title) + '</h3>' + action + '</div>';
    });
  }

  html += [
    '<div id="plan-drawer-backdrop" class="drawer-backdrop">',
    '<div class="plan-drawer">',
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><h3>Post What You\'re Down 4</h3><button type="button" id="btn-close-plan" style="background:none;border:none;color:#ff1e8a;font-size:18px;font-weight:900;cursor:pointer;">✕</button></div>',
    '<select id="plan-cat" class="neon-input"><option value="COFFEE">☕ COFFEE RUN</option><option value="DRINKS">🍸 DRINKS & NIGHTLIFE</option><option value="FOOD">🍜 FOOD & BITES</option><option value="MUSIC">🎵 LIVE MUSIC / EVENT</option><option value="OUTDOORS">🌲 OUTDOORS / WALK</option><option value="HANGOUT">✨ CHILL HANGOUT</option></select>',
    '<input id="plan-title" class="neon-input" placeholder="What are we doing? (e.g., Iced coffee & vinyl hunting)" />',
    '<input id="plan-time" class="neon-input" value="Tonight" placeholder="When? (e.g., Tonight at 8, Tomorrow)" />',
    '<button type="button" id="btn-submit-plan" class="btn-glow">POST TO BOARD</button>',
    '</div></div>'
  ].join('');

  container.innerHTML = html;

  const backdrop = document.getElementById('plan-drawer-backdrop');
  document.getElementById('btn-open-plan').onclick = function() {
    if (!myVibeProfile.gender) { alert('Select your gender in My Vibe before posting a plan.'); return; }
    backdrop.classList.add('open');
  };
  document.getElementById('btn-close-plan').onclick = function() { backdrop.classList.remove('open'); };
  document.getElementById('btn-submit-plan').onclick = async function() {
    const title = document.getElementById('plan-title').value.trim();
    const cat = document.getElementById('plan-cat').value;
    const when = document.getElementById('plan-time').value.trim() || 'Tonight';
    if (!title || !sbClient) { alert('Enter what you want to do first.'); return; }
    const exp = new Date(Date.now() + 86400000).toISOString();
    const res = await sbClient.from('down4_plans').insert([{
      user_id: currentUser.id, category: cat, title: title, plan_time: when, expires_at: exp,
      poster_name: myVibeProfile.name || 'Member', poster_city: myVibeProfile.city,
      poster_gender: myVibeProfile.gender, poster_interested_in: myVibeProfile.interestedIn
    }]).select();
    if (res.error) { alert('Could not post plan: ' + res.error.message); return; }
    if (res.data && res.data.length > 0) livePlans.unshift(res.data.item ? res.data.item(0) : res.data);
    renderPlans();
  };

  document.querySelectorAll('.btn-join-plan').forEach(function(btn) {
    btn.onclick = function() {
      startOrOpenChat(btn.getAttribute('data-uid'), btn.getAttribute('data-uname'), 'Plan: ' + btn.getAttribute('data-topic'));
    };
  });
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
async function renderChats() {
  if (!currentUser) { renderAuthScreen(); return; }
  if (activeChatId) {
    const chat = liveChats.find(function(c) { return c.id === activeChatId; });
    if (!chat) { activeChatId = null; renderChats(); return; }
    const otherName = chat.user_a === currentUser.id ? chat.user_b_name : chat.user_a_name;
    const msgRes = await sbClient.from('down4_messages').select('*').eq('thread_id', chat.id).order('created_at', { ascending: true });
    const msgs = msgRes.data || [];
    const bubbles = msgs.length === 0
      ? '<p style="text-align:center;color:#9aa0b2;font-size:13px;padding:24px 0;">Say hey and lock in the plan!</p>'
      : msgs.map(function(m) {
          const mine = m.sender_id === currentUser.id;
          const align = mine ? 'flex-end' : 'flex-start';
          const bg = mine ? 'rgba(255,30,138,0.22);border:1px solid #ff1e8a;' : 'rgba(77,208,225,0.12);border:1px solid rgba(77,208,225,0.45);';
          return '<div style="display:flex;justify-content:' + align + ';margin-bottom:8px;"><div style="max-width:78%;padding:10px 14px;border-radius:16px;font-size:13px;background:' + bg + '">' + escapeHtml(m.body) + '</div></div>';
        }).join('');

    container.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">',
      '<button type="button" id="btn-back-chats" style="background:none;border:none;color:#4dd0e1;font-weight:800;font-size:13px;cursor:pointer;">← SLOTS</button>',
      '<div style="text-align:center;"><h3>' + escapeHtml(otherName) + '</h3><p style="font-size:11px;color:#9aa0b2;">' + escapeHtml(chat.topic) + '</p></div>',
      '<button type="button" id="btn-end-chat" style="background:none;border:none;color:#ff4d6d;font-size:11px;font-weight:700;cursor:pointer;">FREE SLOT</button>',
      '</div>',
      '<div class="card" style="min-height:260px;max-height:52vh;overflow-y:auto;">' + bubbles + '</div>',
      '<div style="display:flex;gap:8px;"><input id="chat-msg-input" class="neon-input" style="margin-top:0;" placeholder="Message ' + escapeHtml(otherName) + '..." /><button type="button" id="btn-send-msg" class="btn-glow" style="width:auto;margin-top:0;padding:0 18px;">SEND</button></div>'
    ].join('');

    document.getElementById('btn-back-chats').onclick = function() { activeChatId = null; renderChats(); };
    document.getElementById('btn-end-chat').onclick = async function() {
      if (!confirm('Close this chat and free up your slot?')) return;
      await sbClient.from('down4_chats').delete().eq('id', chat.id);
      liveChats = liveChats.filter(function(c) { return c.id !== chat.id; });
      activeChatId = null;
      renderChats();
    };
    const sendFn = async function() {
      const inp = document.getElementById('chat-msg-input');
      const text = inp.value.trim();
      if (!text) return;
      inp.value = '';
      await sbClient.from('down4_messages').insert([{
        thread_id: chat.id, user_a: chat.user_a, user_b: chat.user_b, sender_id: currentUser.id, body: text
      }]);
      renderChats();
    };
    document.getElementById('btn-send-msg').onclick = sendFn;
    document.getElementById('chat-msg-input').onkeydown = function(e) { if (e.key === 'Enter') sendFn(); };
    return;
  }

  let html = '<h2 style="font-size:20px;margin-bottom:12px;">Active Chats (' + liveChats.length + '/3 Slots)</h2>';
  if (liveChats.length === 0) {
    html += '<div class="card" style="text-align:center;padding:28px 18px;"><h3>No Active Chats Yet</h3><p style="color:#9aa0b2;font-size:13px;margin-top:6px;">Tap <b>I\'M DOWN 4 THIS</b> on Daily Drop or a plan to open a chat slot.</p></div>';
  } else {
    liveChats.forEach(function(c) {
      const otherName = c.user_a === currentUser.id ? c.user_b_name : c.user_a_name;
      html += '<div class="card open-chat-row" data-cid="' + escapeHtml(c.id) + '" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;"><div><h3>' + escapeHtml(otherName) + '</h3><p style="color:#4dd0e1;font-size:12px;margin-top:4px;">' + escapeHtml(c.topic) + '</p></div><span style="color:#ff1e8a;font-weight:800;font-size:12px;">OPEN →</span></div>';
    });
  }
  container.innerHTML = html;
  document.querySelectorAll('.open-chat-row').forEach(function(row) {
    row.onclick = function() { activeChatId = row.getAttribute('data-cid'); renderChats(); };
  });
}

async function saveFullProfile(silent) {
  if (!sbClient || !currentUser) return;
  const nameEl = document.getElementById('my-display-name');
  if (nameEl) {
    const parsedAge = parseInt(document.getElementById('my-age').value, 10);
    if (!parsedAge || parsedAge < 18) { alert('Down4 is strictly 18+ adults only. Enter an age 18 or older.'); return; }
    if (!myVibeProfile.gender) { alert('Please select your gender (Woman, Man, or Non-binary) before saving.'); return; }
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
    vibe_tags: myVibeProfile.vibeTags, blocked_users: myVibeProfile.blockedUsers,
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

function buildPillRow(label, options, selectedList, cssClass) {
  const isArr = Array.isArray(selectedList);
  const btns = options.map(function(opt) {
    const active = isArr ? selectedList.indexOf(opt) !== -1 : selectedList === opt;
    const style = active
      ? 'background:rgba(255,30,138,0.22);border:1.5px solid #ff1e8a;color:#fff;box-shadow:0 0 12px rgba(255,30,138,0.45);'
      : 'background:rgba(77,208,225,0.08);border:1px solid rgba(77,208,225,0.45);color:#9aa0b2;';
    return '<button type="button" class="' + cssClass + '" data-val="' + opt + '" style="' + style + 'padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;">' + opt + '</button>';
  }).join('');
  return '<div style="margin-top:12px;text-align:left;"><p style="font-size:11px;font-weight:800;letter-spacing:1px;color:#4dd0e1;margin-bottom:6px;">' + label + '</p><div style="display:flex;gap:8px;flex-wrap:wrap;">' + btns + '</div></div>';
}

function renderProfile() {
  if (!currentUser) { renderAuthScreen(); return; }
  if (isPreviewingMyPage) {
    const previewObj = {
      display_name: myVibeProfile.name, age: myVibeProfile.age, city: myVibeProfile.city,
      gender: myVibeProfile.gender, vibe_tags: myVibeProfile.vibeTags, bio: myVibeProfile.bio,
      anthem: myVibeProfile.anthem, youtube_url: myVibeProfile.youtubeUrl,
      avatar_url: myVibeProfile.avatarUrl, gallery_urls: myVibeProfile.galleryUrls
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
    return '<div style="position:relative;display:inline-block;"><img src="' + escapeHtml(u) + '" data-idx="' + idx + '" class="vibe-thumb" style="width:74px;height:74px;object-fit:cover;border-radius:12px;border:' + borderStyle + ';cursor:pointer;" /><button type="button" class="del-thumb" data-idx="' + idx + '" style="position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:#ff1e8a;color:#fff;border:none;font-size:11px;font-weight:900;cursor:pointer;">✕</button></div>';
  }).join('');

  const genderPills = buildPillRow('I AM', ['Woman', 'Man', 'Non-binary'], myVibeProfile.gender, 'gender-pill');
  const prefPills = buildPillRow('DOWN 4', ['Women', 'Men', 'Everyone'], myVibeProfile.interestedIn, 'pref-pill');
  const tagPills = buildPillRow('MY VIBES (PICK UP TO 5)', VIBE_TAG_OPTIONS, myVibeProfile.vibeTags, 'tag-pill');

  container.innerHTML = [
    '<div class="card" style="text-align:center;">',
    '<div style="display:flex;justify-content:space-between;align-items:center;"><span style="font-size:10px;font-weight:800;color:#ff1e8a;border:1px solid #ff1e8a;padding:3px 8px;border-radius:999px;">18+ ONLY</span><button type="button" id="btn-view-public" style="background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:6px 12px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;">👁 VIEW MY PAGE</button></div>',
    '<img id="profile-main-avatar" src="' + escapeHtml(mainPic) + '" alt="Profile" style="width:96px;height:96px;object-fit:cover;border-radius:24px;margin:10px 0;border:2px solid #ff1e8a;box-shadow:0 0 18px rgba(255,30,138,0.4);cursor:pointer;" />',
    '<h2>Build My Page</h2>',
    '<p style="color:#4dd0e1;font-size:12px;margin:4px 0 12px;">' + escapeHtml(currentUser.email) + '</p>',
    '<button type="button" id="btn-upload-photo" style="display:inline-block;background:rgba(77,208,225,0.15);border:1px solid #4dd0e1;color:#4dd0e1;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:800;cursor:pointer;margin-bottom:10px;">+ UPLOAD PHOTO</button>',
    '<input id="photo-file-input" type="file" accept="image/*" style="position:absolute;left:-9999px;opacity:0;" />',
    '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-bottom:10px;">' + thumbs + '</div>',
    '<input id="my-display-name" class="neon-input" value="' + escapeHtml(myVibeProfile.name) + '" placeholder="Display Name" />',
    '<div style="display:flex;gap:8px;"><input id="my-age" class="neon-input" type="number" min="18" value="' + escapeHtml(myVibeProfile.age) + '" placeholder="Age (18+)" /><input id="my-city" class="neon-input" value="' + escapeHtml(myVibeProfile.city) + '" placeholder="City" /></div>',
    genderPills, prefPills, tagPills,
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
  document.querySelectorAll('.tag-pill').forEach(function(b) {
    b.onclick = function() {
      const val = b.getAttribute('data-val');
      const idx = myVibeProfile.vibeTags.indexOf(val);
      if (idx !== -1) myVibeProfile.vibeTags.splice(idx, 1);
      else if (myVibeProfile.vibeTags.length < 5) myVibeProfile.vibeTags.push(val);
      renderProfile();
    };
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
  document.querySelectorAll('.del-thumb').forEach(function(btn) {
    btn.onclick = async function(e) {
      e.stopPropagation();
      const idx = parseInt(btn.getAttribute('data-idx'), 10);
      const removed = myVibeProfile.galleryUrls.splice(idx, 1).at(0);
      if (myVibeProfile.avatarUrl === removed) myVibeProfile.avatarUrl = myVibeProfile.galleryUrls.at(0) || '';
      await saveFullProfile(true);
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
    activeChatId = null;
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
