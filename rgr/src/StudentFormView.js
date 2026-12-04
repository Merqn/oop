import { SUBJECTS } from './subjects.js';

export class StudentFormView {
  constructor({ dialog, form, groupInput, gradeInputs, onSave }) {
    this.dialog = dialog;
    this.form = form;
    this.groupInput = groupInput;
    this.gradeInputs = gradeInputs;
    this.onSave = onSave;
    this.studentId = null;
    this.#renderGradeInputs();
    this.form.addEventListener('submit', (event) => this.#submit(event));
  }

  setGroups(groups) {
    const selectedGroup = this.groupInput.value;
    this.groupInput.replaceChildren();
    groups.forEach((group) => {
      const option = this.groupInput.ownerDocument.createElement('option');
      option.value = group;
      option.textContent = group;
      this.groupInput.appendChild(option);
    });
    if (groups.includes(selectedGroup)) this.groupInput.value = selectedGroup;
  }

  open(student = null, selectedGroup = '') {
    this.studentId = student?.id ?? null;
    this.form.reset();
    this.form.elements.name.value = student?.name ?? '';
    this.groupInput.value = student?.group ?? selectedGroup;
    SUBJECTS.forEach((subject, index) => {
      this.form.elements[`grade-${index}`].value = student?.grades[subject] ?? '';
    });
    this.dialog.querySelector('#form-title').textContent =
      student ? 'Редагувати студента' : 'Новий студент';
    this.dialog.showModal();
  }

  close() {
    this.dialog.close();
  }

  #renderGradeInputs() {
    SUBJECTS.forEach((subject, index) => {
      const label = document.createElement('label');
      label.className = 'grade-input';
      const caption = document.createElement('span');
      caption.textContent = subject;
      const input = document.createElement('input');
      input.name = `grade-${index}`;
      input.type = 'number';
      input.min = '0';
      input.max = '100';
      input.step = '1';
      input.required = true;
      label.append(caption, input);
      this.gradeInputs.appendChild(label);
    });
  }

  #submit(event) {
    event.preventDefault();
    const formData = new FormData(this.form);
    const grades = Object.fromEntries(SUBJECTS.map((subject, index) => [
      subject,
      Number(formData.get(`grade-${index}`))
    ]));
    this.onSave({
      id: this.studentId,
      name: String(formData.get('name')),
      group: this.groupInput.value,
      grades
    });
  }
}
