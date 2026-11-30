const CHANNEL_NAME = 'lab6-variant-1';
const channel = new BroadcastChannel(CHANNEL_NAME);
const dialog = document.querySelector('#parameters-dialog');
const form = document.querySelector('#parameters-form');
const status = document.querySelector('#status');

let sessionId = null;
let object2Window = null;
let object3Window = null;
let object2Ready = false;
let object3Ready = false;
let pendingParameters = null;
let matrix = null;
let matrixSize = null;

document.querySelector('#open-dialog').addEventListener('click', () => dialog.showModal());
document.querySelector('#cancel').addEventListener('click', () => dialog.close());

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const parameters = {
    n: Number(document.querySelector('#n').value),
    min: Number(document.querySelector('#min').value),
    max: Number(document.querySelector('#max').value)
  };

  const validationError = validateParameters(parameters);
  if (validationError) {
    status.textContent = validationError;
    return;
  }

  sessionId = createSessionId();
  object2Ready = false;
  object3Ready = false;
  pendingParameters = parameters;
  matrix = null;
  matrixSize = parameters.n;

  dialog.close();
  object2Window = openChild('object2.html', 'lab6-object2');
  object3Window = openChild('object3.html', 'lab6-object3');
  if (!object2Window || !object3Window) {
    if (object2Window && !object2Window.closed) object2Window.close();
    if (object3Window && !object3Window.closed) object3Window.close();
    pendingParameters = null;
    status.textContent = 'Браузер заблокував спливаючі вікна. Дозвольте їх для цієї сторінки та запустіть ще раз.';
    return;
  }

  const positioned = positionWindows();
  status.textContent = positioned
    ? 'Відкрито Object2 та Object3. Очікування готовності програм...'
    : 'Вікна відкрито, але браузер не дозволив змінити їх розташування. Очікування програм...';
  sendParametersWhenReady();
});

channel.addEventListener('message', (event) => {
  const message = event.data;
  if (!message || message.sessionId !== sessionId || !sessionId) return;

  if (message.type === 'object2-ready') {
    object2Ready = true;
    sendParametersWhenReady();
  } else if (message.type === 'object3-ready') {
    object3Ready = true;
    sendMatrixWhenReady();
  } else if (message.type === 'matrix-generated') {
    if (!isValidMatrix(message.matrix, matrixSize)) {
      status.textContent = 'Object2 передав матрицю некоректного формату.';
      return;
    }
    matrix = message.matrix;
    status.textContent = 'Матрицю отримано від Object2. Передавання Object3...';
    sendMatrixWhenReady();
  } else if (message.type === 'determinant-result') {
    status.textContent = `Обчислення завершено. Визначник матриці: ${message.determinant}`;
  } else if (message.type === 'object-error') {
    status.textContent = `Помилка ${message.source}: ${message.message}`;
  }
});

function validateParameters({ n, min, max }) {
  if (!Number.isInteger(n) || n < 1 || n > 100) {
    return 'Розмір матриці n має бути цілим числом від 1 до 100.';
  }
  if (!Number.isInteger(min) || !Number.isInteger(max) ||
      min < -1000 || max > 1000 || min > max) {
    return 'Min і Max мають бути цілими числами від -1000 до 1000, причому Min ≤ Max.';
  }
  return '';
}

function createSessionId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function openChild(file, name) {
  const url = new URL(file, window.location.href);
  url.searchParams.set('session', sessionId);
  return window.open(url.href, name, 'width=700,height=560,resizable=yes');
}

function positionWindows() {
  try {
    object2Window.moveTo(20, 80);
    object2Window.resizeTo(680, 540);
    object3Window.moveTo(720, 80);
    object3Window.resizeTo(680, 540);
    window.focus();
    return true;
  } catch {
    return false;
  }
}

function sendParametersWhenReady() {
  if (!pendingParameters || !object2Ready) return;
  channel.postMessage({
    type: 'generate-matrix',
    target: 'object2',
    sessionId,
    parameters: pendingParameters
  });
  pendingParameters = null;
  status.textContent = 'Параметри передано Object2. Очікування матриці...';
}

function sendMatrixWhenReady() {
  if (!matrix || !object3Ready) return;
  channel.postMessage({
    type: 'calculate-determinant',
    target: 'object3',
    sessionId,
    matrix
  });
  matrix = null;
  status.textContent = 'Матрицю передано Object3 для обчислення визначника.';
}

function isValidMatrix(value, size) {
  return Number.isInteger(size) &&
    Array.isArray(value) &&
    value.length === size &&
    value.every((row) =>
      Array.isArray(row) &&
      row.length === size &&
      row.every((cell) => Number.isSafeInteger(cell))
    );
}

window.addEventListener('beforeunload', () => {
  if (sessionId) {
    channel.postMessage({ type: 'manager-closing', sessionId });
  }
  channel.close();
  if (object2Window && !object2Window.closed) object2Window.close();
  if (object3Window && !object3Window.closed) object3Window.close();
});
