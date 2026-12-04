import { AppController } from './AppController.js';

try {
  new AppController();
} catch (error) {
  document.querySelector('#notice').textContent =
    `Не вдалося завантажити журнал: ${error.message}`;
}
