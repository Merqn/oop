const CHANNEL_NAME = 'lab6-variant-1';
const channel = new BroadcastChannel(CHANNEL_NAME);
const sessionId = new URLSearchParams(window.location.search).get('session');
const parametersElement = document.querySelector('#parameters');
const matrixElement = document.querySelector('#matrix');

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
  const matrix = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => Math.floor(Math.random() * (max - min + 1)) + min)
  );
  renderMatrix(matrix);
  parametersElement.textContent = `Розмір: ${n} × ${n}; діапазон значень: [${min}, ${max}].`;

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

channel.postMessage({ type: 'object2-ready', target: 'manager', sessionId });
window.addEventListener('beforeunload', () => channel.close());
