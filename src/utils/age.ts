export function calcAge(birthDate: string | Date): number {
  const birth = new Date(birthDate);
  const today = new Date();

  let age = today.getFullYear() - birth.getFullYear();
  const monthDifference = today.getMonth() - birth.getMonth();
  const dayDifference = today.getDate() - birth.getDate();

  if (monthDifference < 0 || (monthDifference === 0 && dayDifference < 0)) {
    age--;
  }

  return age;
}

export function indefiniteArticle(n: number): "a" | "an" {
  const digits = Math.abs(Math.trunc(n)).toString();
  const leadingGroup = Number(digits.slice(0, digits.length % 3 || 3));
  return digits.startsWith("8") || leadingGroup === 11 || leadingGroup === 18
    ? "an"
    : "a";
}
