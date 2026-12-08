let socket = null;
let room = 'default';
let rooms = [];
let player = 0;

async function apiRequest(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
  return response.json();
}

function createRoom(query) {
  if (socket) socket.disconnect();
  socket = io({ query });

  socket.on('update', () => {
    gameStatus();
  });

  socket.on('rooms', (availableRooms) => {
    rooms = availableRooms.rooms;
    listRooms();
  });

  socket.on('player_connected', (playerNumber) => {
    player = playerNumber;
    document.getElementById('localPlayer').textContent = `você é o jogador: ${player}`;
  });

  socket.on('room_status', (status) => {
    console.log(status.code, status.message);
  });

  socket.on('error', (error) => {
    console.log(error);
  });
}

function socketEvents() {
  if (socket) socket.disconnect();
  socket = io();

  socket.on('rooms', (availableRooms) => {
    rooms = availableRooms.rooms;
    listRooms();
  });

  socket.on('player_connected', (playerNumber) => {
    player = playerNumber;
    console.log(`você é o jogador ${player}`);
    document.getElementById('localPlayer').textContent = `você é o jogador: ${player}`;
  });

  socket.on('update', () => {
    console.log('update');
    gameStatus();
  });

  socket.on('room_status', (status) => {
    console.log(status.code, status.message);
  });

  socket.on('error', (error) => {
    console.log(error);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  socketEvents();

  const btnJoinEl = document.getElementById('btnJoin');
  btnJoinEl?.addEventListener('click', () => {
    const roomEl = document.getElementById('txtRoom');
    const playerNameEl = document.getElementById('txtPlayerName');
    room = roomEl.value;
    const playerName = playerNameEl.value;
    socket?.emit('create_room', {
      room,
      playerName
    });
  });

  const roomsEl = document.getElementById('rooms');
  roomsEl?.addEventListener('change', () => {
    const selectedRoom = roomsEl.value;
    if (selectedRoom) {
      room = selectedRoom;
      socket?.emit('join_room', { room, player });
    }
  });

  const btnAtualizarEl = document.getElementById('btnAtualizar');
  btnAtualizarEl?.addEventListener('click', () => {
    gameStatus();
  });

  const btnReiniciarEl = document.getElementById('btnReiniciar');
  btnReiniciarEl?.addEventListener('click', () => {
    reiniciar();
  });
});

function drawBoard(board) {
  const hexagon = document.getElementById('rc');
  if (!hexagon) return;
  hexagon.innerHTML = "";
  let paddingTop = 30;

  for (let c = 0; c < board.length; c++) {
    const column = document.createElement('div');
    column.setAttribute('id', `c${c}`);
    column.setAttribute('class', 'column');
    column.style.paddingTop = `${Math.abs(paddingTop)}%`;

    for (let l = 0; l < board[c].length; l++) {
      const line = document.createElement('div');
      const playerClass = (board[c][l] == 0) ? '' : `player${board[c][l]}`;
      line.setAttribute('data-col-row', `(${c},${l})`);
      line.setAttribute('id', `l${l}`);
      line.setAttribute('class', `line ${playerClass}`);
      line.addEventListener('click', () => play(c + 1, l + 1));
      column.appendChild(line);
    }
    hexagon.appendChild(column);
    paddingTop = paddingTop - 6;
  }
}

async function play(column, line) {
  try {
    const result = await apiRequest(`/move?player=${player}&coluna=${column}&linha=${line}&room=${room}`);
    document.getElementById('estado').textContent = result[1];
  } catch (error) {
    console.error(error);
  }
}

async function gameStatus() {
  try {
    const result = await apiRequest(`/game_status?room=${room}`);
    drawBoard(result.board);
    document.getElementById('jogador').textContent = String(result.player);
    document.getElementById('movimentos').textContent = String(result.num_movimentos);
    console.log(result.last_move);
    document.getElementById('ultima_jogada').textContent = JSON.stringify(result.last_move);
    if (result.final != null) {
      document.getElementById('estado').textContent = `${result.final} wins!`;
    }

    if (result.last_move.column > -1 && result.player == player) {
      const lastMoveEl = document
        .querySelector(`#c${result.last_move.column - 1}`)
        ?.querySelector(`#l${result.last_move.line - 1}`);
      lastMoveEl?.classList.add('last-move');
    }
  } catch (error) {
    console.error(error);
  }
}

async function reiniciar() {
  document.getElementById('jogador').textContent = '1';
  document.getElementById('estado').textContent = 'Aguardando movimento';
  document.getElementById('movimentos').textContent = '0';
  document.getElementById('ultima_jogada').textContent = '{"column":-1,"line":-1}';
  try {
    await apiRequest(`/restart?room=${room}`);
    gameStatus();
  } catch (error) {
    console.error(error);
  }
}

function listRooms() {
  const roomsEl = document.getElementById('rooms');
  roomsEl.innerHTML = "";

  const first = document.createElement('option');
  first.id = '';
  first.value = '';
  first.textContent = '';
  roomsEl.appendChild(first);

  for (const room of rooms) {
    const el = document.createElement('option');
    el.id = room;
    el.value = room;
    el.textContent = room;
    roomsEl.appendChild(el);
  }
}

export { createRoom, socketEvents, gameStatus, reiniciar, listRooms, apiRequest };