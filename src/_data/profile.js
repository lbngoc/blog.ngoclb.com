// Hồ sơ tác giả dùng chung 3 site (footer, about, JSON-LD Person, CV PDF). Nguồn: about cũ + CV cũ (2021).
// Không bịa sự kiện: mục không suy ra được để rỗng + TODO(owner) — khối tương ứng tự ẩn khi rỗng.
import site from "./site.js";

export default {
  name: "Ngoc Luong",
  brand: "ngoclb",
  role: "Fullstack Developer",
  tagline: "Developer. Mostly vibe-coding at home these days.",
  // TODO(owner): thêm ảnh chân dung vào content/images/ rồi điền đường dẫn (vd "/images/profile.jpg"); rỗng ⇒ ẩn ảnh.
  avatar: "",
  location: "Ho Chi Minh City, Vietnam",
  email: site.social.email,
  social: [
    { key: "github", label: "GitHub", url: site.social.github },
    { key: "linkedin", label: "LinkedIn", url: site.social.linkedin },
    { key: "stackoverflow", label: "Stack Overflow", url: site.social.stackoverflow },
  ],
  now: "These days I mostly code at home, pairing with Claude Code (Max) on side projects, tooling and this site.",
  skills: [
    { group: "Frontend", items: ["JavaScript", "TypeScript", "Angular", "React", "Vue", "HTML & CSS", "Sass / Less", "Bootstrap", "Tailwind CSS"] },
    { group: "Backend", items: ["PHP (Yii, Laravel, Zend)", "Node.js", "WordPress", "Drupal", ".NET Framework", "Ruby on Rails", "WebSocket"] },
    { group: "Mobile", items: ["Ionic Framework", "NativeScript", "Java (Android)"] },
    { group: "Data", items: ["MySQL", "MSSQL", "MongoDB", "Firebase"] },
    { group: "DevOps & tools", items: ["Apache / Nginx / LiteSpeed / IIS", "Docker", "Vagrant", "AWS", "Git / SVN / Mercurial", "Shell / Bash", "UNIX"] },
  ],
  // Mới → cũ. "Present" chỉ hiện khi `current: true`; `end` rỗng và không `current` ⇒ chỉ hiện năm bắt đầu. `projects` = slug project trên work (test/profile.test.js kiểm tồn tại).
  experience: [
    {
      start: "2016",
      // TODO(owner): điền năm kết thúc nếu đã nghỉ (CV cũ ghi "2016-202?"); đang làm thì thêm `current: true`.
      end: "",
      role: "Mobile Developer",
      org: "CarMD.com Corp.",
      // TODO(owner): xác nhận — summary suy ra từ dự án, chưa có nguồn.
      summary: "Ionic / Angular apps for automotive diagnostic tools.",
      projects: ["auto-rater"],
    },
    { start: "2014", end: "2016", role: "Web & Mobile Developer", org: "LARION Computing" },
    { start: "2013", end: "2014", role: "Junior Developer", org: "TMA Solutions" },
  ],
  education: [{ start: "2008", end: "2013", school: "University of Da Lat", degree: "Bachelor in Software Engineering" }],
  // TODO(owner): công cụ / setup đang dùng (editor, terminal, máy…) — rỗng ⇒ ẩn khối "Uses".
  uses: [],
  cvFile: "/cv.pdf",
};
