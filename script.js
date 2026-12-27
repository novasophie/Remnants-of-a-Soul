
// 1. The pages: add, rename or remove a page here and every file updates
const pages = [
  { file: "home.html",      name: "Home" },
  { file: "about.html",     name: "About" },
  { file: "library.html",   name: "Library" },
  { file: "prints.html",    name: "My 3d prints" },
];

// 2. The icons, shown in the right sidebar
const icons = [
  { title: "GitHub",    emoji: "GitHub", url: "https://github.com/novasophie", image: "assets/github.png" },
  { title: "Email",     emoji: "Email", url: "mailto:nova.star.lumiere@gmail.com", image: "assets/email.png" },
  { title: "Instagram", emoji: "Instagram", url: "https://instagram.com/i_love_cats520", image: "assets/instagram.png" },
];

// The address of your site. Replace the placeholder once your site is online.
const siteUrl = "https://novasophie.github.io/Remnants-of-a-Soul/";

// The code other people paste into their own site to show your button and link it to yours
const linkCode = `<a href="${siteUrl}"><img src="${siteUrl}/assets/button.gif" width="88" height="31" alt="Link me! button"></a>`;

// 3. The file that is open right now
const currentFile = window.location.pathname.split("/").pop() || "index.html";

// 4. Fill the left sidebar with page links
document.getElementById("sidebar").innerHTML =
  `<div class="menu-icon">☰</div>` +   // placeholder icon, shown only on narrow screens
  // The cat GIF at the top. The whole picture is the link to the front page (index.html).
  `<a href="index.html" class="site-logo"><img src="assets/jumpingcat-transparent.gif" alt="Front page"></a>` +
  pages.map(p =>
    `<a href="${p.file}" class="${p.file === currentFile ? "active" : ""}">${p.name}</a>`
  ).join("");

// 5. Fill the right sidebar with icon links, then the copyright line at the bottom
document.getElementById("rightbar").innerHTML =
  // Everything in this wrapper scrolls and fades at the bottom. The copyright line sits outside it, so it stays put.
  `<div class="rightbar-scroll">` +
  // The "Link me!" box: the button, then the code to copy beneath it. The button itself is not a link.
  `<div class="contact-box link-box"><h2>Link me!</h2>` +
  `<img class="link-button" src="assets/button.gif" alt="Link me! button"><br>` +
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
  `<p class="copyright">© ${new Date().getFullYear()} Nova | All rights reserved</p>`;

// 7. Everything is built: show the page now (see body:not(.ready) in style.css)
document.body.classList.add("ready");

// 8. Switching pages: a click on a page link loads the new page in the background and swaps only the
//    middle part. The sidebars, the frame and the overlay stay on screen, so nothing flashes.
let pageRequest = 0;             // counts the requests, so a slow old one cannot win over a newer one

async function showPage(url, addToHistory) {
  const request = ++pageRequest;
  let newPage;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Page not found");
    newPage = new DOMParser().parseFromString(await response.text(), "text/html");
  } catch (error) {
    window.location.href = url;  // if the page cannot be loaded this way, load it the normal way
    return;
  }

  const oldMain = document.querySelector("main.content");
  const newMain = newPage.querySelector("main.content");
  if (!oldMain || !newMain) {
    window.location.href = url;  // a page without this layout is loaded the normal way
    return;
  }
  if (request !== pageRequest) return;   // a newer click has already been chosen

  oldMain.replaceWith(document.importNode(newMain, true));
  document.title = newPage.title;
  document.querySelectorAll(".sidebar a").forEach(link => {
    link.classList.toggle("active", link.getAttribute("href") === url);
  });
  if (addToHistory) history.pushState({}, "", url);
  document.querySelector("main.content").scrollTop = 0;

  // Build any shelves on the new page (library.js defines this)
  if (typeof buildShelves === "function") buildShelves();
  buildPrintGallery();
}

document.getElementById("sidebar").addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;   // new tabs keep working
  const href = link.getAttribute("href");
  if (!href || !href.endsWith(".html")) return;
  event.preventDefault();
  showPage(href, true);
});

// The Back and Forward buttons show the page they point at
window.addEventListener("popstate", () => {
  showPage(window.location.pathname.split("/").pop() || "home.html", false);
});

// 9. The "My 3d prints" page: list the pictures from assets/prints/index.json, newest first
let countdownTimer = null;       // the one clock that counts down on the print page

// The countdown: reads assets/prints/next.json, which the capture script writes after each picture
async function showNextPrint() {
  clearInterval(countdownTimer);
  const box = document.getElementById("next-print");
  if (!box) return;

  let next;
  try {
    const response = await fetch("assets/prints/next.json");
    if (!response.ok) throw new Error("No time yet");
    next = new Date((await response.json()).next);
    if (isNaN(next)) throw new Error("Bad time");
  } catch (error) {
    box.textContent = "The next picture time is not known yet.";
    return;
  }

  const tick = () => {
    if (!box.isConnected) { clearInterval(countdownTimer); return; }   // the page was left
    const total = Math.max(0, Math.floor((next - Date.now()) / 1000));
    if (total === 0) {
      box.textContent = "The next picture is being taken now.";
      return;
    }
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    box.textContent = `Next picture in ${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}

async function buildPrintGallery() {
  const gallery = document.getElementById("print-gallery");
  if (!gallery) return;
  showNextPrint();

  try {
    const response = await fetch("assets/prints/index.json");
    if (!response.ok) throw new Error("No list yet");
    const names = await response.json();

    if (names.length === 0) {
      gallery.innerHTML = "<p>No pictures yet.</p>";
      return;
    }

    gallery.innerHTML = names.map(name => {
      // The file name is the date and time: 2026-12-27_15-00.jpg becomes "2026-12-27 15:00"
      const [day, time] = name.replace(".jpg", "").split("_");
      const label = `${day} ${time.replace("-", ":")}`;
      return `<figure class="print-item">
        <img src="assets/prints/${name}" alt="Printer camera picture from ${label}" loading="lazy">
        <figcaption>${label}</figcaption>
      </figure>`;
    }).join("");
  } catch (error) {
    gallery.innerHTML = "<p>The pictures can't be loaded here. Open the site with Live Server or on your website.</p>";
  }
}

buildPrintGallery();
