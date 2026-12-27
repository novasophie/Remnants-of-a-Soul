// 1. YOUR BOOKS: add one entry per book, in the order they should appear on the shelf.
//    title:  shown on the cover when there is no photo
//    cover:  the cover photo file, e.g. "assets/cover-dune.jpg" (null for now, so the title shows instead)
//    notes:  your thoughts, shown on the back of the book when it is clicked
const books = [
  { title: "Placeholder title 1", cover: null, notes: "Placeholder notes for book 1." },
  { title: "Placeholder title 2", cover: null, notes: "Placeholder notes for book 2." },
  { title: "Placeholder title 3", cover: null, notes: "Placeholder notes for book 3." },
  { title: "Placeholder title 4", cover: null, notes: "Placeholder notes for book 4." },
  { title: "Placeholder title 5", cover: null, notes: "Placeholder notes for book 5." },
  { title: "Placeholder title 6", cover: null, notes: "Placeholder notes for book 6." },
  { title: "Placeholder title 7", cover: null, notes: "Placeholder notes for book 7." },
  { title: "Placeholder title 8", cover: null, notes: "Placeholder notes for book 8." },
];

// 2. The colours of the covers that have no photo. They repeat in this order.
const coverColours = [
  { background: "#AFD0BF", text: "#033860" },   // light mint
  { background: "#087CA7", text: "#AFD0BF" },   // blue
  { background: "#857885", text: "#033860" },   // mauve
  { background: "#033860", text: "#AFD0BF" },   // dark navy
  { background: "#7c8781", text: "#033860" },   // grey-green
];

// 3. Build the shelves. Every element with id="shelf" gets its books: the library page shows all of them,
//    and the home page's miniature shelf lists only the books in its data-books attribute.
//    This runs again whenever a page is swapped in (see showPage in script.js).
function buildShelves() {
  const shelf = document.getElementById("shelf");
  if (!shelf) return;

  const booksPerRow = 5;
  const shown = shelf.dataset.books
    ? shelf.dataset.books.split(",").map(Number)
    : books.map((_, i) => i);
  let html = "";

  for (let start = 0; start < shown.length; start += booksPerRow) {
    const rowIndexes = shown.slice(start, start + booksPerRow);

    html += `<div class="shelf-row">` + rowIndexes.map((bookIndex) => {
      const book = books[bookIndex];
      const colour = coverColours[bookIndex % coverColours.length];

      // The front shows the photo, or the title on a coloured cover if there is no photo yet
      const front = book.cover
        ? `<img src="${book.cover}" alt="${book.title}">`
        : `<span>${book.title}</span>`;

      return `
        <div class="book" data-index="${bookIndex}" tabindex="0" role="button">
          <div class="book-inner">
            <div class="book-front" style="background:${colour.background}; color:${colour.text}">${front}</div>
            <div class="book-back">${book.notes}</div>
          </div>
        </div>`;
    }).join("") + `</div><div class="plank"></div>`;
  }

  shelf.innerHTML = html;
}

// 4. Opening and closing a book
//    Opening: the book grows from its place on the shelf into the centre, and the cover turns
//    over to the left, so the notes end up on the right.
//    Closing: the reverse. The cover folds back to the right while the book shrinks onto its shelf place.
//    The movement uses the Web Animations API (element.animate), so it does not depend on CSS transition timing.
const overlay = document.getElementById("overlay");
const spread = document.getElementById("spread");
const leaf = document.getElementById("leaf");
const coverFront = document.getElementById("cover-front");
const coverBack = document.getElementById("cover-back");
const notesPage = document.getElementById("notes-page");
const ANIMATION_MS = 800;

let source = null;          // the shelf book the open book came from
let closing = false;
let closeTimer = null;

// Stops any animation still running on the open book
function stopAnimations() {
  spread.getAnimations().forEach(animation => animation.cancel());
  leaf.getAnimations().forEach(animation => animation.cancel());
}

// Where the open book must sit (moved and scaled) so its cover covers the shelf book
function shelfPose(from) {
  const full = spread.getBoundingClientRect();     // the open book, with no transform
  const shelf = from.getBoundingClientRect();      // the shelf book's position and size on the page
  const width = full.width;
  const scale = shelf.width / (width / 2);         // the cover is half of the open book
  const centreX = full.left + width / 2;
  const centreY = full.top + full.height / 2;
  const targetX = shelf.left + shelf.width / 2;
  const targetY = shelf.top + shelf.height / 2;
  // The book scales around its centre, so the cover (its right half) is moved by a quarter of its width
  return {
    x: targetX - centreX - (width / 4) * scale,
    y: targetY - centreY,
    scale
  };
}

function poseTransform(pose) {
  return `translate(${pose.x}px, ${pose.y}px) scale(${pose.scale})`;
}

function openBook(index, from) {
  const book = books[index];
  const colour = coverColours[index % coverColours.length];
  const cover = book.cover ? `<img src="${book.cover}" alt="${book.title}">` : `<span>${book.title}</span>`;

  // Fill the cover (front and back) and the notes
  coverFront.innerHTML = cover;
  coverBack.innerHTML = cover;
  coverFront.style.background = coverBack.style.background = colour.background;
  coverFront.style.color = coverBack.style.color = colour.text;
  notesPage.textContent = book.notes;

  // Cancel a close that is still running
  clearTimeout(closeTimer);
  stopAnimations();
  closing = false;
  overlay.classList.remove("fading");
  source = from;

  // Show the overlay first, so the book has a size to measure
  overlay.hidden = false;
  const pose = shelfPose(from);

  // Grow from the shelf place into the centre, while the cover turns over to the left
  spread.animate(
    [{ transform: poseTransform(pose) }, { transform: "none" }],
    { duration: ANIMATION_MS, easing: "ease" }
  );
  leaf.animate(
    [{ transform: "rotateY(180deg)" }, { transform: "rotateY(0deg)" }],
    { duration: ANIMATION_MS, easing: "ease" }
  );
}

function closeBook() {
  if (overlay.hidden || closing) return;
  closing = true;

  // The cover folds back to the right while the book shrinks onto its shelf place
  const pose = source ? shelfPose(source) : null;
  const options = { duration: ANIMATION_MS, easing: "ease", fill: "forwards" };
  if (pose) {
    spread.animate([{ transform: "none" }, { transform: poseTransform(pose) }], options);
  }
  leaf.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }], options);

  // The grey background fades out after the book has gone
  overlay.classList.add("fading");

  closeTimer = setTimeout(() => {
    overlay.hidden = true;
    overlay.classList.remove("fading");
    stopAnimations();
    closing = false;
  }, ANIMATION_MS);
}

// 5. Clicks and keys: handled by the whole page, so books work on every page, even after a page swap
document.addEventListener("click", event => {
  const book = event.target.closest(".book");
  if (book) openBook(Number(book.dataset.index), book);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !overlay.hidden) {
    closeBook();
    return;
  }
  const book = event.target.closest ? event.target.closest(".book") : null;
  if (book && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();      // stops the page from scrolling when space is pressed
    openBook(Number(book.dataset.index), book);
  }
});

document.getElementById("close").addEventListener("click", closeBook);

overlay.addEventListener("click", event => {
  if (event.target === overlay) closeBook();   // a click on the grey background, not on the book
});

// Build the shelves on the page that has loaded
buildShelves();


// Build the shelves again once the whole page (styles and images) has loaded.
// On a first visit the shelves were measured before the styles were ready, so the books came out too small.
window.addEventListener("load", () => buildShelves());
