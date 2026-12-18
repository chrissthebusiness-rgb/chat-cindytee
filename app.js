// Chat CindyTee — frontend logic
const chatEl = document.getElementById('chat');
const welcomeEl = document.getElementById('welcome');
const form = document.getElementById('composer');
const input = document.getElementById('input');
const sendBtn = document.getElementById('sendBtn');
const newChatBtn = document.getElementById('newChatBtn');
const mascotTpl = document.getElementById('cindy-mascot');
document.querySelectorAll('[data-mascot]').forEach(slot => {
  const el = mascotTpl.content.firstElementChild.cloneNode(true);
  el.classList.add(slot.dataset.mascot);
  slot.replaceWith(el);
});
const mascots = [...document.querySelectorAll('.mascot')];

const STORE_KEY = 'cindyt_history_v1';
let history = loadHistory();
let busy = false;

// ---------- persistence ----------
function loadHistory() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(-40) : [];
  } catch { return []; }
}
function saveHistory() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(history)); } catch {}
}

// ---------- rendering ----------
function scrollBottom() {
  requestAnimationFrame(() => { chatEl.scrollTop = chatEl.scrollHeight; });
}

// Minimal, safe formatting for CindyTee's replies: escape HTML first, then **bold** and *italic*
function formatReply(text) {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
}

function addBubble(role, text) {
  welcomeEl.style.display = 'none';
  const div = document.createElement('div');
  div.className = 'msg ' + (role === 'user' ? 'me' : 'her');
  if (role === 'user') div.textContent = text;
  else div.innerHTML = formatReply(text);
  chatEl.appendChild(div);
  scrollBottom();
  return div;
}

function addTyping() {
  welcomeEl.style.display = 'none';
  const div = document.createElement('div');
  div.className = 'msg her typing';
  div.innerHTML = '<span></span><span></span><span></span>';
  chatEl.appendChild(div);
  scrollBottom();
  return div;
}

function renderHistory() {
  chatEl.querySelectorAll('.msg').forEach(n => n.remove());
  if (history.length === 0) {
    welcomeEl.style.display = '';
    return;
  }
  welcomeEl.style.display = 'none';
  for (const m of history) addBubble(m.role === 'user' ? 'user' : 'assistant', m.content);
}

// ---------- chat ----------
async function send(text) {
  const content = text.trim();
  if (!content || busy) return;

  busy = true;
  sendBtn.disabled = true;
  input.value = '';

  addBubble('user', content);
  history.push({ role: 'user', content });
  saveHistory();

  const typing = addTyping();

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history }),
    });
    const data = await res.json();

    typing.remove();

    if (!res.ok || !data.reply) {
      addBubble('assistant', "Hmm, my brain glitched for a sec 💭 Try again?");
      // roll back the failed turn so retry works cleanly
      history.pop();
      saveHistory();
      return;
    }

    addBubble('assistant', data.reply);
    pulseMascot();
    history.push({ role: 'assistant', content: data.reply });
    saveHistory();
  } catch {
    typing.remove();
    addBubble('assistant', "I couldn't reach the internet 💔 Check your connection and try again.");
    history.pop();
    saveHistory();
  } finally {
    busy = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

form.addEventListener('submit', e => { e.preventDefault(); send(input.value); });

document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => send(chip.textContent));
});

newChatBtn.addEventListener('click', () => {
  if (busy) return;
  history = [];
  saveHistory();
  chatEl.querySelectorAll('.msg').forEach(n => n.remove());
  welcomeEl.style.display = '';
  input.focus();
});

// ---------- mascot life ----------
// Mascots do a little happy bounce when CindyTee replies
function pulseMascot() {
  mascots.forEach(m => {
    m.classList.remove('bounce');
    m.getBoundingClientRect();
    m.classList.add('bounce');
  });
};

// ---------- PWA ----------
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

// "Get the app" button: uses the browser's install prompt when available, otherwise shows instructions.
const installBtn = document.getElementById('installBtn');
const installHelp = document.getElementById('installHelp');
const ua = navigator.userAgent;
const os = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && navigator.maxTouchPoints > 1) ? 'ios'
  : /Android/.test(ua) ? 'android' : 'desktop';
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let installPrompt = null;

if (!isInstalled()) installBtn.hidden = false;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
window.addEventListener('appinstalled', () => { installBtn.hidden = true; installPrompt = null; });

installBtn.addEventListener('click', async () => {
  if (installPrompt) {
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') installBtn.hidden = true;
    installPrompt = null;
    return;
  }
  installHelp.querySelectorAll('[data-os]').forEach(el => { el.hidden = el.dataset.os !== os; });
  installHelp.showModal();
});

// ---------- boot ----------
renderHistory();
input.focus();
