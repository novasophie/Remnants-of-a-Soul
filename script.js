// 1. The pages: add, rename or remove a page here and every file updates
const pages = [
  { file: "home.html",      name: "Home" },
  { file: "about.html",     name: "About" },
  { file: "project-1.html", name: "Project 1" },
  { file: "project-2.html", name: "Project 2" },
  { file: "project-3.html", name: "Project 3" },
];

// 2. The icons, shown in the right sidebar
const icons = [
  { title: "GitHub",    emoji: "GitHub", url: "https://github.com/novasophie", image: "github.png" },
  { title: "Email",     emoji: "Email", url: "mailto:nova.star.lumiere@gmail.com", image: "email.png" },
  { title: "Instagram", emoji: "Instagram", url: "https://instagram.com/i_love_cats520", image: "instagram.png" },
];

// The address of your site. Replace the placeholder once your site is online.
const siteUrl = "https://yourwebsite.com";

// The code other people paste into their own site to show your button and link it to yours
const linkCode = `<a href="${siteUrl}"><img src="${siteUrl}/button.gif" width="88" height="31" alt="Link me! button"></a>`;

// 3. The file that is open right now
const currentFile = window.location.pathname.split("/").pop() || "index.html";

// 4. Fill the left sidebar with page links
document.getElementById("sidebar").innerHTML =
  `<div class="menu-icon">☰</div>` +   // placeholder icon, shown only on narrow screens
  // The cat GIF at the top. The whole picture is the link to the front page (index.html).
  `<a href="index.html" class="site-logo"><img src="jumpingcat-transparent.gif" alt="Front page"></a>` +
  pages.map(p =>
    `<a href="${p.file}" class="${p.file === currentFile ? "active" : ""}">${p.name}</a>`
  ).join("");

// 5. Fill the right sidebar with icon links, then the copyright line at the bottom
document.getElementById("rightbar").innerHTML =
  // Everything in this wrapper scrolls and fades at the bottom. The copyright line sits outside it, so it stays put.
  `<div class="rightbar-scroll">` +
  // The "Link me!" box: the button, then the code to copy beneath it. The button itself is not a link.
  `<div class="contact-box link-box"><h2>Link me!</h2>` +
  `<img class="link-button" src="button.gif" alt="Link me! button"><br>` +
  `<p>Copy this code to your site:</p><br>` +
  `<textarea class="link-code" readonly rows="4">${linkCode}</textarea>` +
  `</div>` +
  // Anything you add here appears ABOVE the contact box
  `<div class="contact-box"><h2>Contact</h2>` +
  icons.map(i => {
    // The visible text is the address itself (for email, the address without "mailto:")
    const label = i.url.replace("mailto:", "");
    const link = `<a href="${i.url}" title="${i.title}">${label}</a>`;
    // If the icon has a picture, show it next to the link. Only the link text is clickable.
    return i.image
      ? `<div class="icon-row"><img src="${i.image}" alt="">${link}</div>`
      : link;
  }).join("") +
  `</div>` +
  // Anything you add here appears BENEATH the contact box
  `</div>` +
  // The year is read from the visitor's clock, so it always shows the current year
  `<p class="copyright">© ${new Date().getFullYear()} Nova. All rights reserved.</p>`;

// 6. Random dots inside the content area, kept inside its border and apart from each other
const content = document.querySelector(".content");
const dotCount = 200;    // how many dots to try to place
const gap = 20;          // minimum space between two dots, in pixels
const maxTries = 100;    // attempts per dot before giving up on it
const border = 9;        // thickness of the content's border, in pixels (matches box-shadow in style.css)
const placed = [];       // position and size of every dot already placed

// The usable area is the content box minus the border on every side
const areaWidth = content.clientWidth - border * 2;
const areaHeight = content.clientHeight - border * 2;

for (let i = 0; i < dotCount; i++) {
  const size = 2 + Math.random() * 8;   // random size between 2px and 10px

  // Try random spots until one has enough space around it
  for (let attempt = 0; attempt < maxTries; attempt++) {
    // Positions start after the border, so dots never sit on top of it
    const x = border + Math.random() * (areaWidth - size);
    const y = border + Math.random() * (areaHeight - size);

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
