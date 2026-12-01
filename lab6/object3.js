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
    calculateMatrix(message.matrix);
  } else if (message.type === 'manager-closing') {
    channel.close();
    window.close();
  }
});

function calculateMatrix(matrix) {
  if (!isValidMatrix(matrix)) {
    reportError('Отримано матрицю некоректного формату.');
    return;
  }

  try {
    const determinant = calculateDeterminant(matrix).toString();
    resultStatus.textContent = 'Матрицю отримано від Lab6.';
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
