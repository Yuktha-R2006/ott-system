const API = "http://localhost:3000/api";

// ─── TAB NAVIGATION ──────────────────────────────────────────
document.querySelectorAll(".nav-item").forEach((item) => {
  item.addEventListener("click", () => {
    document
      .querySelectorAll(".nav-item")
      .forEach((n) => n.classList.remove("active"));
    document
      .querySelectorAll(".tab")
      .forEach((t) => t.classList.remove("active"));
    item.classList.add("active");
    document.getElementById(item.dataset.tab).classList.add("active");

    // Load data for that tab
    const loaders = {
      dashboard: loadDashboard,
      users: loadUsers,
      plans: loadPlans,
      subscriptions: loadSubscriptions,
      content: loadContent,
      watchhistory: loadWatchHistory,
      payments: loadPayments,
    };
    loaders[item.dataset.tab]?.();
  });
});

// ─── TOGGLE FORM ─────────────────────────────────────────────
function toggleForm(id) {
  document.getElementById(id).classList.toggle("hidden");
}

// ─── TOAST ───────────────────────────────────────────────────
function showToast(msg, isError = false) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = "toast" + (isError ? " error" : "");
  setTimeout(() => (t.className = "toast hidden"), 3000);
}

// ─── DASHBOARD ───────────────────────────────────────────────
async function loadDashboard() {
  const data = await fetchAPI("/stats");
  if (!data) return;
  document.getElementById("stat-users").textContent = data.totalUsers;
  document.getElementById("stat-subs").textContent = data.activeSubscriptions;
  document.getElementById("stat-content").textContent = data.totalContent;
  document.getElementById("stat-revenue").textContent =
    "₹" + Number(data.totalRevenue).toLocaleString();
}

// ─── USERS ───────────────────────────────────────────────────
async function loadUsers() {
  const users = await fetchAPI("/users");
  if (!users) return;
  const tbody = document.querySelector("#users-table tbody");
  tbody.innerHTML = users
    .map(
      (u) => `
    <tr>
      <td>${u.user_id}</td>
      <td>${u.name}</td>
      <td>${u.email}</td>
      <td>${u.phone || "—"}</td>
      <td>${formatDate(u.join_date)}</td>
      <td><button class="btn-del" onclick="deleteUser(${u.user_id})">Delete</button></td>
    </tr>
  `,
    )
    .join("");
}

async function addUser() {
  const name = document.getElementById("u-name").value.trim();
  const email = document.getElementById("u-email").value.trim();
  const phone = document.getElementById("u-phone").value.trim();
  if (!name || !email) return showToast("Name and Email are required", true);
  const res = await postAPI("/users", { name, email, phone });
  if (res) {
    showToast("✅ User added!");
    clearInputs("u-name", "u-email", "u-phone");
    loadUsers();
  }
}

async function deleteUser(id) {
  if (!confirm("Delete this user?")) return;
  const res = await deleteAPI(`/users/${id}`);
  if (res) {
    showToast("🗑️ User deleted!");
    loadUsers();
  }
}

// ─── PLANS ───────────────────────────────────────────────────
async function loadPlans() {
  const plans = await fetchAPI("/plans");
  if (!plans) return;
  const tbody = document.querySelector("#plans-table tbody");
  tbody.innerHTML = plans
    .map(
      (p) => `
    <tr>
      <td>${p.plan_id}</td>
      <td>${p.plan_name}</td>
      <td>₹${p.price}</td>
      <td>${p.duration_days} days</td>
      <td>${p.max_screens}</td>
      <td>${p.quality}</td>
      <td><button class="btn-del" onclick="deletePlan(${p.plan_id})">Delete</button></td>
    </tr>
  `,
    )
    .join("");

  // Populate plan dropdowns
  populateSelect("s-plan", plans, "plan_id", "plan_name");
}

async function addPlan() {
  const plan_name = document.getElementById("p-name").value.trim();
  const price = document.getElementById("p-price").value;
  const duration_days = document.getElementById("p-duration").value;
  const max_screens = document.getElementById("p-screens").value;
  const quality = document.getElementById("p-quality").value;
  if (!plan_name || !price || !duration_days || !max_screens || !quality)
    return showToast("All fields are required", true);
  const res = await postAPI("/plans", {
    plan_name,
    price,
    duration_days,
    max_screens,
    quality,
  });
  if (res) {
    showToast("✅ Plan added!");
    clearInputs("p-name", "p-price", "p-duration", "p-screens");
    loadPlans();
  }
}

async function deletePlan(id) {
  if (!confirm("Delete this plan?")) return;
  const res = await deleteAPI(`/plans/${id}`);
  if (res) {
    showToast("🗑️ Plan deleted!");
    loadPlans();
  }
}

// ─── SUBSCRIPTIONS ───────────────────────────────────────────
async function loadSubscriptions() {
  const [subs, users, plans] = await Promise.all([
    fetchAPI("/subscriptions"),
    fetchAPI("/users"),
    fetchAPI("/plans"),
  ]);
  if (!subs) return;

  populateSelect("s-user", users, "user_id", "name");
  populateSelect("s-plan", plans, "plan_id", "plan_name");

  const tbody = document.querySelector("#subs-table tbody");
  tbody.innerHTML = subs
    .map(
      (s) => `
    <tr>
      <td>${s.sub_id}</td>
      <td>${s.user_name}</td>
      <td>${s.plan_name}</td>
      <td>${formatDate(s.start_date)}</td>
      <td>${formatDate(s.end_date)}</td>
      <td><span class="badge badge-${s.status.toLowerCase()}">${s.status}</span></td>
    </tr>
  `,
    )
    .join("");
}

