// Festival dates come from the API as plain "YYYY-MM-DD" strings (Sequelize
// DATEONLY, no time component). Parsing that directly with `new Date(str)`
// treats it as UTC midnight, which then renders as the previous day in any
// timezone behind UTC — so the Y/M/D parts are pulled out and built into a
// local Date explicitly instead.
export function formatFestivalDate(dateString) {
  if (!dateString) return "";

  const [year, month, day] = String(dateString).slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return "";

  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-US", { month: "long", day: "2-digit", year: "2-digit" });
}
