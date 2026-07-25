const CONFIG = window.KA_FC_CONFIG || {};
const isConfigured =
  CONFIG.SUPABASE_URL &&
  CONFIG.SUPABASE_PUBLISHABLE_KEY &&
  !CONFIG.SUPABASE_URL.includes("PASTE_") &&
  !CONFIG.SUPABASE_PUBLISHABLE_KEY.includes("PASTE_");

const db = isConfigured
  ? window.supabase.createClient(
      CONFIG.SUPABASE_URL,
      CONFIG.SUPABASE_PUBLISHABLE_KEY
    )
  : null;

// These are login aliases only. Passwords are stored securely by Supabase Auth.
const ADMIN_EMAILS = {
  "Kaan": "kaan@kafc.admin",
  "tyrique": "tyrique@kafc.admin",
  "DXRKN!GHT": "dxrknight@kafc.admin"
};

let currentAdminName = null;

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showConfigError() {
  const message =
    "Supabase is not connected yet. Add your Project URL and publishable key to config.js.";
  ["tryout-list", "team-list"].forEach(id => {
    const element = document.getElementById(id);
    if (element) element.innerHTML = `<div class="empty-state">${message}</div>`;
  });
}

async function switchPage(pageId) {
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
  document.getElementById(pageId).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });

  if (pageId === "tryouts") await renderTryouts();
  if (pageId === "team") await renderTeam();

  if (pageId === "admin-dashboard") {
    const session = await getSession();
    if (!session) {
      await switchPage("admin-login");
      return;
    }
    await renderAdmin();
  }
}

async function getSession() {
  if (!db) return null;
  const { data } = await db.auth.getSession();
  return data.session;
}

function formatDate(dateString) {
  if (!dateString) return "Date to be announced";
  return new Date(`${dateString}T12:00:00`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function formatTime(timeString) {
  if (!timeString) return "Time to be announced";
  const [hours, minutes] = timeString.slice(0, 5).split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes));
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

async function renderTryouts() {
  const list = document.getElementById("tryout-list");
  if (!db) {
    showConfigError();
    return;
  }

  list.innerHTML = `<div class="empty-state">Loading tryouts…</div>`;
  const { data, error } = await db
    .from("tryouts")
    .select("*")
    .order("tryout_date", { ascending: true })
    .order("tryout_time", { ascending: true });

  if (error) {
    list.innerHTML = `<div class="empty-state">Could not load tryouts: ${escapeHtml(error.message)}</div>`;
    return;
  }

  if (!data.length) {
    list.innerHTML = `<div class="empty-state">No tryouts have been posted yet.</div>`;
    return;
  }

  list.innerHTML = data.map(item => `
    <article class="tryout-card">
      <span class="tryout-date">${escapeHtml(formatDate(item.tryout_date))}</span>
      <h3>${escapeHtml(item.title)}</h3>
      <p class="tryout-time">${escapeHtml(formatTime(item.tryout_time))}</p>
      ${item.notes ? `<p class="tryout-note">${escapeHtml(item.notes)}</p>` : ""}
    </article>
  `).join("");
}

async function renderTeam() {
  const list = document.getElementById("team-list");
  if (!db) {
    showConfigError();
    return;
  }

  list.innerHTML = `<div class="empty-state">Loading team…</div>`;
  const { data, error } = await db
    .from("team_members")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    list.innerHTML = `<div class="empty-state">Could not load the team: ${escapeHtml(error.message)}</div>`;
    return;
  }

  if (!data.length) {
    list.innerHTML = `<div class="empty-state">Team members will appear here.</div>`;
    return;
  }

  list.innerHTML = data.map(member => `
    <article class="team-card">
      ${member.photo_url
        ? `<img class="team-photo" src="${escapeHtml(member.photo_url)}" alt="${escapeHtml(member.name)}">`
        : `<div class="team-photo-placeholder">${escapeHtml(member.name.charAt(0).toUpperCase())}</div>`}
      <div class="team-info">
        <h3>${escapeHtml(member.name)}</h3>
        <p>${escapeHtml(member.role)}</p>
      </div>
    </article>
  `).join("");
}