async function addSubscription() {
  const user_id = document.getElementById("s-user").value;
  const plan_id = document.getElementById("s-plan").value;
  if (!user_id || !plan_id) return showToast("Select user and plan", true);
  const res = await postAPI("/subscriptions", { user_id, plan_id });
  if (res) {
    showToast("✅ Subscription added!");
    loadSubscriptions();
  }
}

// ─── CONTENT ─────────────────────────────────────────────────
async function loadContent() {
  const content = await fetchAPI("/content");
  if (!content) return;
  const tbody = document.querySelector("#content-table tbody");
  tbody.innerHTML = content
    .map(
      (c) => `
    <tr>
      <td>${c.content_id}</td>
      <td>${c.title}</td>
      <td>${c.type}</td>
      <td>${c.genre || "—"}</td>
      <td>${c.language || "—"}</td>
      <td>${c.release_year || "—"}</td>
      <td><button class="btn-del" onclick="deleteContent(${c.content_id})">Delete</button></td>
    </tr>
  `,
    )
    .join("");

  populateSelect("w-content", content, "content_id", "title");
}

async function addContent() {
  const title = document.getElementById("c-title").value.trim();
  const type = document.getElementById("c-type").value;
  const genre = document.getElementById("c-genre").value.trim();
  const language = document.getElementById("c-language").value.trim();
  const release_year = document.getElementById("c-year").value;
  if (!title || !type) return showToast("Title and Type are required", true);
  const res = await postAPI("/content", {
    title,
    type,
    genre,
    language,
    release_year,
  });
  if (res) {
    showToast("✅ Content added!");
    clearInputs("c-title", "c-genre", "c-language", "c-year");
    loadContent();
  }
}

async function deleteContent(id) {
  if (!confirm("Delete this content?")) return;
  const res = await deleteAPI(`/content/${id}`);
  if (res) {
    showToast("🗑️ Content deleted!");
    loadContent();
  }
}

// ─── WATCH HISTORY ───────────────────────────────────────────
async function loadWatchHistory() {
  const [history, users, content] = await Promise.all([
    fetchAPI("/watchhistory"),
    fetchAPI("/users"),
    fetchAPI("/content"),
  ]);
  if (!history) return;

  populateSelect("w-user", users, "user_id", "name");
  populateSelect("w-content", content, "content_id", "title");

  const tbody = document.querySelector("#watch-table tbody");
  tbody.innerHTML = history
    .map(
      (w) => `
    <tr>
      <td>${w.watch_id}</td>
      <td>${w.user_name}</td>
      <td>${w.title}</td>
      <td>${formatDate(w.watched_on)}</td>
      <td>${w.watch_duration} min</td>
    </tr>
  `,
    )
    .join("");
}

async function addWatchHistory() {
  const user_id = document.getElementById("w-user").value;
  const content_id = document.getElementById("w-content").value;
  const watch_duration = document.getElementById("w-duration").value;
  if (!user_id || !content_id || !watch_duration)
    return showToast("All fields required", true);
  const res = await postAPI("/watchhistory", {
    user_id,
    content_id,
    watch_duration,
  });
  if (res) {
    showToast("✅ Watch history added!");
    loadWatchHistory();
  }
}

// ─── PAYMENTS ────────────────────────────────────────────────
async function loadPayments() {
  const payments = await fetchAPI("/payments");
  if (!payments) return;
  const tbody = document.querySelector("#payments-table tbody");
  tbody.innerHTML = payments
    .map(
      (p) => `
    <tr>
      <td>${p.payment_id}</td>
      <td>${p.user_name}</td>
      <td>${p.plan_name}</td>
      <td>₹${p.amount}</td>
      <td>${formatDate(p.payment_date)}</td>
      <td>${p.payment_mode}</td>
    </tr>
  `,
    )
    .join("");
}

async function addPayment() {
  const sub_id = document.getElementById("pay-subid").value;
  const amount = document.getElementById("pay-amount").value;
  const payment_mode = document.getElementById("pay-mode").value;
  if (!sub_id || !amount || !payment_mode)
    return showToast("All fields required", true);
  const res = await postAPI("/payments", { sub_id, amount, payment_mode });
  if (res) {
    showToast("✅ Payment recorded!");
    clearInputs("pay-subid", "pay-amount");
    loadPayments();
  }
}

// ─── HELPERS ─────────────────────────────────────────────────
async function fetchAPI(endpoint) {
  try {
    const res = await fetch(API + endpoint);
    if (!res.ok) throw new Error("Server error");
    return await res.json();
  } catch (e) {
    showToast("❌ Could not connect to server", true);
    return null;
  }
}

async function postAPI(endpoint, body) {
  try {
    const res = await fetch(API + endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error("Server error");
    return await res.json();
  } catch (e) {
    showToast("❌ Failed to save. Check server.", true);
    return null;
  }
}

async function deleteAPI(endpoint) {
  try {
    const res = await fetch(API + endpoint, { method: "DELETE" });
    if (!res.ok) throw new Error("Server error");
    return await res.json();
  } catch (e) {
    showToast("❌ Delete failed.", true);
    return null;
  }
}

function populateSelect(selectId, items, valueKey, labelKey) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const current = sel.value;
  sel.innerHTML =
    `<option value="">Select ${labelKey}</option>` +
    items
      .map((i) => `<option value="${i[valueKey]}">${i[labelKey]}</option>`)
      .join("");
  sel.value = current;
}

function clearInputs(...ids) {
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ─── INIT ────────────────────────────────────────────────────
loadDashboard();
