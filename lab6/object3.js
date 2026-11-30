import { calculateDeterminant } from './determinant.js';

const CHANNEL_NAME = 'lab6-variant-1';
const channel = new BroadcastChannel(CHANNEL_NAME);
const sessionId = new URLSearchParams(window.location.search).get('session');
const resultStatus = document.querySelector('#result-status');
const determinantElement = document.querySelector('#determinant');

channel.addEventListener('message', (event) => {
  const message = event.data;
  if (!message || message.sessionId !== sessionId) return;

  if (message.type === 'calculate-determinant' && message.target === 'object3') {
    calculateFromClipboard(message.matrix);
  } else if (message.type === 'manager-closing') {
    channel.close();
    window.close();
  }
});

async function calculateFromClipboard(fallbackMatrix) {
  let matrix = fallbackMatrix;
  let sourceMessage = 'Використано матрицю, отриману від Lab6.';

  try {
    const text = await navigator.clipboard.readText();
    const clipboardMatrix = parseClipboardMatrix(text);
    if (clipboardMatrix) {
      matrix = clipboardMatrix;
      sourceMessage = 'Матрицю зчитано з буфера обміну.';
    } else {
      sourceMessage = 'Дані буфера не відповідають поточному сеансу; використано матрицю від Lab6.';
    }
  } catch {
    sourceMessage = 'Буфер обміну недоступний; використано матрицю, отриману від Lab6.';
  }

  if (!isValidMatrix(matrix)) {
    reportError('Отримано матрицю некоректного формату.');
    return;
  }

  try {
    const determinant = calculateDeterminant(matrix).toString();
    resultStatus.textContent = sourceMessage;
    determinantElement.textContent = `Визначник: ${determinant}`;
    channel.postMessage({
      type: 'determinant-result',
      target: 'manager',
      sessionId,
      determinant
    });
  } catch (error) {
    reportError(error.message);
  }
}

function parseClipboardMatrix(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const match = /^#Lab6:([^:]+):(\d+)$/.exec(header || '');
  if (!match || match[1] !== sessionId) return null;

  const size = Number(match[2]);
  if (!Number.isInteger(size) || size < 1 || size > 100 || lines.length !== size) return null;
  const matrix = lines.map((line) => line.split('\t').map((value) => {
    if (!/^-?\d+$/.test(value.trim())) return NaN;
    return Number(value.trim());
  }));
  return isValidMatrix(matrix) && matrix.length === size ? matrix : null;
}

function isValidMatrix(matrix) {
  return Array.isArray(matrix) &&
    matrix.length > 0 &&
    matrix.length <= 100 &&
    matrix.every((row) =>
      Array.isArray(row) &&
      row.length === matrix.length &&
      row.every((value) => Number.isSafeInteger(value))
    );
}

function reportError(message) {
  resultStatus.textContent = message;
  channel.postMessage({ type: 'object-error', target: 'manager', sessionId, source: 'Object3', message });
}

channel.postMessage({ type: 'object3-ready', target: 'manager', sessionId });
window.addEventListener('beforeunload', () => channel.close());
