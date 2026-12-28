
// 1. The pages: add, rename or remove a page here and every file updates
const pages = [
  { file: "home.html",      name: "Home" },
  { file: "about.html",     name: "About" },
  { file: "library.html",   name: "Library" },
  { file: "prints.html",    name: "My 3d prints" },
  { file: "diary.html",     name: "Diary" },
  { file: "poems.html",     name: "Poems" },
  { file: "guestbook.html", name: "Guestbook" },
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
const linkCode = `<a href="${siteUrl}"><img src="${siteUrl}assets/button.gif" width="88" height="31" alt="Link me! button"></a>`;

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
    link.classList.toggle("active", !link.classList.contains("site-logo") && link.getAttribute("href") === url);
  });
  if (addToHistory) history.pushState({}, "", url);
  document.querySelector("main.content").scrollTop = 0;

  // Build any shelves on the new page (library.js defines this)
  if (typeof buildShelves === "function") buildShelves();
  buildPrintGallery();
  buildDoneGallery();
  buildRecentPrint();
  buildDiary();
  buildHomeDiary();
  buildPoems();
  buildGuestbook();
  if (typeof buildGuestbookAdmin === "function") buildGuestbookAdmin();   // only on the hidden page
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

// Escapes text before it goes into HTML, so a title can never break the page
function printEsc(text) {
  return String(text).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

// The label for one picture: 2026-12-27_15-00.jpg (or archive/...) becomes "2026-12-27 15:00"
function printLabel(name) {
  const [day, time] = name.replace("archive/", "").replace(".jpg", "").split("_");
  return `${day} ${(time || "").replace("-", ":")}`;
}

// One picture of the printer, with its time under it
function printFigure(name) {
  const label = printLabel(name);
  return `<figure class="print-item">
    <img src="assets/prints/${name}" alt="Printer camera picture from ${label}" loading="lazy">
    <figcaption>${label}</figcaption>
  </figure>`;
}

// The printer's pictures. index.json lists the newest picture first, then the archive.
// The page shows only the newest one; the older ones stay in the closed Archive box until someone opens it.
async function buildPrintGallery() {
  const gallery = document.getElementById("print-gallery");
  if (!gallery) return;
  showNextPrint();

  const archive = document.getElementById("print-archive");
  const archiveList = document.getElementById("print-archive-list");
  try {
    const response = await fetch("assets/prints/index.json");
    if (!response.ok) throw new Error("No list yet");
    const names = await response.json();

    if (names.length === 0) {
      gallery.innerHTML = "<p>No pictures yet.</p>";
      if (archive) archive.hidden = true;
      return;
    }

    gallery.innerHTML = printFigure(names[0]);
    const older = names.slice(1);
    if (archive) {
      archive.hidden = older.length === 0;
      archive.querySelector("summary").textContent = `Archive (${older.length} ${older.length === 1 ? "picture" : "pictures"})`;
      archiveList.innerHTML = older.map(printFigure).join("");
    }
  } catch (error) {
    gallery.innerHTML = "<p>The pictures can't be loaded here. Open the site with Live Server or on your website.</p>";
  }
}

// HOW TO ADD A FINISHED PRINT (no code changes needed)
// All finished prints are listed in assets/done/index.json. Open that file in any text editor.
// 1. Put the photo in the assets/done folder. Photos are cropped to 4:3 in the gallery.
// 2. In index.json, copy one whole block, from { to }, and paste it at the TOP of the list, right after the [.
//    The first block is the newest: it is the one shown under "Recent Prints" on the home page.
// 3. Change its values:
//    "file":  the photo's exact file name, e.g. "my-print.jpg"
//    "title": the first line under the photo
//    "text":  optional, a second line
//    "date":  optional, e.g. "2026-12-28"
// 4. Put a comma after the } of every block except the last one, and none after the last value inside a block.
// 5. Save the file and reload the page.
// Example of a list with two prints:
//   [
//     { "file": "my-print.jpg", "title": "first line", "text": "second line", "date": "2026-12-28" },
//     { "file": "printducks.jpg", "title": "the army is groooowwwinggggg" }
//   ]

// Finished prints: assets/done/index.json lists them, newest first
async function loadDonePrints() {
  const response = await fetch("assets/done/index.json");
  if (!response.ok) throw new Error("No finished prints yet");
  return response.json();
}

// The swipeable gallery of finished prints on the prints page. Swipe, or use the arrows.
async function buildDoneGallery() {
  const box = document.getElementById("done-gallery");
  if (!box) return;

  let items;
  try {
    items = await loadDonePrints();
  } catch (error) {
    box.innerHTML = "<p>Finished prints can't be loaded here.</p>";
    return;
  }
  if (items.length === 0) {
    box.innerHTML = "<p>No finished prints yet.</p>";
    return;
  }

  const slides = items.map(item =>
    `<figure class="done-slide">
      <img src="assets/done/${printEsc(item.file)}" alt="${printEsc(item.title)}" loading="lazy">
      <figcaption>${printEsc(item.title)}${item.text ? "<br>" + printEsc(item.text) : ""}${item.date ? "<br>" + printEsc(item.date) : ""}</figcaption>
    </figure>`
  ).join("");
  const nav = items.length > 1
    ? `<div class="done-nav"><button class="done-prev" aria-label="Previous print">◀</button><span class="done-count"></span><button class="done-next" aria-label="Next print">▶</button></div>`
    : "";
  box.innerHTML = `<div class="done-track">${slides}</div>${nav}`;

  const track = box.querySelector(".done-track");
  const count = box.querySelector(".done-count");
  const update = () => {
    if (!count) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    count.textContent = `${index + 1} / ${items.length}`;
  };
  track.addEventListener("scroll", update, { passive: true });
  const prevButton = box.querySelector(".done-prev");
  const nextButton = box.querySelector(".done-next");
  if (prevButton) prevButton.addEventListener("click", () => track.scrollBy({ left: -track.clientWidth, behavior: "smooth" }));
  if (nextButton) nextButton.addEventListener("click", () => track.scrollBy({ left: track.clientWidth, behavior: "smooth" }));
  update();
}

// The home page's "Recent Prints": the newest finished print, linked to the prints page.
// If there are no finished prints yet, the picture that is already on the page stays.
async function buildRecentPrint() {
  const box = document.getElementById("recent-print");
  if (!box) return;

  let items;
  try {
    items = await loadDonePrints();
  } catch (error) {
    return;
  }
  if (items.length === 0) return;

  const newest = items[0];
  box.innerHTML = `<a href="prints.html"><img src="assets/done/${printEsc(newest.file)}" alt="${printEsc(newest.title)}" style="width: 100%; height: auto;"></a>` +
    `<p>${printEsc(newest.title)}${newest.text ? "<br>" + printEsc(newest.text) : ""}</p>`;
}

buildPrintGallery();
buildDoneGallery();
buildRecentPrint();

// HOW TO ADD A DIARY ENTRY (no code changes needed)
// All entries live in diary/entries.json. Open that file in any text editor.
// 1. Copy one whole block, from { to }.
// 2. Change its values:
//    "date":   the day, written YEAR-MONTH-DAY, e.g. "2026-12-27"
//    "time":   optional, 24-hour HH:MM, e.g. "20:02". Entries from the same day show newest first by this time.
//    "title":  the heading of the entry
//    "text":   the text. Leave an empty line between paragraphs by writing \n\n inside the quotes.
//    "images": optional list of picture paths, e.g. ["assets/diary/cat.jpg"]. Put the pictures in the assets/diary folder.
// 3. Put a comma after the } of every block except the last one.
// 4. Save the file and reload the page.
// Inside "text", write \" for quotation marks. JSON files cannot hold comments, so these notes are here and in script.js.
// 10. The diary page: the entries from diary/entries.json, newest first, with a date jump and a search
function formatDiaryDate(date) {
  return new Date(date + "T12:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

// One entry as an article: the title, the date, then each paragraph (paragraphs are split by an empty line)
function makeDiaryEntry(entry) {
  const article = document.createElement("article");
  article.className = "diary-entry";

  const title = document.createElement("h3");
  title.textContent = entry.title;
  const date = document.createElement("p");
  date.className = "diary-date";
  date.textContent = formatDiaryDate(entry.date);
  article.append(title, date);

  (entry.text || "").split(/\n\s*\n/).forEach(paragraph => {
    if (!paragraph.trim()) return;
    const p = document.createElement("p");
    p.textContent = paragraph.trim();
    article.append(p);
  });
  (entry.images || []).forEach(src => {
    const img = document.createElement("img");
    img.src = src;
    img.alt = entry.title;
    img.loading = "lazy";
    img.className = "diary-image";
    article.append(img);
  });
  return article;
}

async function buildDiary() {
  const list = document.getElementById("diary-entries");
  if (!list) return;
  const dateInput = document.getElementById("diary-date");
  const searchInput = document.getElementById("diary-search");
  const status = document.getElementById("diary-status");

  let entries;
  try {
    const response = await fetch("diary/entries.json");
    if (!response.ok) throw new Error("No diary yet");
    entries = await response.json();
  } catch (error) {
    list.innerHTML = "<p>The diary can't be loaded here. Open the site with Live Server or on your website.</p>";
    return;
  }
  entries.sort((a, b) => (b.date + " " + (b.time || "")).localeCompare(a.date + " " + (a.time || "")));   // newest first

  const showEntries = () => {
    const date = dateInput.value;                        // YYYY-MM-DD, or empty for "all"
    const search = searchInput.value.trim();
    let chosen = entries;
    let message = "";

    if (search) {
      const words = search.toLowerCase();
      chosen = chosen.filter(e => (e.title + " " + (e.text || "")).toLowerCase().includes(words));
      message = chosen.length
        ? `${chosen.length} ${chosen.length === 1 ? "entry" : "entries"} found for "${search}".`
        : `Nothing found for "${search}".`;
    }

    if (date) {
      const exact = chosen.filter(e => e.date === date);
      if (exact.length) {
        chosen = exact;
      } else {
        // No entry on that day: show the closest earlier one instead
        chosen = chosen.filter(e => e.date < date).slice(0, 1);
        message = chosen.length
          ? "No entry on that day. Showing the one before it."
          : "No entry on or before that day.";
      }
    }

    if (entries.length === 0) message = "No entries yet.";
    status.textContent = message;
    list.replaceChildren(...chosen.map(makeDiaryEntry));
  };

  dateInput.addEventListener("input", showEntries);
  searchInput.addEventListener("input", showEntries);
  showEntries();
}

buildDiary();

// 11. The home page's "Diary entry of the day": every entry from today, newest to oldest
async function buildHomeDiary() {
  const box = document.getElementById("home-diary");
  if (!box) return;
  const today = new Date().toLocaleDateString("sv-SE");   // YYYY-MM-DD in the visitor's local time

  try {
    const response = await fetch("diary/entries.json");
    if (!response.ok) throw new Error("No diary yet");
    const entries = await response.json();
    const todays = entries
      .filter(e => e.date === today)
      .sort((a, b) => (b.time || "").localeCompare(a.time || ""));

    if (todays.length === 0) {
      box.innerHTML = "<p>No diary entries today yet.</p>";
    } else {
      box.replaceChildren(...todays.map(makeDiaryEntry));
    }
  } catch (error) {
    box.innerHTML = "<p>The diary can't be loaded here.</p>";
  }
}

buildHomeDiary();


// ---------- 12. THE POEM BOOK (Fractions of a Soul) ----------
// The book opens with one picture, then the cover, then the tag page. After that the poems
// follow on. Each page holds as much text as fits, so a long poem runs over several pages.
// Click the right page to turn forward, the left page to turn back, or use the arrow keys.

// The tag names, as they are used in the Notion database
const POEM_MOODS = ["chaotic", "dark", "hopeful", "melancholy", "tender"];
const POEM_TROPES = ["fluff", "angst/comfort", "angst/no comfort", "dead dove do not eat", "bittersweet", "slow burn", "open ending"];

// Builds an element. Text is set with textContent, so nothing from the data is run as code.
function poemEl(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function poemChips(names, kind) {
  const row = poemEl("div", "poem-chips");
  names.forEach(name => row.append(poemEl("span", "poem-chip poem-chip-" + kind, name)));
  return row;
}

// The one picture of the book, on the first left-hand page
function poemPicture() {
  const box = poemEl("div", "picture-placeholder");
  box.append(poemEl("span", "", "picture placeholder"));
  return box;
}

// A page is full when its content runs past the bottom edge
function poemFits(page) {
  return page.scrollHeight <= page.clientHeight + 1;
}

// The mood, trope and lost-piece tags under a poem's title
function poemTagRow(poem) {
  const row = poemEl("div", "poem-chips");
  (poem.mood || []).forEach(name => row.append(poemEl("span", "poem-chip poem-chip-mood", name)));
  (poem.tropes || []).forEach(name => row.append(poemEl("span", "poem-chip poem-chip-trope", name)));
  (poem.tags || []).forEach(name => row.append(poemEl("span", "poem-chip poem-chip-lost", name)));
  return row;
}

// One line of text. The text is kept too, so a long line can be cut at a space later.
function poemLine(line, className) {
  if (line.trim() === "") return { node: poemEl("div", "poem-gap"), text: null, className: null };
  return { node: poemEl("div", className, line), text: line, className: className };
}

// The pieces of one poem in reading order: title, tags, lines, then the note
function poemPieces(poem) {
  const pieces = [
    { node: poemEl("h3", "poem-title", poem.title), text: null, className: null },
    { node: poemTagRow(poem), text: null, className: null }
  ];
  poem.text.split("\n").forEach(line => pieces.push(poemLine(line, "poem-line")));
  if (poem.note) {
    pieces.push({ node: poemEl("div", "poem-gap"), text: null, className: null });
    poem.note.split("\n").forEach(line => pieces.push(poemLine(line, "poem-note-line")));
  }
  return pieces;
}

// Fills the pages with the pieces of one poem. The measurer is a page of the same size as the
// real ones, so it shows how much fits. A piece that does not fit goes on the next page. A line
// too long for an empty page is cut at a space, and the rest of it goes on the next page.
function poemPaginate(measurer, pieces) {
  const pages = [];
  let page = [];
  const queue = pieces.slice();
  measurer.replaceChildren();

  function nextPage() {
    if (page.length) pages.push(page);
    page = [];
    measurer.replaceChildren();
  }

  while (queue.length) {
    const piece = queue.shift();
    measurer.append(piece.node);
    if (poemFits(measurer)) {
      page.push(piece.node);
      continue;
    }
    piece.node.remove();

    // Start a fresh page and try the piece there
    if (page.length) {
      nextPage();
      queue.unshift(piece);
      continue;
    }

    // Too big even for an empty page: cut it at spaces, if it has any
    if (piece.text === null || piece.text.indexOf(" ") === -1) {
      page.push(piece.node);   // nothing to cut, so it stays whole
      continue;
    }
    const words = piece.text.split(" ");
    let best = 1;
    let low = 1;
    let high = words.length - 1;
    while (low <= high) {
      const middle = (low + high) >> 1;
      piece.node.textContent = words.slice(0, middle).join(" ");
      measurer.append(piece.node);
      const fits = poemFits(measurer);
      piece.node.remove();
      if (fits) { best = middle; low = middle + 1; } else { high = middle - 1; }
    }
    piece.node.textContent = words.slice(0, best).join(" ");
    page.push(piece.node);
    nextPage();
    queue.unshift(poemLine(words.slice(best).join(" "), piece.className));
  }
  if (page.length) pages.push(page);
  return pages;
}

// The pages of one poem, as page elements
function poemPages(measurer, poem) {
  return poemPaginate(measurer, poemPieces(poem)).map(nodes => {
    const page = poemEl("div", "poem-page");
    page.append(...nodes);
    return page;
  });
}

async function buildPoems() {
  const book = document.getElementById("poem-book");
  if (!book) return;   // this page is not the poems page

  let poems;
  try {
    const response = await fetch("poems/fragments.json");
    if (!response.ok) throw new Error("No poems yet");
    poems = await response.json();
  } catch (error) {
    book.innerHTML = "<p>The poems can't be loaded here.</p>";
    return;
  }
  // Oldest first, so the book reads in the order the poems were written
  poems.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));

  // Wait until the page and its pixel font are ready, so the text is measured at its real size
  if (document.readyState !== "complete") await new Promise(resolve => window.addEventListener("load", resolve, { once: true }));
  await document.fonts.ready;

  // The open spread, and the buttons under it
  const stage = poemEl("div", "poem-stage");
  const prev = poemEl("button", "", "◀ back");
  const next = poemEl("button", "", "next ▶");
  const count = poemEl("span", "poem-count");
  const nav = poemEl("div", "poem-nav");
  // Paper notes under the book, one per tag colour. They go inside the open spread, behind the pages
  // and over the book's border, and they stay put on every page.
  const notesEls = [];
  ["mood", "lost"].forEach((kind, i) => {
    const note = poemEl("div", "poem-note poem-note-" + kind);
    note.style.left = (i === 0 ? 150 : 570) + "px";
    note.style.transform = "rotate(" + [-2, -1][i] + "deg)";
    if (kind === "lost") note.append(poemEl("span", "poem-note-text", "\u00A9 " + new Date().getFullYear() + " Nova | All rights reserved"));
    notesEls.push(note);
  });
  book.replaceChildren(stage);

  // A hidden spread, the same size as the real ones, used to measure the text
  const probe = poemEl("div", "poem-spread");
  const measurer = poemEl("div", "poem-page");
  probe.append(measurer);
  stage.append(probe);

  // The cover pages first: the one picture, then the title
  const picture = poemEl("div", "poem-page poem-left");
    picture.append(poemPicture());
  const cover = poemEl("div", "poem-page poem-cover");
  cover.append(
    poemEl("h3", "", "Fractions of a Soul"),
    poemEl("p", "poem-small", "poems and fragments"),
    poemEl("p", "poem-small poem-hint", "click here to turn to a new page...")
  );

  // The tag page: what the tags mean, and what the lost pieces are
  const tagLeft = poemEl("div", "poem-page poem-left");
  tagLeft.append(
    poemEl("h3", "", "The tags"),
    poemEl("p", "poem-label", "Mood"),
    poemChips(POEM_MOODS, "Mood"),
    poemEl("p", "poem-label", "Tropes"),
    poemEl("p", "poem-small", "Tropes act as inspiration for if i ever want to make it into a short story..."),
    poemChips(POEM_TROPES, "trope")
  );
  const tagRight = poemEl("div", "poem-page");
  tagRight.append(
    poemEl("p", "poem-label", "Lost pieces in the abyss"),
    poemChips(["lost pieces in the abyss"], "lost"),
    poemEl("p", "poem-small", "Tiny quotes, single words, unfinished thoughts and side notes that probably never will be finished. They stay in the book with their own tag.")
  );

  // Every page in order. The poems run on from the tag page, as many pages as they need.
  const pages = [picture, cover, tagLeft, tagRight];
  poems.forEach(poem => pages.push(...poemPages(measurer, poem)));
  probe.remove();

  // Pages are read in pairs: the left page and the right page of one spread
  const spreadCount = Math.ceil(pages.length / 2);
  let current = 0;

  // Whether a page turn is in progress
  let busy = false;

  // Shows one spread with no animation: the two pages side by side, with the index tabs on the edge
  function show(index) {
    current = index;
    const left = pages[index * 2];
    const right = pages[index * 2 + 1] || poemEl("div", "poem-page");
    left.classList.add("poem-left");
    right.classList.add("poem-right");

    const spread = poemEl("div", "poem-spread");
    spread.append(...notesEls, left, right);
    // Clicking the left half turns back, the right half turns on (unless the reader is selecting text)
    spread.onclick = event => {
      if (busy || window.getSelection().toString()) return;
      const box = spread.getBoundingClientRect();
      turn(event.clientX < box.left + box.width / 2 ? -1 : 1);
    };
    stage.replaceChildren(spread);

    prev.disabled = index === 0;
    next.disabled = index === spreadCount - 1;
    const first = index * 2 + 1;
    const last = Math.min(index * 2 + 2, pages.length);
    count.textContent = first === last ? `page ${first} of ${pages.length}` : `pages ${first}-${last} of ${pages.length}`;
  }
  // A copy of a page, so the same page can sit in the flipping leaf and in the spread at once
  function pageCopy(page, side) {
    const copy = page.cloneNode(true);
    copy.classList.remove("poem-left", "poem-right");
    copy.classList.add(side);
    return copy;
  }

  // Turns the book one spread: a leaf lifts from the spine and flips over to the other side
  function turn(step) {
    if (busy) return;
    const target = current + step;
    if (target < 0 || target >= spreadCount) return;

    const blank = () => poemEl("div", "poem-page");
    const oldLeft = pages[current * 2];
    const oldRight = pages[current * 2 + 1] || blank();
    const newLeft = pages[target * 2];
    const newRight = pages[target * 2 + 1] || blank();

    const spread = poemEl("div", "poem-spread");
    const leaf = poemEl("div", "poem-leaf");
    const front = poemEl("div", "poem-face");
    const back = poemEl("div", "poem-face poem-face-back");

    if (step > 0) {
      // Forward: the right page flips over onto the left
      spread.append(pageCopy(oldLeft, "poem-left"), pageCopy(newRight, "poem-right"));
      front.append(pageCopy(oldRight, "poem-right"));
      back.append(pageCopy(newLeft, "poem-left"));
      leaf.classList.add("poem-leaf-forward");
    } else {
      // Backward: the left page flips over onto the right
      spread.append(pageCopy(newLeft, "poem-left"), pageCopy(oldRight, "poem-right"));
      front.append(pageCopy(oldLeft, "poem-left"));
      back.append(pageCopy(newRight, "poem-right"));
      leaf.classList.add("poem-leaf-backward");
    }

    leaf.append(front, back);
    spread.append(...notesEls, leaf);
    stage.replaceChildren(spread);

    busy = true;
    leaf.animate(
      [{ transform: "rotateY(0deg)" }, { transform: step > 0 ? "rotateY(-180deg)" : "rotateY(180deg)" }],
      { duration: 800, easing: "ease-in-out", fill: "forwards" }
    ).finished.then(() => {
      busy = false;
      show(target);
    });
  }
  prev.addEventListener("click", () => turn(-1));
  next.addEventListener("click", () => turn(1));
  window.poemTurn = turn;
  // The book opens the same way as the library books: a small book (the size of its cover) sits in the centre,
  // grows to full size over 800ms, and its cover turns over to the left while it grows.
  function openBook() {
    busy = true;
    const spread = poemEl("div", "poem-spread");
    const leftCopy = pageCopy(pages[0], "poem-left");
    const rightCopy = pageCopy(pages[1], "poem-right");
    leftCopy.style.opacity = "0";
    rightCopy.style.opacity = "0";
    const leaf = poemEl("div", "poem-leaf poem-leaf-forward");
    const front = poemEl("div", "poem-face poem-book-cover", "Fractions of a Soul");
    const back = poemEl("div", "poem-face poem-face-back");
    back.append(pageCopy(pages[0], "poem-left"));
    leaf.append(front, back);
    spread.append(...notesEls, leftCopy, rightCopy, leaf);
    stage.replaceChildren(spread);

    // The starting pose: the cover is the right half of the book, so it is moved to the centre and scaled down
    const scale = 150 / (900 / 2);
    const x = -(900 / 4) * scale;
    rightCopy.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 450, duration: 1, fill: "both" });
    spread.animate(
      [{ transform: "translate(" + x + "px, 0px) scale(" + scale + ")" }, { transform: "none" }],
      { duration: 800, easing: "ease" }
    );
    leaf.animate(
      [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }],
      { duration: 800, easing: "ease", fill: "both" }
    ).finished.then(() => {
      busy = false;
      show(0);
    });
  }
  openBook();
}

