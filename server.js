const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const bodyParser = require('body-parser');
const path = require('path');
const restApi = require('./rest');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', restApi);

app.get('/', (req, res) => {
  res.render('index');
});

app.get('/chat', (req, res) => {
  res.render('chat');
});

// === Логика игры «Угадай число» ===
let targetNumber = Math.floor(Math.random() * 100) + 1;
const users = {};
const messages = [];
const MAX_HISTORY = 50;

function addMessage(msg) {
  messages.push(msg);
  if (messages.length > MAX_HISTORY) messages.shift();
}

function getUserList() {
  return Object.values(users);
}

io.on('connection', (socket) => {
  socket.on('join', (name) => {
    if (!name || !name.trim()) return;
    const userName = name.trim();
    users[socket.id] = userName;

    socket.emit('init', {
      messages: messages,
      users: getUserList()
    });

    const joinMsg = {
      type: 'system',
      text: `${userName} присоединился к игре`,
      time: new Date().toLocaleTimeString()
    };
    addMessage(joinMsg);
    socket.broadcast.emit('message', joinMsg);
    io.emit('userList', getUserList());
  });

  socket.on('message', (text) => {
    const userName = users[socket.id];
    if (!userName || !text || !text.trim()) return;

    const trimmed = text.trim();
    const guess = parseInt(trimmed, 10);
    let msg;

    if (!isNaN(guess)) {
      if (guess === targetNumber) {
        msg = {
          type: 'win',
          user: userName,
          text: `🎉 ${userName} угадал число ${targetNumber}!`,
          time: new Date().toLocaleTimeString()
        };
        addMessage(msg);
        io.emit('message', msg);

        targetNumber = Math.floor(Math.random() * 100) + 1;
        const newGameMsg = {
          type: 'system',
          text: 'Загадано новое число (1–100). Удачи!',
          time: new Date().toLocaleTimeString()
        };
        addMessage(newGameMsg);
        io.emit('message', newGameMsg);
      } else {
        const hint = guess < targetNumber ? 'больше' : 'меньше';
        msg = {
          type: 'guess',
          user: userName,
          text: `${userName}: ${guess} — загаданное число ${hint}`,
          time: new Date().toLocaleTimeString()
        };
        addMessage(msg);
        io.emit('message', msg);
      }
    } else {
      msg = {
        type: 'chat',
        user: userName,
        text: `${userName}: ${trimmed}`,
        time: new Date().toLocaleTimeString()
      };
      addMessage(msg);
      io.emit('message', msg);
    }
  });

  socket.on('disconnect', () => {
    const userName = users[socket.id];
    if (userName) {
      delete users[socket.id];
      const leaveMsg = {
        type: 'system',
        text: `${userName} вышел из игры`,
        time: new Date().toLocaleTimeString()
      };
      addMessage(leaveMsg);
      io.emit('message', leaveMsg);
      io.emit('userList', getUserList());
    }
  });
});

server.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});