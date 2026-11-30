export function calculateDeterminant(matrix) {
  const size = matrix.length;
  if (size === 1) return BigInt(matrix[0][0]);

  const values = matrix.map((row) => row.map((value) => BigInt(value)));
  let sign = 1n;
  let previousPivot = 1n;

  for (let pivotIndex = 0; pivotIndex < size - 1; pivotIndex += 1) {
    let pivotRow = pivotIndex;
    while (pivotRow < size && values[pivotRow][pivotIndex] === 0n) {
      pivotRow += 1;
    }
    if (pivotRow === size) return 0n;

    if (pivotRow !== pivotIndex) {
      [values[pivotIndex], values[pivotRow]] = [values[pivotRow], values[pivotIndex]];
      sign = -sign;
    }

    const pivot = values[pivotIndex][pivotIndex];
    for (let row = pivotIndex + 1; row < size; row += 1) {
      for (let column = pivotIndex + 1; column < size; column += 1) {
        const numerator =
          values[row][column] * pivot -
          values[row][pivotIndex] * values[pivotIndex][column];
        values[row][column] = numerator / previousPivot;
      }
      values[row][pivotIndex] = 0n;
    }
    previousPivot = pivot;
  }

  return sign * values[size - 1][size - 1];
}
