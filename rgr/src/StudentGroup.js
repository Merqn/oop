export class StudentGroup {
  constructor(name) {
    this.name = name.trim();
    if (!this.name) throw new Error('Введіть назву групи.');
  }
}