async function renderAdmin() {
  document.getElementById("welcome-admin").textContent =
    `Welcome, ${currentAdminName || "Owner"}`;
  await Promise.all([
    renderAdminTryouts(),
    renderApplications(),
    renderAdminTeam()
  ]);
}

async function renderAdminTryouts() {
  const list = document.getElementById("admin-tryout-list");
  const { data, error } = await db
    .from("tryouts")
    .select("*")
    .order("tryout_date", { ascending: true });

  if (error) {
    list.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
    return;
  }

  if (!data.length) {
    list.innerHTML = `<div class="empty-state">No tryout times added.</div>`;
    return;
  }

  list.innerHTML = data.map(item => `
    <article class="tryout-card">
      <span class="tryout-date">${escapeHtml(formatDate(item.tryout_date))}</span>
      <h3>${escapeHtml(item.title)}</h3>
      <p class="tryout-time">${escapeHtml(formatTime(item.tryout_time))}</p>
      ${item.notes ? `<p class="tryout-note">${escapeHtml(item.notes)}</p>` : ""}
      <div class="card-actions">
        <button class="danger-button" onclick="deleteTryout('${item.id}')">Delete</button>
      </div>
    </article>
  `).join("");
}

async function renderApplications() {
  const list = document.getElementById("application-list");
  const { data, error } = await db
    .from("applications")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
    return;
  }

  if (!data.length) {
    list.innerHTML = `<div class="empty-state">No applications have been sent yet.</div>`;
    return;
  }

  list.innerHTML = data.map(app => `
    <article class="application-card">
      <h3>${escapeHtml(app.discord)}</h3>
      <div class="application-meta">
        <span><strong>Social:</strong> ${escapeHtml(app.social || "Not provided")}</span>
        <span><strong>Rating:</strong> ${escapeHtml(app.rating)}/100</span>
        <span><strong>Submitted:</strong> ${escapeHtml(new Date(app.created_at).toLocaleString("en-GB"))}</span>
      </div>
      <span class="application-status">${escapeHtml(app.status)}</span>
      <div class="card-actions">
        <button class="success-button" onclick="updateApplicationStatus('${app.id}', 'Accepted')">Accept</button>
        <button class="secondary-button" onclick="updateApplicationStatus('${app.id}', 'Rejected')">Reject</button>
        <button class="danger-button" onclick="deleteApplication('${app.id}')">Delete</button>
      </div>
    </article>
  `).join("");
}

async function renderAdminTeam() {
  const list = document.getElementById("admin-team-list");
  const { data, error } = await db
    .from("team_members")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    list.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
    return;
  }

  if (!data.length) {
    list.innerHTML = `<div class="empty-state">No team members added.</div>`;
    return;
  }

  list.innerHTML = data.map(member => `
    <article class="member-admin-card">
      <h3>${escapeHtml(member.name)}</h3>
      <p>${escapeHtml(member.role)}</p>
      <div class="card-actions">
        <button class="danger-button" onclick="deleteMember('${member.id}')">Delete</button>
      </div>
    </article>
  `).join("");
}

window.deleteTryout = async function(id) {
  if (!confirm("Delete this tryout?")) return;
  const { error } = await db.from("tryouts").delete().eq("id", id);
  if (error) return alert(error.message);
  await Promise.all([renderAdminTryouts(), renderTryouts()]);
};

window.updateApplicationStatus = async function(id, status) {
  const { error } = await db
    .from("applications")
    .update({ status })
    .eq("id", id);
  if (error) return alert(error.message);
  await renderApplications();
};

window.deleteApplication = async function(id) {
  if (!confirm("Delete this application?")) return;
  const { error } = await db.from("applications").delete().eq("id", id);
  if (error) return alert(error.message);
  await renderApplications();
};

window.deleteMember = async function(id) {
  if (!confirm("Delete this team member?")) return;
  const { error } = await db.from("team_members").delete().eq("id", id);
  if (error) return alert(error.message);
  await Promise.all([renderAdminTeam(), renderTeam()]);
};

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => switchPage(button.dataset.page));
});

document.getElementById("admin-corner-button").addEventListener("click", async () => {
  const session = await getSession();
  await switchPage(session ? "admin-dashboard" : "admin-login");
});

