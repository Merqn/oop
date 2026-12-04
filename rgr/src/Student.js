import { SUBJECTS } from './subjects.js';

export class Student {
  constructor({ id, name, group, grades }) {
    const cleanName = name.trim();
    const cleanGroup = group.trim();
    if (!cleanName || !cleanGroup) {
      throw new Error('Вкажіть ПІБ студента та групу.');
    }
    if (SUBJECTS.some((subject) =>
      !Number.isInteger(grades[subject]) || grades[subject] < 0 || grades[subject] > 100
    )) {
      throw new Error('Оцінки мають бути цілими числами від 0 до 100.');
    }

    this.id = id || globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
    this.name = cleanName;
    this.group = cleanGroup;
    this.grades = { ...grades };
  }

  average(subjects) {
    const values = subjects.map((subject) => this.grades[subject]);
    return values.reduce((sum, grade) => sum + grade, 0) / values.length;
  }

  failedSubjects(subjects, passingGrade) {
    return subjects.filter((subject) => this.grades[subject] < passingGrade);
  }
}
