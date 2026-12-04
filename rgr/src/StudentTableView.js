import { PASSING_GRADE, SUBJECTS } from './subjects.js';

export class StudentTableView {
  constructor({ head, body, onEdit, onDelete }) {
    this.head = head;
    this.body = body;
    this.onEdit = onEdit;
    this.onDelete = onDelete;
    this.#renderHead();

    this.body.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button || !this.body.contains(button)) return;

      const { action, id } = button.dataset;
      if (action === 'edit') this.onEdit(id);
      if (action === 'delete') this.onDelete(id);
    });
  }

  render(students) {
    this.body.replaceChildren();
    students.forEach((student, position) => {
      const row = document.createElement('tr');
      this.#addCell(row, String(position + 1));
      this.#addCell(row, student.name);
      this.#addCell(row, student.group);

      SUBJECTS.forEach((subject) => {
        const grade = student.grades[subject];
        const cell = this.#addCell(row, String(grade), 'grade-cell');
        cell.classList.add(grade < PASSING_GRADE ? 'grade-fail' : 'grade-pass');
      });

      this.#addCell(row, student.average(SUBJECTS).toFixed(1), 'average-cell');
      const failedSubjects = student.failedSubjects(SUBJECTS, PASSING_GRADE);
      const statusCell = row.insertCell();
      const status = document.createElement('span');
      status.className = `status-pill ${failedSubjects.length ? 'debt' : 'pass'}`;
      status.textContent = failedSubjects.length ? `Боргів: ${failedSubjects.length}` : 'Успішно';
      statusCell.appendChild(status);

      const actionsCell = row.insertCell();
      actionsCell.className = 'row-actions';
      actionsCell.append(
        this.#makeAction('edit', student.id, 'Змінити'),
        this.#makeAction('delete', student.id, 'Видалити')
      );
      this.body.appendChild(row);
    });
  }

  #renderHead() {
    const row = document.createElement('tr');
    ['№', 'ПІБ студента', 'Група', ...SUBJECTS, 'Середній бал', 'Стан', 'Дії'].forEach((label) => {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      row.appendChild(cell);
    });
    this.head.replaceChildren(row);
  }

  #addCell(row, value, className = '') {
    const cell = row.insertCell();
    cell.textContent = value;
    if (className) cell.className = className;
    return cell;
  }

  #makeAction(action, id, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.action = action;
    button.dataset.id = id;
    button.textContent = label;
    return button;
  }
}
