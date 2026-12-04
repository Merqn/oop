import { StudentFormView } from './StudentFormView.js';
import { StudentRegistry } from './StudentRegistry.js';
import { StudentTableView } from './StudentTableView.js';
import { StudentStorage } from './StudentStorage.js';
import { SUBJECTS } from './subjects.js';

export class AppController {
  constructor(documentRoot = document) {
    this.registry = new StudentRegistry(new StudentStorage());
    this.documentRoot = documentRoot;
    this.searchInput = documentRoot.querySelector('#search');
    this.notice = documentRoot.querySelector('#notice');
    this.emptyState = documentRoot.querySelector('#empty-state');
    this.subjectsLabel = documentRoot.querySelector('#subjects-label');
    this.groupFilter = documentRoot.querySelector('#group-filter');
    this.addStudentButton = documentRoot.querySelector('#add-student');
    this.selectedGroup = '';
    this.table = new StudentTableView({
      head: documentRoot.querySelector('#student-head'),
      body: documentRoot.querySelector('#student-body'),
      onEdit: (id) => this.#editStudent(id),
      onDelete: (id) => this.#deleteStudent(id)
    });
    this.formView = new StudentFormView({
      dialog: documentRoot.querySelector('#student-dialog'),
      form: documentRoot.querySelector('#student-form'),
      groupInput: documentRoot.querySelector('#student-group'),
      gradeInputs: documentRoot.querySelector('#grade-inputs'),
      onSave: (data) => this.#saveStudent(data)
    });
    this.groupDialog = documentRoot.querySelector('#group-dialog');
    this.groupForm = documentRoot.querySelector('#group-form');

    this.addStudentButton.addEventListener('click', () =>
      this.formView.open(null, this.selectedGroup)
    );
    documentRoot.querySelector('#add-group').addEventListener('click', () => this.groupDialog.showModal());
    documentRoot.querySelector('#cancel-group').addEventListener('click', () => this.groupDialog.close());
    documentRoot.querySelector('#cancel-group-form').addEventListener('click', () => this.groupDialog.close());
    this.groupForm.addEventListener('submit', (event) => this.#createGroup(event));
    documentRoot.querySelector('#cancel-dialog').addEventListener('click', () => this.formView.close());
    documentRoot.querySelector('#close-dialog').addEventListener('click', () => this.formView.close());
    this.searchInput.addEventListener('input', () => this.render());
    this.groupFilter.addEventListener('change', () => {
      this.selectedGroup = this.groupFilter.value;
      this.#updateSummary();
      this.render();
    });
    this.subjectsLabel.textContent = `Дисципліни: ${SUBJECTS.join(' · ')}`;
    this.#renderGroups();
    this.#updateSummary();
    this.render();
  }

  render() {
    const query = this.searchInput.value.trim().toLocaleLowerCase('uk');
    const students = this.registry.getAll().filter((student) =>
      student.group === this.selectedGroup &&
      `${student.name} ${student.group}`.toLocaleLowerCase('uk').includes(query)
    );
    this.table.render(students);
    this.emptyState.classList.toggle('visible', students.length === 0);
    this.emptyState.textContent = !this.selectedGroup
      ? 'Створіть групу, щоб додати студентів.'
      : query
        ? 'За запитом студентів не знайдено.'
        : 'У цій групі ще немає студентів. Натисніть «Додати студента», щоб створити перший запис.';
  }

  #createGroup(event) {
    event.preventDefault();
    const name = this.groupForm.elements.name.value;
    try {
      this.selectedGroup = this.registry.addGroup(name).name;
      this.#renderGroups();
      this.#updateSummary();
      this.render();
      this.groupForm.reset();
      this.groupDialog.close();
      this.notice.textContent = `Групу «${this.selectedGroup}» створено.`;
    } catch (error) {
      this.notice.textContent = `Не вдалося створити групу: ${error.message}`;
    }
  }

  #renderGroups() {
    const groups = this.registry.getGroups();
    const selected = this.selectedGroup;
    this.groupFilter.replaceChildren();
    groups.forEach((group) => {
      const option = this.documentRoot.createElement('option');
      option.value = group;
      option.textContent = group;
      this.groupFilter.appendChild(option);
    });
    this.selectedGroup = groups.includes(selected) ? selected : groups[0] ?? '';
    this.groupFilter.value = this.selectedGroup;
    this.addStudentButton.disabled = !this.selectedGroup;
    this.formView.setGroups(groups);
  }

  #saveStudent(data) {
    try {
      if (data.id) this.registry.update(data.id, data);
      else this.registry.add(data);

      this.notice.textContent = data.id
        ? 'Дані студента оновлено.'
        : 'Студента додано до списку.';
      this.formView.close();
      this.#updateSummary();
      this.render();
    } catch (error) {
      this.notice.textContent = `Не вдалося зберегти дані: ${error.message}`;
    }
  }

  #editStudent(id) {
    const student = this.registry.getAll().find((item) => item.id === id);
    if (student) this.formView.open(student);
  }

  #deleteStudent(id) {
    this.registry.remove(id);
    this.notice.textContent = 'Студента видалено зі списку.';
    this.#updateSummary();
    this.render();
  }

  #updateSummary() {
    const stats = this.registry.getStatistics(this.selectedGroup);
    this.documentRoot.querySelector('#student-count').textContent = String(stats.count);
    this.documentRoot.querySelector('#group-average').textContent =
      stats.average === null ? '-' : `${stats.average.toFixed(1)} / 100`;
    this.documentRoot.querySelector('#success-rate').textContent =
      stats.successRate === null ? '-' : `${stats.successRate.toFixed(1)}%`;
    this.documentRoot.querySelector('#debtor-count').textContent = String(stats.debtors);
  }
}
