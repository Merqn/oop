const STORAGE_KEY = 'student-performance-rgr-v2';
const LEGACY_STORAGE_KEY = 'student-performance-rgr-v1';

export class StudentStorage {
  load() {
    const serialized = localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!serialized) return { students: [], groups: [] };

    const records = JSON.parse(serialized);
    if (Array.isArray(records)) {
      return {
        students: records,
        groups: [...new Set(records.map((student) => student.group))]
      };
    }
    if (!Array.isArray(records.students) || !Array.isArray(records.groups)) {
      throw new Error('Збережені дані студентів мають некоректний формат.');
    }
    return records;
  }

  save({ students, groups }) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      students,
      groups: groups.map((group) => group.name)
    }));
  }
}
