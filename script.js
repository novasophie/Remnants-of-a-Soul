// 1. The pages: add, rename or remove a page here and every file updates
const pages = [
  { file: "home.html",    name: "Home" },
  { file: "about.html",    name: "About" },
  { file: "projects.html", name: "Projects" },
];

// 2. The icons, shown in the right sidebar
const icons = [
  { title: "GitHub",    emoji: "Github", url: "https://github.com/yourname" },
  { title: "Email",     emoji: "Email", url: "mailto:you@example.com" },
  { title: "Instagram", emoji: "Instagram", url: "https://instagram.com/yourname" },
];

// 3. The file that is open right now
const currentFile = window.location.pathname.split("/").pop() || "index.html";

// 4. Fill the left sidebar with page links
document.getElementById("sidebar").innerHTML =
  `<div class="menu-icon">☰</div>` +   // placeholder icon, shown only on narrow screens
  "<h2>My Site</h2>" +
  pages.map(p =>
    `<a href="${p.file}" class="${p.file === currentFile ? "active" : ""}">${p.name}</a>`
  ).join("");

// 5. Fill the right sidebar with icon links
document.getElementById("rightbar").innerHTML =
  icons.map(i => `<a href="${i.url}" title="${i.title}">${i.emoji}</a>`).join("");

// 6. Random dots inside the content area, keeping them apart
const content = document.querySelector(".content");
const dotCount = 200;    // how many dots to try to place
const gap = 20;          // minimum space between two dots, in pixels
const maxTries = 100;    // attempts per dot before giving up on it
const placed = [];       // position and size of every dot already placed

const areaWidth = content.clientWidth;
const areaHeight = content.clientHeight;

for (let i = 0; i < dotCount; i++) {
  const size = 2 + Math.random() * 8;   // random size between 2px and 10px

  // Try random spots until one has enough space around it
  for (let attempt = 0; attempt < maxTries; attempt++) {
    const x = Math.random() * (areaWidth - size);
    const y = Math.random() * (areaHeight - size);

    const tooClose = placed.some(other => {
      const dx = x - other.x;
      const dy = y - other.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance < (size / 2 + other.size / 2 + gap);
    });

    if (!tooClose) {
      placed.push({ x, y, size });

      const dot = document.createElement("div");
      dot.className = "dot";
      dot.style.width = size + "px";
      dot.style.height = size + "px";
      dot.style.left = x + "px";
      dot.style.top = y + "px";
      content.prepend(dot);
      break;   // this dot is placed, move on to the next one
    }
  }
}