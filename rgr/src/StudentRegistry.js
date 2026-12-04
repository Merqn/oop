import { Student } from './Student.js';
import { StudentGroup } from './StudentGroup.js';
import { PASSING_GRADE, SUBJECTS } from './subjects.js';

export class StudentRegistry {
  constructor(storage) {
    this.storage = storage;
    const records = storage.load();
    this.students = records.students.map((record) => new Student(record));
    this.groups = records.groups.map((name) => new StudentGroup(name));
  }

  getGroups() {
    return this.groups.map((group) => group.name);
  }

  getAll() {
    return [...this.students];
  }

  addGroup(name) {
    const group = new StudentGroup(name);
    if (this.groups.some((item) => item.name.toLocaleLowerCase('uk') === group.name.toLocaleLowerCase('uk'))) {
      throw new Error('Група з такою назвою вже існує.');
    }
    this.#save(this.students, [...this.groups, group]);
    return group;
  }

  add(data) {
    const student = new Student(data);
    this.#ensureGroupExists(student.group);
    this.#save([...this.students, student], this.groups);
    return student;
  }

  update(id, data) {
    const index = this.students.findIndex((student) => student.id === id);
    if (index < 0) throw new Error('Студента не знайдено.');

    const updated = new Student({ ...data, id });
    this.#ensureGroupExists(updated.group);
    const nextStudents = [...this.students];
    nextStudents[index] = updated;
    this.#save(nextStudents, this.groups);
    return updated;
  }

  remove(id) {
    this.#save(this.students.filter((student) => student.id !== id), this.groups);
  }

  getStatistics(groupName) {
    const students = this.students.filter((student) => student.group === groupName);
    if (students.length === 0) {
      return { count: 0, average: null, successRate: null, debtors: 0 };
    }

    const grades = students.flatMap((student) =>
      SUBJECTS.map((subject) => student.grades[subject])
    );
    const debtors = students.filter((student) =>
      student.failedSubjects(SUBJECTS, PASSING_GRADE).length > 0
    ).length;

    return {
      count: students.length,
      average: grades.reduce((sum, grade) => sum + grade, 0) / grades.length,
      successRate: (students.length - debtors) / students.length * 100,
      debtors
    };
  }

  #ensureGroupExists(name) {
    if (!this.groups.some((group) => group.name === name)) {
      throw new Error('Спочатку створіть групу.');
    }
  }

  #save(nextStudents, nextGroups) {
    this.storage.save({ students: nextStudents, groups: nextGroups });
    this.students = nextStudents;
    this.groups = nextGroups;
  }
}
