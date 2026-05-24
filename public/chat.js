const socket = io();
let myName = '';

function joinChat() {
    const input = document.getElementById('userName');
    myName = input.value.trim();
    if (!myName) return alert('Введите имя');
    socket.emit('join', myName);
    document.getElementById('login').style.display = 'none';
    document.getElementById('game').style.display = 'block';
}

function sendMsg() {
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text) return;
    socket.emit('message', text);
    input.value = '';
    input.focus();
}

socket.on('init', (data) => {
    const chat = document.getElementById('chat');
    chat.innerHTML = '';
    data.messages.forEach(m => appendMessage(m));
    updateUsers(data.users);
});

socket.on('message', (msg) => {
    appendMessage(msg);
});

socket.on('userList', (users) => {
    updateUsers(users);
});

function appendMessage(msg) {
    const chat = document.getElementById('chat');
    const div = document.createElement('div');
    div.className = 'msg ' + (msg.type || 'chat');
    div.textContent = `[${msg.time}] ${msg.text}`;
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
}

function updateUsers(users) {
    const list = document.getElementById('userList');
    list.innerHTML = users.map(u => `<li>${u}</li>`).join('');
}