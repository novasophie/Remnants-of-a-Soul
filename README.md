# Remnants of a Soul

My personal retro website: books, 3D prints, a diary, my poetry and a guestbook, in a pixel-style window.
It is built with plain HTML, CSS and JavaScript, with no frameworks and no build step.

**Live site:** https://novasophie.github.io/Remnants-of-a-Soul/

## Contents

1. [What is on the site](#what-is-on-the-site)
2. [How to add new things](#how-to-add-new-things)
3. [Previewing and publishing](#previewing-and-publishing)
4. [The printer camera](#the-printer-camera)
5. [The guestbook](#the-guestbook)
6. [What still needs refining](#what-still-needs-refining)
7. [Files and folders](#files-and-folders)
8. [Version history](#version-history)

## What is on the site

| Page | File | What it does |
| --- | --- | --- |
| Front page | `index.html` | Opened by the cat in the sidebar. Still empty. |
| Home | `home.html` | Welcome text, favourite book, newest finished print, today's diary entries |
| About | `about.html` | Info list and "More about me" |
| Library | `library.html` | A bookshelf. Click a book and it opens in the centre with my notes. |
| My 3d prints | `prints.html` | A swipeable gallery of finished prints, and the newest printer camera picture with a countdown and an archive |
| Diary | `diary.html` | All entries, newest first, with a date picker and a search |
| Poems | `poems.html` | "Fractions of a Soul": a book on its own page with real page turns. Click a page or use the arrow keys. |
| Guestbook | `guestbook.html` | A form for visitors, and the approved letters with my answers |

Every page except Poems shares the same window: page links on the left, and the "Link me!" button, contact links
and copyright line on the right. Both sidebars are built by `script.js`, so they only need changing in one place.
Clicking a page link swaps only the middle part, so the window does not flash.

## How to add new things

The diary, finished prints and poems are lists in `.json` files. The same rules apply to all of them:

- Copy a whole block, from `{` to `}`, and change the values.
- Put a comma after every block except the last one.
- Put no comma after the last value inside a block.
- Write `\n` for a new line, `\n\n` for an empty line, and `\"` for a quotation mark inside the text.
- JSON files cannot hold comments.

If a whole list suddenly stops loading, the cause is almost always a missing or extra comma.

### A diary entry

Open `diary/entries.json` and add a block. The order does not matter, because the page sorts by date and time.

```json
{
  "date": "2026-12-28",
  "time": "20:02",
  "title": "The heading",
  "text": "First paragraph.\n\nSecond paragraph.",
  "images": ["assets/diary/cat.jpg"]
}
```

`time` and `images` are optional. Pictures go in `assets/diary/`. Entries with today's date also show on the home page.

### A finished print

1. Put the photo in `assets/done/`. The gallery crops photos to 4:3.
2. Open `assets/done/index.json` and add a block at the **top** of the list:

```json
{
  "file": "my-print.jpg",
  "title": "First line under the photo",
  "text": "Second line",
  "date": "2026-12-28"
}
```

`text` and `date` are optional. The first block is the one shown under "Recent Prints" on the home page.

### A poem

Open `poems/fragments.json` and add a block. The book sorts poems from oldest to newest, and splits long ones over
several pages by itself.

```json
{
  "title": "The title",
  "date": "2026-12-28",
  "mood": ["melancholy", "hopeful"],
  "tropes": ["bittersweet"],
  "tags": [],
  "finished": true,
  "text": "First line\nSecond line\n\nA new verse",
  "note": "An optional note after the poem"
}
```

- For a lost piece, use `"tags": ["lost pieces in the abyss"]` and `"finished": false`.
- For a new mood or trope, also add it to `POEM_MOODS` or `POEM_TROPES` in `script.js`, so it shows on the tag page.
- The poems are a copy of my Notion database. A new poem in Notion does not appear here by itself.

### A book

Open `library.js` and add a line to the `books` list at the top. Put the cover photo in `assets/`.

```js
{ title: "The title", cover: "assets/my-cover.jpg", notes: "My thoughts about it." },
```

- With `cover: null`, the title is shown on a coloured cover instead.
- The favourite book on the home page is chosen with `data-books="0"` in `home.html`. Counting starts at 0,
  so `0` is the first book in the list.

### A contact link

Add a line to the `icons` list at the top of `script.js`, and put its small picture in `assets/`.

### An answer in the guestbook

Open `guestbook-admin.html` on the live site (it is not linked anywhere) and log in. There, letters can be approved,
hidden, answered and deleted. New letters stay invisible to everyone else until they are approved.

### A whole new page

1. Copy `about.html`, rename it, and change the `<title>` and everything inside `<main class="content">`.
2. Add it to the `pages` list at the top of `script.js`. The sidebar link then appears on every page.

## Previewing and publishing

**Preview:** open the site with Live Server in VS Code. Double-clicking an HTML file is not enough, because the browser
then blocks the `.json` lists.

**After changing `style.css`, `script.js` or `library.js`:** raise its number in every HTML file, for example from
`style.css?v=40` to `style.css?v=41`. Otherwise visitors may keep seeing the old version. Changes to the `.json` lists
do not need this.

**Publish:** commit and push to `main`. GitHub Pages then updates the live site, usually within a few minutes.

```
git add .
git commit -m "0.0.XXv What changed"
git push
```

If the push is rejected, run `git pull --rebase` and push again.

## The printer camera

`capture-print.ps1` takes a picture from my Bambu Lab X2D every hour. A Windows scheduled task called
"X2D print camera" runs it. Each run:

1. takes one picture, with up to three tries,
2. moves the previous picture into `assets/prints/archive/`,
3. updates `assets/prints/index.json` (the list) and `next.json` (the countdown),
4. commits only `assets/prints` as "printer photo" and pushes it.

It needs the laptop awake, the printer on, and both on the home network. The commands to run it by hand and to check or
recreate the task are at the top of the script. If a picture is missing, look at `print-camera-log.txt` first.

**Never publish these files.** They hold the printer's access code or details, and `.gitignore` keeps them off GitHub:
`print-camera-config.txt`, `print-camera-log.txt`, `ffmpeg-error.txt`.

## The guestbook

Letters are stored in the table `guestbook` of the Supabase project "remnants-of-a-soul". The rules live in the database:
visitors can only add letters and read approved ones, and only my own account can approve, answer and delete.

- The login is under Authentication > Users in Supabase. A forgotten password is changed there too.
- The key in `script.js` is a publishable key and may be public. Never put a `secret` or `service_role` key in this folder.
- If 30 new letters are waiting within one hour, new ones are refused for a while. This stops spam floods.
- Supabase pauses free projects after about a week without use. If the letters stop loading, press "Restore" in the
  Supabase dashboard.

## What still needs refining

### To write

- [ ] Front page: it is still empty.
- [ ] About: "More about me" has only its first line.
- [ ] Library: the notes of all three books are placeholders.
- [ ] Diary: replace or remove the example entry "The first entry".
- [ ] Poems: add the picture for the first page, where the placeholder is.

### To check

- [ ] Swiping through the finished prints on a real phone, once there are two or more.
- [ ] The poem book on a phone: its pages have a fixed size.
- [ ] The next hourly photo: it is the first run that archives the previous picture by itself.

### Ideas and tidying

- [ ] Update the poems from Notion automatically instead of by hand.
- [ ] Limit the archive: at one picture an hour, the list and the repository keep growing.
- [ ] Remove leftover code: the poem book's unused back/next buttons and page counter, and the `.poem-nav` styles.
- [ ] Remove unused pictures from `assets/`: `blackstitches.gif`, `cryingkittywithheadphones.jpg`, `jumpingcat.gif`,
      `pong.gif`, `static.gif`.
- [ ] Add a favicon, the small icon in the browser tab.

## Files and folders

```
index.html, home.html, ...   the pages
style.css                    all styles
script.js                    sidebars, page switching, prints, diary, poem book, guestbook
guestbook-admin.html, .js    the hidden page for approving and answering letters
library.js                   the books list, the shelves and the opening animation
capture-print.ps1            the hourly printer camera script
diary/entries.json           diary entries
poems/fragments.json         poems
assets/                      pictures and GIFs
assets/diary/                diary pictures
assets/done/                 finished prints: photos and index.json
assets/prints/               newest printer picture, index.json, next.json
assets/prints/archive/       older printer pictures
archive/                     old project pages, no longer linked
```

## Version history

| Version | Date | What changed |
| --- | --- | --- |
| 0.0.01v | 2026-12-26 | The basics |
| 0.0.02v | 2026-12-27 | Framed window, pixel-strip border, sidebars, dot background |
| 0.0.03v | 2026-12-27 | Home page blocks, project pages, sidebar updates |
| 0.0.04v | 2026-12-27 | Library, print gallery, assets folder |
| 0.0.05v | 2026-12-27 | Print countdown, chess pattern on the print page |
| 0.0.06v | 2026-12-27 | Fix: books missing on the first page load |
| 0.0.07v | 2026-12-27 | Fix: shelves not loading on the first visit |
| 0.0.08v | 2026-12-27 | White Nights cover fix, print of the week |
| 0.0.09v | 2026-12-27 | Placeholders replaced, real address in the "Link me!" button |
| 0.0.10v | 2026-12-27 | Poem book with page turns, opening animation and paper notes; diary and home updates |
| 0.0.11v | 2026-12-27 | Printer photo retries |
| 0.0.12v | 2026-12-28 | Finished prints gallery, printer picture archive, newest print on the home page, this README; fix: books missing when coming from the front page |
| 0.0.13v | 2026-12-28 | About page info list updated |
| 0.0.14v | 2026-12-28 | Guestbook with answers and a hidden page to manage it |

---

© Nova | All rights reserved
