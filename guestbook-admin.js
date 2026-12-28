// THE GUESTBOOK DESK (guestbook-admin.html): log in, then approve, answer and delete letters.
// The account lives in Supabase (Authentication > Users). The password is never stored here: after the login,
// only a temporary pass is kept, and it is gone when the tab is closed or after "Log out".
// Uses GUESTBOOK, GUESTBOOK_TABLE, guestEl and guestLetter from section 13 of script.js.
let deskPass = null;
try { deskPass = JSON.parse(sessionStorage.getItem("guestbook-desk")); } catch (error) { /* not logged in */ }

function saveDeskPass(pass) {
  deskPass = pass;
  try {
    if (pass) sessionStorage.setItem("guestbook-desk", JSON.stringify(pass));
    else sessionStorage.removeItem("guestbook-desk");
  } catch (error) { /* the login then lasts until the page is reloaded */ }
}

// Gets a pass: grant is "password" for a login, or "refresh_token" to renew an old pass
async function getDeskPass(grant, details) {
  const response = await fetch(`${GUESTBOOK.site}/auth/v1/token?grant_type=${grant}`, {
    method: "POST",
    headers: { apikey: GUESTBOOK.key, "Content-Type": "application/json" },
    body: JSON.stringify(details),
  });
  if (!response.ok) throw new Error(response.status === 400 ? "wrong login" : "no connection");
  const data = await response.json();
  saveDeskPass({ access: data.access_token, refresh: data.refresh_token });
}

// One request to the guestbook as the owner. An expired pass is renewed once.
async function deskRequest(query, options = {}, retry = true) {
  const response = await fetch(GUESTBOOK_TABLE + query, {
    ...options,
    headers: { apikey: GUESTBOOK.key, Authorization: "Bearer " + deskPass.access,
      "Content-Type": "application/json", Prefer: "return=representation" },
  });
  if (response.status === 401 && retry) {
    try { await getDeskPass("refresh_token", { refresh_token: deskPass.refresh }); }
    catch (error) { throw new Error("login expired"); }
    return deskRequest(query, options, false);
  }
  if (!response.ok) throw new Error("request failed");
  return response.json();
}

const DESK_COLUMNS = "id,created_at,name,website,favourite_book,favourite_animal,message,approved,reply";

function buildGuestbookAdmin() {
  const login = document.getElementById("desk-login");
  if (!login) return;
  const logout = document.getElementById("desk-logout");
  const status = document.getElementById("desk-status");
  const box = document.getElementById("desk-box");
  const list = document.getElementById("desk-letters");

  function showLogin(message) {
    login.hidden = false;
    logout.hidden = true;
    box.hidden = true;
    status.textContent = message;
  }

  function showProblem(error) {
    if (error.message === "login expired") {
      saveDeskPass(null);
      showLogin("Your login has run out. Please log in again.");
    } else {
      status.textContent = "That didn't work. Check your internet and try again.";
    }
  }

  // Saves a change to one letter. Zero changed rows means this account is not allowed to do it.
  async function change(letter, options) {
    const rows = await deskRequest(`?id=eq.${letter.id}&select=${DESK_COLUMNS}`, options);
    if (rows.length !== 1) throw new Error("nothing changed");
    return rows[0];
  }

  // One letter with its answer box and buttons
  function deskCard(letter) {
    const card = guestLetter(letter, false);
    if (!letter.approved) card.prepend(guestEl("p", "guest-waiting", "Waiting for your OK"));

    const answer = guestEl("textarea", "guest-answer");
    answer.maxLength = 1000;
    answer.placeholder = "Your answer";
    answer.setAttribute("aria-label", "Your answer to " + letter.name);
    answer.value = letter.reply || "";

    const approve = guestEl("button", "guest-button", letter.approved ? "Hide" : "Approve");
    const save = guestEl("button", "guest-button", "Save answer");
    const remove = guestEl("button", "guest-button", "Delete");
    const actions = guestEl("div", "guest-actions");
    actions.append(approve, save, remove);
    card.append(answer, actions);

    const run = async (work, done) => {
      [approve, save, remove].forEach(button => { button.disabled = true; });
      status.textContent = "Saving...";
      try {
        await work();
        status.textContent = done;
      } catch (error) {
        [approve, save, remove].forEach(button => { button.disabled = false; });
        showProblem(error);
      }
    };

    approve.addEventListener("click", () => run(async () => {
      const draft = answer.value;                      // an answer that is not saved yet stays in the box
      const fresh = deskCard(await change(letter, { method: "PATCH", body: JSON.stringify({ approved: !letter.approved }) }));
      fresh.querySelector("textarea").value = draft;
      card.replaceWith(fresh);
    }, letter.approved ? "The letter is hidden again." : "Approved. Everyone can see the letter now."));

    save.addEventListener("click", () => {
      const reply = answer.value.trim() || null;       // an empty box removes the answer
      run(async () => {
        const body = JSON.stringify({ reply, replied_at: reply ? new Date().toISOString() : null });
        card.replaceWith(deskCard(await change(letter, { method: "PATCH", body })));
      }, reply ? (letter.approved ? "Answer saved." : "Answer saved. It shows once you approve the letter.") : "Answer removed.");
    });

    remove.addEventListener("click", () => {
      if (!confirm(`Delete the letter from "${letter.name}" for good?`)) return;
      run(async () => {
        await change(letter, { method: "DELETE" });
        card.remove();
        if (!list.children.length) list.append(guestEl("p", "", "No letters yet."));
      }, "Deleted.");
    });
    return card;
  }

  async function showLetters() {
    status.textContent = "Loading...";
    try {
      const letters = await deskRequest(`?select=${DESK_COLUMNS}&order=approved.asc,created_at.desc&limit=500`);
      list.replaceChildren(...(letters.length ? letters.map(deskCard) : [guestEl("p", "", "No letters yet.")]));
      const waiting = letters.filter(letter => !letter.approved).length;
      status.textContent = waiting ? `${waiting} waiting for your OK.` : "Nothing is waiting.";
      login.hidden = true;
      logout.hidden = false;
      box.hidden = false;
    } catch (error) {
      showProblem(error);
    }
  }

  login.addEventListener("submit", async event => {
    event.preventDefault();
    status.textContent = "Logging in...";
    try {
      await getDeskPass("password", { email: login.elements.email.value.trim(), password: login.elements.password.value });
    } catch (error) {
      status.textContent = error.message === "wrong login" ? "Wrong email or password." : "Couldn't log in right now. Try again later.";
      return;
    }
    login.reset();
    showLetters();
  });

  logout.addEventListener("click", () => {
    saveDeskPass(null);
    list.replaceChildren();
    showLogin("Logged out.");
  });

  if (deskPass) showLetters();
}

buildGuestbookAdmin();
