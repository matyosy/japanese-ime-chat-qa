'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

const menu = $('.menu');
const nav = $('#smallnav');
function showNav(open) {
  nav.hidden = !open;
  menu.setAttribute('aria-expanded', String(open));
}
menu.hidden = false;
menu.addEventListener('click', () => showNav(nav.hidden));
document.addEventListener('click', e => { if (!menu.contains(e.target)) showNav(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !nav.hidden) { showNav(false); menu.focus(); }
});

function activate(group, selected) {
  for (const button of all(group + ' button')) {
    button.setAttribute('aria-pressed', String(button.id === selected));
  }
}
$('#modes').hidden = false;
for (const button of all('#modes button')) {
  button.addEventListener('click', () => {
    activate('#modes', button.id);
    $('#guide').hidden = button.id !== 'guided';
    $('#live').hidden = !$('#guide').hidden;
  });
}

// Guided replay. The original trace captures the restored draft. A follow-up
// manual check on this page captures the second send in the unfixed chat.
const steps = [
  ['Step 1 of 4', 'Use the button to type the sounds of the word “Japanese”.', 'Type nihongo', ''],
  ['Step 2 of 4', 'Both drafts show にほんご. Use Space to choose the written form.', 'Press Space', 'にほんご'],
  ['Step 3 of 4', 'The selected word is 日本語. Press Enter once to confirm the word.', 'Confirm with Enter', '日本語'],
  ['Step 4 of 4', 'Both drafts look the same. Did you spot the early send on the left?', 'Send with Enter', '日本語'],
  ['Complete', 'You meant to send once. Two copies went out before the fix and just one after.', 'Try again', '']
];
let step = 0;
function renderStep(n) {
  step = n;
  const [title, hint, action, draft] = steps[step];
  for (const item of all('.sequence li')) item.classList.toggle('active', Number(item.dataset.step) === step);
  for (const chat of all('.comparison .chat')) {
    const before = chat.classList.contains('before');
    const early = before && step >= 3;
    const history = chat.querySelector('.log ol');
    history.replaceChildren();
    // Enter 1 confirms in both chats. Enter 2 sends the current draft in both.
    for (const [kind, sent] of [['premature', early], ['intended', step === 4]]) {
      if (!sent) continue;
      const message = document.createElement('li');
      message.className = kind;
      message.textContent = '日本語';
      history.append(message);
    }
    chat.classList.toggle('early', early);
    chat.querySelector('.count b').textContent = String(history.childElementCount);
    const field = chat.querySelector('.draft');
    field.classList.toggle('composing', step === 1 || step === 2);
    field.classList.toggle('converting', step === 2);
    field.querySelector('span').textContent = draft;
  }
  $('#step').textContent = title;
  $('#hint').textContent = hint;
  $('#advance span').textContent = action;
  $('#advance use').setAttribute('href', step === 4 ? '#replay' : step >= 2 ? '#enter' : '#arrow');
}
$('#advance').disabled = false;
$('#advance').addEventListener('click', () => renderStep((step + 1) % steps.length));
$('#reset').addEventListener('click', () => renderStep(0));
renderStep(0);

// Live mode keeps a separate in-memory draft and history for each handler.
const input = $('#message');
const historyList = $('#history');
const emptyChat = () => ({ draft: '', messages: [], status: 'Waiting for Enter.' });
const chats = { before: emptyChat(), after: emptyChat() };
let version = 'before';
function addRow(text) {
  const li = document.createElement('li');
  li.textContent = text;
  historyList.append(li);
}
function showHistory() {
  historyList.scrollTop = historyList.scrollHeight;
  $('#total').textContent = String(chats[version].messages.length);
  $('#event').textContent = chats[version].status;
}
function loadChat() {
  const chat = chats[version];
  input.value = chat.draft;
  historyList.replaceChildren();
  chat.messages.forEach(addRow);
  showHistory();
}
for (const button of all('#versions button')) {
  button.addEventListener('click', () => {
    chats[version].draft = input.value;
    version = button.id;
    activate('#versions', version);
    loadChat();
  });
}
$('#clear').addEventListener('click', () => {
  chats[version] = emptyChat();
  loadChat();
});
input.addEventListener('input', () => { chats[version].draft = input.value; });
function send(event) {
  const chat = chats[version];
  const text = input.value.trim();
  if (!text) return false;
  if (event) event.preventDefault();
  chat.messages.push(text);
  addRow(text);
  input.value = chat.draft = '';
  return true;
}
function status(text) {
  chats[version].status = text;
  showHistory();
}
$('#send').addEventListener('click', () => {
  status(send() ? 'Sent with the button.' : 'Type a message first.');
  input.focus();
});
input.addEventListener('keydown', event => {
  const { code, key, isComposing, keyCode } = event;
  // Match the physical-key baseline and composition guard in the v2 sample.
  if (code !== 'Enter' && code !== 'NumpadEnter') {
    if (key === 'Enter') status('No physical Enter code. Use the Send button.');
    return;
  }
  const info = 'code = ' + code + ' · key = ' + key + ' · isComposing = ' + isComposing + ' · keyCode = ' + keyCode;
  if (version === 'after' && (isComposing || keyCode === 229 || key !== 'Enter')) {
    status('Kept in draft. ' + info);
    return;
  }
  status((send(event) ? 'Sent. ' : 'Empty draft. ') + info);
});

// Decorative line work scales with the hero. Draw only when the size changes.
const canvas = $('#waves');
function drawLines() {
  const {width, height} = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / 960, canvas.height / 600);
  const gradient = ctx.createLinearGradient(0, 0, 960, 0);
  gradient.addColorStop(0, 'rgba(153,249,188,0)');
  gradient.addColorStop(.16, 'rgba(153,249,188,.14)');
  gradient.addColorStop(.52, 'rgba(153,249,188,.36)');
  gradient.addColorStop(1, 'rgba(153,249,188,.12)');
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 1.05;
  for (let i = 0; i <= 38; i++) {
    const t = i / 38;
    ctx.beginPath();
    ctx.moveTo(0, 195 + t * 219);
    ctx.bezierCurveTo(166, 143 + t * 355, 232, 568 - t * 102, 425, 491 - t * 138);
    ctx.bezierCurveTo(623, 412 - t * 74, 671, 46 + t * 178, 960, 83 + t * 218);
    ctx.stroke();
  }
}
drawLines();
window.addEventListener('resize', drawLines);
