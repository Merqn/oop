import { Point } from './Point.js';
import { findToolByShape, TOOLS } from './tools.js';

export const MAX_SHAPES = 113;
const SINGLETON_KEY = Symbol('MyEditor singleton');

export class MyEditor {
  static #instance = null;

  constructor(canvas, key) {
    if (key !== SINGLETON_KEY) {
      throw new Error('Використовуйте MyEditor.getInstance() для створення редактора.');
    }

    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.shapes = new Array(MAX_SHAPES).fill(null);
    this.count = 0;
    this.selectedIndex = null;
    this.currentShape = null;
    this.ShapeType = null;
    this.onMessage = () => {};
    this.onChange = () => {};

    this.onPointerDown = (event) => this.#startDrawing(event);
    this.onPointerMove = (event) => this.#continueDrawing(event);
    this.onPointerUp = (event) => this.#finishDrawing(event);
    this.onPointerCancel = (event) => this.#cancelDrawing(event);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerCancel);
  }

  static getInstance(canvas) {
    if (!MyEditor.#instance) {
      MyEditor.#instance = new MyEditor(canvas, SINGLETON_KEY);
    } else if (MyEditor.#instance.canvas !== canvas) {
      throw new Error('Екземпляр MyEditor вже створений для іншого Canvas.');
    }
    return MyEditor.#instance;
  }

  static get MAX_SHAPES() {
    return MAX_SHAPES;
  }

  setType(ShapeType) {
    if (!TOOLS.some((tool) => tool.shapeClass === ShapeType)) {
      throw new Error('Невідомий клас геометричної фігури.');
    }
    this.ShapeType = ShapeType;
  }

  getRows() {
    return this.shapes.slice(0, this.count).map((shape, index) => {
      const tool = findToolByShape(shape);
      return {
        index,
        type: tool.id,
        name: tool.name,
        x1: shape.start.x,
        y1: shape.start.y,
        x2: shape.end.x,
        y2: shape.end.y,
        selected: index === this.selectedIndex
      };
    });
  }

  clear() {
    this.shapes.fill(null);
    this.count = 0;
    this.selectedIndex = null;
    this.currentShape = null;
    this.repaint();
    this.#notifyChange();
    this.onMessage(`Об’єктів: 0 / ${MAX_SHAPES}`);
  }

  replaceShapes(shapes) {
    if (!Array.isArray(shapes) || shapes.length > MAX_SHAPES) {
      throw new Error(`Файл має містити не більше ${MAX_SHAPES} фігур.`);
    }
    if (shapes.some((shape) => !findToolByShape(shape))) {
      throw new Error('Список містить невідомий тип геометричної фігури.');
    }

    this.shapes.fill(null);
    this.shapes.splice(0, shapes.length, ...shapes);
    this.count = shapes.length;
    this.selectedIndex = null;
    this.currentShape = null;
    this.repaint();
    this.#notifyChange();
    this.onMessage(`Завантажено фігур: ${this.count} / ${MAX_SHAPES}`);
  }

  selectShape(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.count) {
      return;
    }
    this.selectedIndex = index;
    this.repaint();
    this.#notifyChange();
  }

  deleteSelected() {
    if (this.selectedIndex === null) {
      this.onMessage('Спочатку виберіть фігуру в таблиці.');
      return false;
    }

    const deletedIndex = this.selectedIndex;
    this.shapes.copyWithin(deletedIndex, deletedIndex + 1, this.count);
    this.count -= 1;
    this.shapes[this.count] = null;
    this.selectedIndex = null;
    this.repaint();
    this.#notifyChange();
    this.onMessage(`Фігуру видалено. Об’єктів: ${this.count} / ${MAX_SHAPES}`);
    return true;
  }

  repaint() {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (let index = 0; index < this.count; index += 1) {
      const shape = this.shapes[index];
      shape.show(this.context);
      if (index === this.selectedIndex) {
        this.#showSelection(shape);
      }
    }
    if (this.currentShape) {
      this.currentShape.showRubber(this.context);
    }
  }

  destroy() {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
  }

  #getPosition(event) {
    const bounds = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * this.canvas.width / bounds.width,
      y: (event.clientY - bounds.top) * this.canvas.height / bounds.height
    };
  }

  #startDrawing(event) {
    if (!this.ShapeType) {
      this.onMessage('Спочатку оберіть тип об’єкта.');
      return;
    }
    if (this.count >= MAX_SHAPES) {
      this.onMessage(`Масив заповнено (${MAX_SHAPES} об’єктів).`);
      return;
    }

    this.selectedIndex = null;
    this.currentShape = new this.ShapeType();
    this.currentShape.setStart(this.#getPosition(event));

    if (this.ShapeType === Point) {
      this.#storeCurrentShape();
      return;
    }

    this.canvas.setPointerCapture(event.pointerId);
    this.repaint();
  }

  #continueDrawing(event) {
    if (!this.currentShape) return;
    this.currentShape.setEnd(this.#getPosition(event));
    this.repaint();
  }

  #finishDrawing(event) {
    if (!this.currentShape) return;
    this.currentShape.setEnd(this.#getPosition(event));
    this.#storeCurrentShape();
    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }
  }

  #cancelDrawing(event) {
    if (!this.currentShape) return;
    this.currentShape = null;
    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }
    this.repaint();
  }

  #storeCurrentShape() {
    this.shapes[this.count] = this.currentShape;
    this.count += 1;
    this.currentShape = null;
    this.repaint();
    this.#notifyChange();
    this.onMessage(`Об’єктів: ${this.count} / ${MAX_SHAPES}`);
  }

  #showSelection(shape) {
    this.context.save();
    this.context.strokeStyle = '#e67e00';
    this.context.lineWidth = 4;
    this.context.setLineDash([3, 3]);
    this.context.beginPath();
    shape.trace(this.context);
    this.context.stroke();
    this.context.restore();
  }

  #notifyChange() {
    this.onChange(this.getRows());
  }
}
