(function () {
  'use strict';

  const COLS = 10;
  const ROWS = 20;
  const BLOCK_SIZE = 30;
  const DROP_MS = 800;

  const SHAPES = [
    [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
    [[1,1,0,0],[1,1,0,0],[0,0,0,0],[0,0,0,0]], // O
    [[0,1,0,0],[1,1,1,0],[0,0,0,0],[0,0,0,0]], // T
    [[0,1,1,0],[1,1,0,0],[0,0,0,0],[0,0,0,0]], // S
    [[1,1,0,0],[0,1,1,0],[0,0,0,0],[0,0,0,0]], // Z
    [[1,0,0,0],[1,1,1,0],[0,0,0,0],[0,0,0,0]], // J
    [[0,0,1,0],[1,1,1,0],[0,0,0,0],[0,0,0,0]]  // L
  ];

  const COLORS = [
    '#00f0f0', '#f0f000', '#a000f0', '#00f000', '#f00000', '#0000f0', '#f0a000'
  ];

  const LINE_SCORES = [0, 100, 300, 500, 800];

  const canvas = document.getElementById('gameCanvas');
  const nextCanvas = document.getElementById('nextCanvas');
  const scoreEl = document.getElementById('score');
  const highScoreEl = document.getElementById('highScore');
  const startBtn = document.getElementById('startBtn');
  const pauseBtn = document.getElementById('pauseBtn');

  const ctx = canvas.getContext('2d');
  const nextCtx = nextCanvas.getContext('2d');

  let board = [];
  let current = null;
  let nextType = 0;
  let score = 0;
  let highScore = parseInt(localStorage.getItem('tetrisHighScore') || '0', 10);
  let dropTimer = null;
  let running = false;
  let paused = false;

  function createBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  }

  function createPiece(type) {
    const shape = SHAPES[type].map(row => [...row]);
    return {
      shape,
      x: Math.floor((COLS - shape[0].length) / 2),
      y: 0,
      type
    };
  }

  function drawBlock(ctx, x, y, color, size) {
    const s = size || BLOCK_SIZE;
    ctx.fillStyle = color;
    ctx.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(x * s + 1, y * s + 1, s - 2, 2);
    ctx.fillRect(x * s + 1, y * s + 1, 2, s - 2);
  }

  function drawBoard() {
    ctx.fillStyle = '#16213e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board[r][c]) {
          drawBlock(ctx, c, r, COLORS[board[r][c] - 1]);
        }
      }
    }
  }

  function drawPiece(p, offsetX, offsetY) {
    const shape = p.shape;
    const color = COLORS[p.type];
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          drawBlock(ctx, p.x + c + (offsetX || 0), p.y + r + (offsetY || 0), color);
        }
      }
    }
  }

  function drawNext() {
    nextCtx.fillStyle = '#0f3460';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    const type = nextType;
    const shape = SHAPES[type];
    const color = COLORS[type];
    const cell = 24;
    const offsetX = (4 - shape[0].length) / 2;
    const offsetY = (4 - shape.length) / 2;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          nextCtx.fillStyle = color;
          nextCtx.fillRect((offsetX + c) * cell + 2, (offsetY + r) * cell + 2, cell - 4, cell - 4);
        }
      }
    }
  }

  function collide(p, dx, dy) {
    const shape = p.shape;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nr = p.y + r + dy;
        const nc = p.x + c + dx;
        if (nc < 0 || nc >= COLS || nr >= ROWS) return true;
        if (nr >= 0 && board[nr][nc]) return true;
      }
    }
    return false;
  }

  function rotateMatrix(m) {
    const rows = m.length;
    const cols = m[0].length;
    const out = Array.from({ length: cols }, (_, i) =>
      Array.from({ length: rows }, (_, j) => m[rows - 1 - j][i])
    );
    return out;
  }

  function rotate() {
    if (!current || paused) return;
    const rotated = rotateMatrix(current.shape);
    const prev = current.shape;
    current.shape = rotated;
    if (collide(current, 0, 0)) {
      current.shape = prev;
      return;
    }
    render();
  }

  function merge() {
    const shape = current.shape;
    const colorIndex = current.type + 1;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          const br = current.y + r;
          const bc = current.x + c;
          if (br >= 0 && br < ROWS && bc >= 0 && bc < COLS) {
            board[br][bc] = colorIndex;
          }
        }
      }
    }
  }

  function clearLines() {
    let lines = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every(cell => cell !== 0)) {
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(0));
        lines++;
        r++;
      }
    }
    if (lines > 0) {
      score += LINE_SCORES[lines] || 0;
      scoreEl.textContent = score;
      if (score > highScore) {
        highScore = score;
        highScoreEl.textContent = highScore;
        localStorage.setItem('tetrisHighScore', String(highScore));
      }
    }
  }

  function spawn() {
    current = createPiece(nextType);
    nextType = Math.floor(Math.random() * SHAPES.length);
    drawNext();
    if (collide(current, 0, 0)) {
      gameOver();
    }
  }

  function lock() {
    merge();
    clearLines();
    spawn();
    render();
  }

  function move(dx, dy) {
    if (!current || paused) return;
    if (collide(current, dx, dy)) {
      if (dy > 0) lock();
      return;
    }
    current.x += dx;
    current.y += dy;
    render();
  }

  function hardDrop() {
    if (!current || paused) return;
    while (!collide(current, 0, 1)) {
      current.y++;
      score += 2;
    }
    scoreEl.textContent = score;
    lock();
  }

  function gameOver() {
    running = false;
    paused = false;
    if (dropTimer) clearInterval(dropTimer);
    dropTimer = null;
    startBtn.disabled = false;
    startBtn.textContent = '重新开始';
    pauseBtn.disabled = true;
    if (window.tetrisBGM) window.tetrisBGM.stop();
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#e94560';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('游戏结束', canvas.width / 2, canvas.height / 2);
    ctx.font = '16px sans-serif';
    ctx.fillText('点击「重新开始」再玩', canvas.width / 2, canvas.height / 2 + 36);
  }

  function render() {
    drawBoard();
    if (current) drawPiece(current);
  }

  function tick() {
    if (!paused && current) move(0, 1);
  }

  function start() {
    if (running) return;
    board = createBoard();
    nextType = Math.floor(Math.random() * SHAPES.length);
    score = 0;
    scoreEl.textContent = '0';
    highScoreEl.textContent = highScore;
    running = true;
    paused = false;
    startBtn.disabled = true;
    startBtn.textContent = '游戏中';
    pauseBtn.disabled = false;
    pauseBtn.textContent = '暂停';
    if (dropTimer) clearInterval(dropTimer);
    dropTimer = setInterval(tick, DROP_MS);
    spawn();
    render();
    if (window.tetrisBGM) window.tetrisBGM.play();
  }

  function togglePause() {
    if (!running) return;
    paused = !paused;
    pauseBtn.textContent = paused ? '继续' : '暂停';
    if (paused) {
      if (window.tetrisBGM) window.tetrisBGM.stop();
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('已暂停', canvas.width / 2, canvas.height / 2);
    } else {
      if (window.tetrisBGM) window.tetrisBGM.play();
      render();
    }
  }

  startBtn.addEventListener('click', start);
  pauseBtn.addEventListener('click', togglePause);

  document.addEventListener('keydown', function (e) {
    if (!running) return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Enter') {
      e.preventDefault();
      togglePause();
      return;
    }
    if (paused) return;
    e.preventDefault();
    switch (e.key) {
      case 'ArrowLeft':
        move(-1, 0);
        break;
      case 'ArrowRight':
        move(1, 0);
        break;
      case 'ArrowDown':
        move(0, 1);
        score += 1;
        scoreEl.textContent = score;
        break;
      case 'ArrowUp':
        rotate();
        break;
      case ' ':
        hardDrop();
        break;
    }
  });

  highScoreEl.textContent = highScore;
  drawBoard();
  drawNext();
})();