document.getElementById("application-form").addEventListener("submit", async event => {
  event.preventDefault();
  const message = document.getElementById("application-message");

  if (!db) {
    message.textContent = "Supabase has not been connected yet.";
    message.className = "form-message error";
    return;
  }

  const discord = document.getElementById("discord").value.trim();
  const social = document.getElementById("social").value.trim();
  const rating = Number(document.getElementById("rating").value);

  message.textContent = "Sending…";
  message.className = "form-message";

  const { error } = await db.from("applications").insert({
    discord,
    social: social || null,
    rating
  });

  if (error) {
    message.textContent = `Could not send: ${error.message}`;
    message.className = "form-message error";
    return;
  }

  event.target.reset();
  message.textContent = "Your application has been sent to the KA FC owners.";
  message.className = "form-message success";
});

document.getElementById("login-form").addEventListener("submit", async event => {
  event.preventDefault();
  const username = document.getElementById("admin-username").value.trim();
  const password = document.getElementById("admin-password").value;
  const message = document.getElementById("login-message");

  if (!db) {
    message.textContent = "Supabase has not been connected yet.";
    message.className = "form-message error";
    return;
  }

  const email = ADMIN_EMAILS[username];
  if (!email) {
    message.textContent = "Incorrect username or password.";
    message.className = "form-message error";
    return;
  }

  message.textContent = "Signing in…";
  message.className = "form-message";

  const { error } = await db.auth.signInWithPassword({ email, password });

  if (error) {
    message.textContent = "Incorrect username or password.";
    message.className = "form-message error";
    return;
  }

  currentAdminName = username;
  event.target.reset();
  message.textContent = "";
  await switchPage("admin-dashboard");
});

document.getElementById("logout-button").addEventListener("click", async () => {
  await db.auth.signOut();
  currentAdminName = null;
  await switchPage("home");
});

document.getElementById("tryout-form").addEventListener("submit", async event => {
  event.preventDefault();

  const { error } = await db.from("tryouts").insert({
    title: document.getElementById("tryout-title").value.trim(),
    tryout_date: document.getElementById("tryout-date").value,
    tryout_time: document.getElementById("tryout-time").value,
    notes: document.getElementById("tryout-notes").value.trim() || null
  });

  if (error) return alert(error.message);

  event.target.reset();
  await Promise.all([renderAdminTryouts(), renderTryouts()]);
});

document.getElementById("team-form").addEventListener("submit", async event => {
  event.preventDefault();

  const name = document.getElementById("member-name").value.trim();
  const role = document.getElementById("member-role").value.trim();
  const photoInput = document.getElementById("member-photo");
  const file = photoInput.files[0];
  let photoUrl = null;
  let photoPath = null;

  if (file) {
    if (file.size > 5 * 1024 * 1024) {
      alert("Please use a photo smaller than 5 MB.");
      return;
    }

    const extension = file.name.split(".").pop().toLowerCase();
    photoPath = `${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await db.storage
      .from("team-photos")
      .upload(photoPath, file, {
        cacheControl: "3600",
        upsert: false
      });

    if (uploadError) {
      alert(`Photo upload failed: ${uploadError.message}`);
      return;
    }

    const { data: publicData } = db.storage
      .from("team-photos")
      .getPublicUrl(photoPath);

    photoUrl = publicData.publicUrl;
  }

  const { error } = await db.from("team_members").insert({
    name,
    role,
    photo_url: photoUrl,
    photo_path: photoPath
  });

  if (error) {
    if (photoPath) {
      await db.storage.from("team-photos").remove([photoPath]);
    }
    alert(error.message);
    return;
  }

  event.target.reset();
  await Promise.all([renderAdminTeam(), renderTeam()]);
});

document.querySelectorAll(".admin-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach(item => item.classList.remove("active"));
    document.querySelectorAll(".admin-panel").forEach(panel => panel.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.adminPanel).classList.add("active");
  });
});

document.getElementById("year").textContent = new Date().getFullYear();

(async function initialise() {
  if (!db) {
    showConfigError();
    return;
  }

  const session = await getSession();
  if (session) {
    const email = session.user.email;
    currentAdminName =
      Object.keys(ADMIN_EMAILS).find(name => ADMIN_EMAILS[name] === email) || "Owner";
  }

  await Promise.all([renderTryouts(), renderTeam()]);
})();
