const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const toDate = (d) => (d instanceof Date ? d : new Date(d));

// Chuỗi gốc dạng YYYY-MM-DD… giữ đúng ngày tác giả ghi (không lệch theo múi giờ).
const ymd = (d) => (typeof d === "string" ? /^(\d{4})-(\d{2})-(\d{2})/.exec(d) : null);

// "January 2, 2006" theo tiếng Anh (site.dateFormat); dùng UTC để không lệch ngày theo máy build.
export function readableDate(d) {
  const m = ymd(d);
  if (m) return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
  const x = toDate(d);
  return `${MONTHS[x.getUTCMonth()]} ${x.getUTCDate()}, ${x.getUTCFullYear()}`;
}

export function isoDate(d) {
  return toDate(d).toISOString();
}
