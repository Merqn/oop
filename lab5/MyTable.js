export class MyTable {
  constructor({ dialog, onSelect, onDelete }) {
    this.dialog = dialog;
    this.onSelect = onSelect;
    this.onDelete = onDelete;
    this.rows = [];
    this.selectedIndex = null;
    this.body = document.createElement('tbody');
    this.deleteButton = document.createElement('button');
    this.deleteButton.type = 'button';
    this.deleteButton.textContent = 'Видалити вибраний';
    this.deleteButton.disabled = true;
    this.deleteButton.addEventListener('click', () => {
      if (this.selectedIndex !== null) {
        this.onDelete(this.selectedIndex);
      }
    });

    const heading = document.createElement('h2');
    heading.textContent = 'Таблиця графічних об’єктів';

    const tableContainer = document.createElement('div');
    tableContainer.className = 'table-scroll';
    const table = document.createElement('table');
    table.className = 'objects-table';
    table.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const tableRow = event.target.closest('tr[data-index]');
      if (!tableRow || !table.contains(tableRow)) return;

      const index = Number(tableRow.dataset.index);
      if (!Number.isInteger(index)) return;

      this.selectedIndex = index;
      this.onSelect(index);
    });
    const header = document.createElement('thead');
    const headerRow = document.createElement('tr');
    ['Назва', 'x1', 'y1', 'x2', 'y2'].forEach((label) => {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      headerRow.appendChild(cell);
    });
    header.appendChild(headerRow);
    table.append(header, this.body);
    tableContainer.appendChild(table);

    const actions = document.createElement('div');
    actions.className = 'table-actions';
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.textContent = 'Закрити';
    closeButton.addEventListener('click', () => this.close());
    actions.append(this.deleteButton, closeButton);

    this.dialog.replaceChildren(heading, tableContainer, actions);
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) {
        this.close();
      }
    });
  }

  setRows(rows) {
    this.rows = rows;
    this.selectedIndex = rows.find((row) => row.selected)?.index ?? null;
    this.body.replaceChildren();

    rows.forEach((row) => {
      const tableRow = document.createElement('tr');
      tableRow.dataset.index = String(row.index);
      tableRow.setAttribute('aria-selected', String(row.selected));
      if (row.selected) {
        tableRow.classList.add('selected');
      }
      [row.name, row.x1, row.y1, row.x2, row.y2].forEach((value) => {
        const cell = document.createElement('td');
        cell.textContent = String(value);
        tableRow.appendChild(cell);
      });
      this.body.appendChild(tableRow);
    });

    this.deleteButton.disabled = this.selectedIndex === null;
  }

  open() {
    if (!this.dialog.open) {
      this.dialog.show();
    }
  }

  close() {
    if (this.dialog.open) {
      this.dialog.close();
    }
  }

  toggle() {
    if (this.dialog.open) {
      this.close();
    } else {
      this.open();
    }
  }
}
