const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const messages = [];
const blogs = [
  { author: 'Admin', title: 'Добро пожаловать в Twrbo!', text: 'Наш ретро-мессенджер и платформа для блогов запущены!', time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) }
];

const htmlPage = `
<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <title>Twrbo — Ретро-сеть и мессенджер</title>
  <style>
    body { background: #1a1a2e; color: #e0e0e0; font-family: Verdana, Tahoma, sans-serif; font-size: 13px; margin: 0; padding: 0; }
    .header { background: #003399; color: #fff; padding: 12px 20px; border-bottom: 3px solid #ff6600; display: flex; justify-content: space-between; align-items: center; }
    .header h1 { margin: 0; font-size: 20px; letter-spacing: 1px; }
    .container { max-width: 960px; margin: 20px auto; display: flex; gap: 20px; padding: 0 15px; }
    .box { background: #16213e; border: 1px solid #0f3460; padding: 15px; border-radius: 4px; }
    .left-col { flex: 1; }
    .right-col { flex: 1.3; }
    h2 { background: #0f3460; color: #ff9900; font-size: 14px; padding: 6px 10px; margin: -15px -15px 15px -15px; border-bottom: 1px solid #ff6600; }
    #chat-box { height: 320px; overflow-y: auto; background: #0d1326; border: 1px solid #2a3b68; padding: 10px; margin-bottom: 10px; }
    .msg { margin-bottom: 8px; line-height: 1.4; }
    .msg b { color: #ff9900; }
    .msg span { color: #7788aa; font-size: 11px; }
    input, textarea, button { font-family: inherit; font-size: 13px; border-radius: 3px; border: 1px solid #3a4f80; padding: 7px; background: #0d1326; color: #fff; }
    input, textarea { width: 100%; box-sizing: border-box; margin-bottom: 8px; }
    button { background: #ff6600; color: #fff; border: none; font-weight: bold; cursor: pointer; padding: 8px 14px; }
    button:hover { background: #e65c00; }
    .blog-post { background: #0d1326; border-left: 3px solid #0066cc; padding: 10px; margin-bottom: 12px; }
    .blog-title { font-weight: bold; color: #66b3ff; font-size: 14px; margin-bottom: 4px; }
    .blog-meta { font-size: 11px; color: #8899bb; margin-bottom: 6px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>★ TWRBO.NET <span style="font-size:12px; font-weight:normal; color:#ffcc99;">— Ретро-мессенджер & Блоги</span></h1>
    <div>Онлайн: <b id="online-count">1</b></div>
  </div>
  <div class="container">
    <div class="left-col box">
      <h2>💬 Общий чат в реальном времени</h2>
      <input type="text" id="username" placeholder="Ваш никнейм..." maxlength="20">
      <div id="chat-box"></div>
      <div style="display:flex; gap:6px;">
        <input type="text" id="msg-input" placeholder="Написать сообщение..." style="margin:0;">
        <button onclick="sendMsg()">Отправить</button>
      </div>
    </div>
    <div class="right-col box">
      <h2>📝 Лента блогов и влогов</h2>
      <input type="text" id="blog-title" placeholder="Заголовок записи...">
      <textarea id="blog-text" rows="3" placeholder="О чем думаете? Можно вставить ссылку на видео..."></textarea>
      <button onclick="sendBlog()">Опубликовать в блог</button>
      <hr style="border:0; border-top:1px solid #2a3b68; margin:15px 0;">
      <div id="blogs-list"></div>
    </div>
  </div>

  <script src="/socket.io/socket.io.js"></script>
  <script>
    const socket = io();
    const chatBox = document.getElementById('chat-box');
    const blogsList = document.getElementById('blogs-list');
    const userInput = document.getElementById('username');
    
    userInput.value = localStorage.getItem('twrbo_nick') || 'Гость_' + Math.floor(Math.random()*900 + 100);
    userInput.addEventListener('change', () => localStorage.setItem('twrbo_nick', userInput.value));

    function addMsgToDOM(m) {
      const div = document.createElement('div');
      div.className = 'msg';
      div.innerHTML = '<span>[' + m.time + ']</span> <b>' + escapeHtml(m.user) + ':</b> ' + escapeHtml(m.text);
      chatBox.appendChild(div);
      chatBox.scrollTop = chatBox.scrollHeight;
    }

    function addBlogToDOM(b) {
      const div = document.createElement('div');
      div.className = 'blog-post';
      div.innerHTML = '<div class="blog-title">' + escapeHtml(b.title) + '</div>' +
                      '<div class="blog-meta">Автор: <b>' + escapeHtml(b.author) + '</b> • ' + b.time + '</div>' +
                      '<div>' + escapeHtml(b.text) + '</div>';
      blogsList.prepend(div);
    }

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
    }

    socket.on('init', data => {
      chatBox.innerHTML = '';
      data.messages.forEach(addMsgToDOM);
      blogsList.innerHTML = '';
      data.blogs.forEach(addBlogToDOM);
    });

    socket.on('chat_msg', addMsgToDOM);
    socket.on('new_blog', addBlogToDOM);
    socket.on('online', count => document.getElementById('online-count').innerText = count);

    function sendMsg() {
      const input = document.getElementById('msg-input');
      if (!input.value.trim()) return;
      socket.emit('chat_msg', { user: userInput.value || 'Аноним', text: input.value });
      input.value = '';
    }

    document.getElementById('msg-input').addEventListener('keypress', e => { if (e.key === 'Enter') sendMsg(); });

    function sendBlog() {
      const title = document.getElementById('blog-title');
      const text = document.getElementById('blog-text');
      if (!title.value.trim() || !text.value.trim()) return;
      socket.emit('new_blog', { author: userInput.value || 'Аноним', title: title.value, text: text.value });
      title.value = ''; text.value = '';
    }
  </script>
</body>
</html>
`;

app.get('/', (req, res) => res.send(htmlPage));

io.on('connection', (socket) => {
  io.emit('online', io.engine.clientsCount);
  socket.emit('init', { messages, blogs });

  socket.on('chat_msg', (data) => {
    const msg = { user: data.user, text: data.text, time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) };
    messages.push(msg);
    if (messages.length > 100) messages.shift();
    io.emit('chat_msg', msg);
  });

  socket.on('new_blog', (data) => {
    const post = { author: data.author, title: data.title, text: data.text, time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) };
    blogs.push(post);
    if (blogs.length > 50) blogs.shift();
    io.emit('new_blog', post);
  });

  socket.on('disconnect', () => io.emit('online', io.engine.clientsCount));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Server running on port ' + PORT));
