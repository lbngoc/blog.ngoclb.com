// {{< css.inline >}}<style>…</style>{{< /css.inline >}} — CSS được đánh dấu để layout đưa lên <head>.
export default function css({ inner }) {
  return inner.replace(/<style\b([^>]*)>/gi, "<style data-hoist$1>").trim();
}
