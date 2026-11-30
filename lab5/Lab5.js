import { MyEditor } from './MyEditor.js';
import { MainMenu } from './MainMenu.js';
import { MyTable } from './MyTable.js';
import { Toolbar } from './Toolbar.js';
import { parseShapesCsv, serializeShapes } from './csv.js';
import { findTool, TOOLS } from './tools.js';

const CMD_CLEAR = 'clear';
const CMD_ABOUT = 'about';
const CMD_SAVE = 'save-csv';
const CMD_LOAD = 'load-csv';
const CMD_TABLE = 'table';
const canvas = document.querySelector('#editor-canvas');

export const myEditor = MyEditor.getInstance(canvas);

class MainWindow {
  constructor({ menubar, toolbar, canvasStatus, helpDialog, tableDialog, fileInput, editor }) {
    this.statusElement = canvasStatus;
    this.helpDialog = helpDialog;
    this.fileInput = fileInput;
    this.editor = editor;
    this.editor.onMessage = (message) => this.setStatus(message);
    this.menu = new MainMenu(menubar, this);
    this.toolbar = new Toolbar(toolbar, this);
    this.objectsMenu = null;
    this.currentType = null;
    this.table = new MyTable({
      dialog: tableDialog,
      onSelect: (index) => this.editor.selectShape(index),
      onDelete: () => this.editor.deleteSelected()
    });
    this.editor.onChange = () => this.#syncTable();
    this.fileInput.addEventListener('change', (event) => this.#onFileSelected(event));
  }

  onCreate() {
    this.menu.addMenu('Файл', [
      { id: CMD_CLEAR, text: 'Очистити' },
      { id: CMD_SAVE, text: 'Зберегти у CSV' },
      { id: CMD_LOAD, text: 'Завантажити з CSV' }
    ]);
    this.objectsMenu = this.menu.addMenu(
      'Об’єкти',
      TOOLS.map((tool) => ({ id: tool.id, text: tool.name, shape: true })),
      'menu-objects'
    );
    this.menu.addMenu('Вікно', [{ id: CMD_TABLE, text: 'Показати / сховати таблицю' }]);
    this.menu.addMenu('Довідка', [{ id: CMD_ABOUT, text: 'Про програму' }]);

    this.toolbar.addButton(
      CMD_CLEAR,
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 3v7m4-7v7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    );
    this.toolbar.addSeparator();
    TOOLS.forEach((tool) => this.toolbar.addButton(tool.id, tool.icon));

    const defaultTool = TOOLS[0];
    this.editor.setType(defaultTool.shapeClass);
    this.currentType = defaultTool.id;
    this.toolbar.setPressed(defaultTool.id);
    this.onInitMenuPopup(this.objectsMenu);
    this.#syncTable();
    this.setStatus(`Об’єктів: 0 / ${MyEditor.MAX_SHAPES}`);
  }

  onCommand(id) {
    if (id === CMD_CLEAR) {
      this.editor.clear();
      return;
    }
    if (id === CMD_ABOUT) {
      this.helpDialog.showModal();
      return;
    }
    if (id === CMD_SAVE) {
      this.#saveCsv();
      return;
    }
    if (id === CMD_LOAD) {
      this.fileInput.click();
      return;
    }
    if (id === CMD_TABLE) {
      this.table.toggle();
      return;
    }

    const tool = findTool(id);
    if (!tool) return;

    this.editor.setType(tool.shapeClass);
    this.currentType = tool.id;
    this.toolbar.setPressed(tool.id);
    this.onInitMenuPopup(this.objectsMenu);
  }

  onNotify(notification) {
    if (notification.code !== 'TTN_NEEDTEXT') return null;
    if (notification.id === CMD_CLEAR) return 'Очистити';
    if (notification.id === CMD_ABOUT) return 'Про програму';
    return findTool(notification.id)?.name ?? null;
  }

  onInitMenuPopup(menu) {
    if (menu !== this.objectsMenu) return;
    menu.querySelectorAll('[data-shape]').forEach((item) => {
      item.setAttribute('aria-checked', String(item.dataset.shape === this.currentType));
    });
  }

  setStatus(message) {
    this.statusElement.textContent = message;
  }

  destroy() {
    this.table.close();
    this.editor.destroy();
  }

  #syncTable() {
    this.table.setRows(this.editor.getRows());
  }

  #saveCsv() {
    const csv = serializeShapes(this.editor.getRows());
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'objects.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.setStatus(`Збережено фігур: ${this.editor.count}`);
  }

  async #onFileSelected(event) {
    const input = event.currentTarget;
    const file = input.files[0];
    input.value = '';
    if (!file) return;

    try {
      const shapes = parseShapesCsv(await file.text());
      this.editor.replaceShapes(shapes);
    } catch (error) {
      this.setStatus(`Помилка завантаження CSV: ${error.message}`);
    }
  }
}

const mainWindow = new MainWindow({
  menubar: document.querySelector('#menubar'),
  toolbar: document.querySelector('#toolbar'),
  canvasStatus: document.querySelector('#status'),
  helpDialog: document.querySelector('#help-dialog'),
  tableDialog: document.querySelector('#table-dialog'),
  fileInput: document.querySelector('#csv-file'),
  editor: myEditor
});
mainWindow.onCreate();
window.addEventListener('beforeunload', () => mainWindow.destroy(), { once: true });
