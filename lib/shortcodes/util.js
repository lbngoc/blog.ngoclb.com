export const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Tham số: vị trí (args[]) hoặc tên (named); trả giá trị theo tên trước, vị trí sau.
export const pick = ({ args, named }, name, index) => named[name] ?? (index !== undefined ? args[index] : undefined);

export const isTrue = (v) => v === true || v === "true" || v === "1" || v === "";

export const cssLength = (v, fallback) => {
  if (v === undefined || v === null || v === "") return fallback;
  return /^\d+(\.\d+)?$/.test(String(v)) ? `${v}px` : String(v);
};
