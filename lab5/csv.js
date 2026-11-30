import { MAX_SHAPES } from './MyEditor.js';
import { TOOLS } from './tools.js';

const HEADER = ['type', 'x1', 'y1', 'x2', 'y2'];

export function serializeShapes(rows) {
  const lines = [HEADER.join(',')];
  rows.forEach((row) => {
    lines.push([row.type, row.x1, row.y1, row.x2, row.y2].join(','));
  });
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function parseShapesCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const rows = parseCsvRows(text).filter((row) => row.some((field) => field.trim() !== ''));
  if (rows.length === 0) {
    throw new Error('CSV-файл порожній.');
  }

  if (rows[0].map((field) => field.trim().toLowerCase()).join(',') === HEADER.join(',')) {
    rows.shift();
  }
  if (rows.length > MAX_SHAPES) {
    throw new Error(`У файлі більше ніж ${MAX_SHAPES} об’єктів.`);
  }

  return rows.map((row, index) => {
    if (row.length !== 5) {
      throw new Error(`Рядок ${index + 1} повинен містити 5 полів.`);
    }

    const [type, ...coordinateFields] = row.map((field) => field.trim());
    const tool = TOOLS.find((item) => item.id === type);
    if (!tool) {
      throw new Error(`Невідомий тип фігури "${type}" у рядку ${index + 1}.`);
    }

    const coordinates = coordinateFields.map((field) => field === '' ? NaN : Number(field));
    if (coordinates.some((value) => !Number.isFinite(value))) {
      throw new Error(`Некоректні координати у рядку ${index + 1}.`);
    }

    const shape = new tool.shapeClass();
    shape.setStart({ x: coordinates[0], y: coordinates[1] });
    shape.setEnd({ x: coordinates[2], y: coordinates[3] });
    return shape;
  });
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (inQuotes) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        inQuotes = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      inQuotes = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      if (character === '\r' && text[index + 1] === '\n') {
        index += 1;
      }
    } else {
      field += character;
    }
  }

  if (inQuotes) {
    throw new Error('CSV-файл містить незакриті лапки.');
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}
