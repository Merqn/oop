const CHANNEL_NAME = 'lab6-variant-1';
const channel = new BroadcastChannel(CHANNEL_NAME);
const sessionId = new URLSearchParams(window.location.search).get('session');
const parametersElement = document.querySelector('#parameters');
const matrixElement = document.querySelector('#matrix');
const clipboardStatus = document.querySelector('#clipboard-status');

channel.addEventListener('message', (event) => {
  const message = event.data;
  if (!message || message.sessionId !== sessionId) return;

  if (message.type === 'generate-matrix' && message.target === 'object2') {
    generateMatrix(message.parameters);
  } else if (message.type === 'manager-closing') {
    channel.close();
    window.close();
  }
});

function generateMatrix({ n, min, max }) {
  if (!Number.isInteger(n) || n < 1 || n > 100 ||
      !Number.isInteger(min) || !Number.isInteger(max) || min > max) {
    reportError('Некоректні параметри матриці.');
    return;
  }

  const matrix = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => Math.floor(Math.random() * (max - min + 1)) + min)
  );
  renderMatrix(matrix);
  parametersElement.textContent = `Розмір: ${n} × ${n}; діапазон значень: [${min}, ${max}].`;
  clipboardStatus.textContent = 'Передавання матриці...';

  writeMatrixToClipboard(matrix)
    .then(() => {
      clipboardStatus.textContent = 'Матрицю записано в буфер обміну.';
    })
    .catch(() => {
      clipboardStatus.textContent = 'Буфер обміну недоступний; матрицю передано каналом повідомлень.';
    });

  channel.postMessage({
    type: 'matrix-generated',
    target: 'manager',
    sessionId,
    matrix
  });
}

function renderMatrix(matrix) {
  matrixElement.replaceChildren();
  matrix.forEach((row) => {
    const tableRow = document.createElement('tr');
    row.forEach((value) => {
      const cell = document.createElement('td');
      cell.textContent = String(value);
      tableRow.appendChild(cell);
    });
    matrixElement.appendChild(tableRow);
  });
}

async function writeMatrixToClipboard(matrix) {
  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
    throw new Error('Clipboard API недоступний.');
  }
  const header = `#Lab6:${sessionId}:${matrix.length}`;
  const rows = matrix.map((row) => row.join('\t'));
  await navigator.clipboard.writeText([header, ...rows].join('\n'));
}

function reportError(message) {
  parametersElement.textContent = message;
  channel.postMessage({ type: 'object-error', target: 'manager', sessionId, source: 'Object2', message });
}

channel.postMessage({ type: 'object2-ready', target: 'manager', sessionId });
window.addEventListener('beforeunload', () => channel.close());