// The arrow keys turn the pages too. The listener is added once, for every page visit.
if (!window.poemKeysAdded) {
  window.poemKeysAdded = true;
  document.addEventListener("keydown", event => {
    const book = document.getElementById("poem-book");
    if (!book || !window.poemTurn || !book.querySelector(".poem-stage")) return;
    if (event.key === "ArrowRight") window.poemTurn(1);
    if (event.key === "ArrowLeft") window.poemTurn(-1);
  });
}

buildPoems();


// ---------- 13. THE GUESTBOOK ----------
// The letters are stored in the Supabase project "remnants-of-a-soul", in the table "guestbook".
// A new letter stays hidden until it is approved on the hidden page, guestbook-admin.html.
// The key below is a PUBLISHABLE key. It is meant to be public: the database rules only let visitors
// add letters and read approved ones. Never paste a "secret" or "service_role" key into this file.
const GUESTBOOK = {
  site: "https://dithqavuldpuzzdahcmh.supabase.co",
  key: "sb_publishable_8fZeymKW8d2O0fCBH2Sujw_200aoX_t",
};
const GUESTBOOK_TABLE = GUESTBOOK.site + "/rest/v1/guestbook";

// Builds an element. The text is set with textContent, so nothing a visitor types can run as code.
function guestEl(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function guestDate(value) {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

// Adds https:// if it is missing. Returns "" for no website, and null if it is not a web address.
function guestWebsite(text) {
  const typed = text.trim();
  if (!typed) return "";
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : "https://" + typed);
    const isWeb = url.protocol === "https:" || url.protocol === "http:";
    return isWeb && url.hostname.includes(".") && url.href.length <= 200 ? url.href : null;
  } catch (error) {
    return null;
  }
}

