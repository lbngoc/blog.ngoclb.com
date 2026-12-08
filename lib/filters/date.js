const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const toDate = (d) => (d instanceof Date ? d : new Date(d));

// "January 2, 2006" theo tiếng Anh (site.dateFormat); dùng UTC để không lệch ngày theo máy build.
export function readableDate(d) {
  const x = toDate(d);
  return `${MONTHS[x.getUTCMonth()]} ${x.getUTCDate()}, ${x.getUTCFullYear()}`;
}

export function isoDate(d) {
  return toDate(d).toISOString();
}