// One letter: the nickname, the website, the date, the favourites, the comment, then Nova's answer
function guestLetter(letter, showReply = true) {
  const article = guestEl("article", "guest-letter");

  article.append(guestEl("h3", "", letter.name));
  const website = guestWebsite(letter.website || "");
  if (website) {
    // Shown without the "https://" and the last slash, so it is easier to read
    const link = guestEl("a", "guest-website", website.replace(/^https?:\/\//, "").replace(/\/$/, ""));
    link.href = website;
    link.target = "_blank";
    link.rel = "nofollow ugc noopener noreferrer";
    article.append(link);
  }
  article.append(guestEl("p", "guest-date", guestDate(letter.created_at)));

  const favourites = guestEl("p", "guest-favourites");
  if (letter.favourite_book) favourites.append(guestEl("span", "", "Favourite book: " + letter.favourite_book));
  if (letter.favourite_animal) favourites.append(guestEl("span", "", "Favourite animal: " + letter.favourite_animal));
  if (favourites.childNodes.length) article.append(favourites);

  article.append(guestEl("p", "guest-message", letter.message));

  if (showReply && letter.reply) {
    const reply = guestEl("div", "guest-reply");
    reply.append(guestEl("p", "guest-reply-name", "Nova answered:"), guestEl("p", "guest-message", letter.reply));
    article.append(reply);
  }
  return article;
}

async function buildGuestbook() {
  const form = document.getElementById("guest-form");
  const list = document.getElementById("guest-letters");
  if (!form || !list) return;
  const status = document.getElementById("guest-status");
  const button = form.querySelector("button");
  const field = name => form.elements[name].value.trim();

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const website = guestWebsite(field("website"));
    if (website === null) {
      status.textContent = "That website address doesn't look right. Fix it, or leave it empty.";
      form.elements.website.focus();
      return;
    }
    if (["name", "book", "animal", "message"].some(name => !field(name))) {
      status.textContent = "Please fill in everything except the website.";
      return;
    }

    button.disabled = true;
    status.textContent = "Sending...";
    try {
      // "subject" is a trap: people can't see it, but spam bots fill it in. Their letters are not sent.
      if (!field("subject")) {
        const response = await fetch(GUESTBOOK_TABLE, {
          method: "POST",
          headers: { apikey: GUESTBOOK.key, "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify({
            name: field("name"),
            favourite_book: field("book"),
            favourite_animal: field("animal"),
            website: website || null,
            message: field("message"),
          }),
        });
        if (!response.ok) throw new Error("Not saved: " + response.status);
      }
      form.reset();
      status.textContent = "Thank you! Your letter will show up here once I've read it.";
    } catch (error) {
      status.textContent = "Your letter couldn't be sent right now. Nothing you typed is lost, so please try again later.";
    }
    button.disabled = false;
  });

  try {
    const columns = "id,created_at,name,website,favourite_book,favourite_animal,message,reply";
    const response = await fetch(`${GUESTBOOK_TABLE}?select=${columns}&order=created_at.desc&limit=200`,
      { headers: { apikey: GUESTBOOK.key } });
    if (!response.ok) throw new Error("No letters");
    const letters = await response.json();
    if (letters.length === 0) {
      list.replaceChildren(guestEl("p", "", "No letters yet. Yours could be the first!"));
    } else {
      list.replaceChildren(...letters.map(letter => guestLetter(letter)));
    }
  } catch (error) {
    list.replaceChildren(guestEl("p", "", "The letters can't be loaded right now. Please try again later."));
  }
}

buildGuestbook();
