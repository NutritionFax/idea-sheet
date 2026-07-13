const STORAGE_KEY = "idea-sheet-v1";

const RECOVERY_IDEAS = [
  {
    id: "35ac52d1-c0f6-44e8-a91b-b57af1770e9f",
    caption: "ffwfewfew",
    link: "https://www.youtube.com/",
    priority: 1,
    risk: "low",
    createdAt: "2026-07-01T21:45:54.879Z",
    completed: true,
    completedAt: "2026-07-01T21:46:11.276Z"
  },
  {
    id: "74e0200c-49a4-4fb2-846e-c7d4d557ea60",
    caption: "ewfawefaewffwefaw",
    link: "https://fawef/",
    priority: 2,
    risk: "low",
    createdAt: "2026-07-01T21:46:00.718Z",
    completed: false,
    completedAt: null
  },
  {
    id: "b40d1bb7-40fe-486e-93a6-3c321cb91e0a",
    caption: "fffffffffff",
    link: "",
    priority: 1,
    risk: "low",
    createdAt: "2026-07-01T21:46:21.320Z",
    completed: false,
    completedAt: null
  },
  {
    id: "ad65ecfd-0557-41f9-8a8f-23bfcd94d4f2",
    caption: "Xxd",
    link: "",
    priority: 1,
    risk: "low",
    createdAt: "2026-07-01T22:08:45.055Z",
    completed: false,
    completedAt: null
  }
];

const state = {
  ideas: [],
  lastAddedId: null,
  editingId: null
};

const form = document.querySelector("#ideaForm");
const captionInput = document.querySelector("#caption");
const linkInput = document.querySelector("#link");
const addButton = document.querySelector("#addButton");
const formStatus = document.querySelector("#formStatus");
const searchInput = document.querySelector("#searchInput");
const priorityFilter = document.querySelector("#priorityFilter");
const riskFilter = document.querySelector("#riskFilter");
const statusFilter = document.querySelector("#statusFilter");
const list = document.querySelector("#ideasList");
const template = document.querySelector("#ideaTemplate");
const emptyState = document.querySelector("#emptyState");
const totalCount = document.querySelector("#totalCount");
const totalLabel = document.querySelector("#totalLabel");
const shownCount = document.querySelector("#shownCount");
const editDialog = document.querySelector("#editDialog");
const editForm = document.querySelector("#editForm");
const editCaptionInput = document.querySelector("#editCaption");
const editLinkInput = document.querySelector("#editLink");
const editStatus = document.querySelector("#editStatus");
const cancelEditButton = document.querySelector("#cancelEditButton");
const importButton = document.querySelector("#importButton");
const exportButton = document.querySelector("#exportButton");
const backupDialog = document.querySelector("#backupDialog");
const backupForm = document.querySelector("#backupForm");
const backupText = document.querySelector("#backupText");
const backupStatus = document.querySelector("#backupStatus");
const cancelBackupButton = document.querySelector("#cancelBackupButton");

const priorityNames = {
  1: "Gold",
  2: "Silver",
  3: "Bronze"
};

const riskNames = {
  low: "Low risk",
  high: "High risk"
};

function makeId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeUrl(input) {
  const trimmed = String(input || "").trim();
  if (!trimmed) return "";
  const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const parsed = new URL(withProtocol);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only http and https links are supported.");
  }
  return parsed.toString();
}

function normalizeIdea(idea) {
  const priority = Number(idea.priority);
  const risk = idea.risk === "high" ? "high" : "low";
  return {
    ...idea,
    id: idea.id || makeId(),
    caption: String(idea.caption || ""),
    link: String(idea.link || ""),
    priority: [1, 2, 3].includes(priority) ? priority : 3,
    risk,
    createdAt: idea.createdAt || new Date().toISOString(),
    completed: Boolean(idea.completed),
    completedAt: idea.completedAt || null
  };
}

function loadIdeas() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    state.ideas = Array.isArray(saved) ? saved.map(normalizeIdea) : [];
    mergeRecoveryIdeas();
    saveIdeas();
  } catch {
    state.ideas = RECOVERY_IDEAS.map(normalizeIdea);
    saveIdeas();
  }
  render();
}

function saveIdeas() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.ideas));
}

function mergeRecoveryIdeas() {
  const existingIds = new Set(state.ideas.map((idea) => idea.id));
  for (const recoveryIdea of RECOVERY_IDEAS.map(normalizeIdea)) {
    if (!existingIds.has(recoveryIdea.id)) {
      state.ideas.push(recoveryIdea);
      existingIds.add(recoveryIdea.id);
    }
  }
}

function countedIdeas() {
  return state.ideas.filter((idea) => !idea.completed);
}

function ideasByStatus() {
  const status = statusFilter.value;
  return state.ideas
    .filter((idea) => {
      if (status === "completed") return idea.completed;
      if (status === "all") return true;
      return !idea.completed;
    })
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

function filteredIdeas() {
  const query = searchInput.value.trim().toLowerCase();
  const priority = priorityFilter.value;
  const risk = riskFilter.value;

  return ideasByStatus().filter((idea) => {
    const matchesText = !query || idea.caption.toLowerCase().includes(query);
    const matchesPriority = priority === "all" || String(idea.priority) === priority;
    const matchesRisk = risk === "all" || idea.risk === risk;
    return matchesText && matchesPriority && matchesRisk;
  });
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function shortLink(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, "") + parsed.pathname.replace(/\/$/, "");
  } catch {
    return url;
  }
}

function setStatus(message, isError = false) {
  formStatus.textContent = message;
  formStatus.classList.toggle("is-error", isError);
}

function setEditStatus(message, isError = false) {
  editStatus.textContent = message;
  editStatus.classList.toggle("is-error", isError);
}

function setBackupStatus(message, isError = false) {
  backupStatus.textContent = message;
  backupStatus.classList.toggle("is-error", isError);
}

function updateStats(active, shown) {
  totalCount.textContent = active.length;
  totalLabel.textContent = active.length === 1 ? "idea" : "ideas";
  shownCount.textContent = `${shown.length} shown`;
}

function render() {
  const active = countedIdeas();
  const shown = filteredIdeas();
  updateStats(active, shown);
  list.replaceChildren();

  emptyState.hidden = shown.length !== 0;
  emptyState.textContent = state.ideas.length === 0 ? "No ideas yet." : "No matching ideas.";

  for (const idea of shown) {
    const node = template.content.firstElementChild.cloneNode(true);
    node.dataset.id = idea.id;
    node.classList.add(`priority-${idea.priority}`);
    node.classList.add(idea.risk === "high" ? "risk-high-card" : "risk-low-card");
    if (idea.completed) node.classList.add("is-completed");

    if (idea.id === state.lastAddedId) {
      node.classList.add("is-new");
      node.addEventListener("animationend", () => {
        node.classList.remove("is-new");
        if (state.lastAddedId === idea.id) state.lastAddedId = null;
      }, { once: true });
    }

    node.querySelector(".idea-caption").textContent = idea.caption;
    node.querySelector(".priority-badge").textContent = `${idea.priority} ${priorityNames[idea.priority]}`;
    node.querySelector(".risk-badge").textContent = riskNames[idea.risk] || riskNames.low;

    const link = node.querySelector(".idea-link");
    if (idea.link) {
      link.href = idea.link;
      link.textContent = shortLink(idea.link);
      link.hidden = false;
    } else {
      link.hidden = true;
    }

    const time = node.querySelector(".idea-time");
    time.dateTime = idea.createdAt;
    time.textContent = formatDate(idea.createdAt);

    node.querySelector(".edit-button").addEventListener("click", () => openEditIdea(idea.id));
    const doneButton = node.querySelector(".done-button");
    if (idea.completed) {
      doneButton.classList.add("restore-button");
      doneButton.title = "Restore idea";
      doneButton.setAttribute("aria-label", "Restore idea");
      doneButton.textContent = "Restore";
      doneButton.addEventListener("click", () => restoreIdea(idea.id));
    } else {
      doneButton.addEventListener("click", () => completeIdea(idea.id, node));
    }
    list.appendChild(node);
  }
}

function addIdea(event) {
  event.preventDefault();
  const caption = captionInput.value.trim();
  const priority = Number(new FormData(form).get("priority"));
  const risk = new FormData(form).get("risk") === "high" ? "high" : "low";

  if (!caption) {
    captionInput.focus();
    setStatus("Caption is required.", true);
    return;
  }

  let link = "";
  try {
    link = normalizeUrl(linkInput.value);
  } catch (error) {
    linkInput.focus();
    setStatus(error.message, true);
    return;
  }

  const idea = {
    id: makeId(),
    caption,
    link,
    priority,
    risk,
    createdAt: new Date().toISOString(),
    completed: false,
    completedAt: null
  };

  state.ideas.push(idea);
  state.lastAddedId = idea.id;
  saveIdeas();

  form.reset();
  document.querySelector("input[name='priority'][value='1']").checked = true;
  document.querySelector("input[name='risk'][value='low']").checked = true;
  captionInput.focus();
  addButton.classList.add("is-added");
  setStatus("Added.");
  render();

  window.setTimeout(() => addButton.classList.remove("is-added"), 700);
  window.setTimeout(() => {
    if (formStatus.textContent === "Added.") setStatus("");
  }, 1600);
}

function openEditIdea(id) {
  const idea = state.ideas.find((item) => item.id === id);
  if (!idea) return;

  state.editingId = id;
  editCaptionInput.value = idea.caption;
  editLinkInput.value = idea.link || "";
  const priorityInput = editForm.querySelector(`input[name="editPriority"][value="${idea.priority}"]`);
  const riskInput = editForm.querySelector(`input[name="editRisk"][value="${idea.risk || "low"}"]`);
  if (priorityInput) priorityInput.checked = true;
  if (riskInput) riskInput.checked = true;
  setEditStatus("");
  editDialog.showModal();
  editCaptionInput.focus();
}

function closeEditIdea() {
  state.editingId = null;
  editForm.reset();
  setEditStatus("");
  editDialog.close();
}

function saveEditedIdea(event) {
  event.preventDefault();
  const idea = state.ideas.find((item) => item.id === state.editingId);
  if (!idea) {
    closeEditIdea();
    return;
  }

  const caption = editCaptionInput.value.trim();
  const priority = Number(new FormData(editForm).get("editPriority"));
  const risk = new FormData(editForm).get("editRisk") === "high" ? "high" : "low";

  if (!caption) {
    editCaptionInput.focus();
    setEditStatus("Caption is required.", true);
    return;
  }

  let link = "";
  try {
    link = normalizeUrl(editLinkInput.value);
  } catch (error) {
    editLinkInput.focus();
    setEditStatus(error.message, true);
    return;
  }

  idea.caption = caption;
  idea.link = link;
  idea.priority = [1, 2, 3].includes(priority) ? priority : idea.priority;
  idea.risk = risk;
  idea.updatedAt = new Date().toISOString();
  saveIdeas();
  render();
  closeEditIdea();
}

function completeIdea(id, node) {
  node.classList.add("is-removing");
  const idea = state.ideas.find((item) => item.id === id);
  if (idea) {
    idea.completed = true;
    idea.completedAt = new Date().toISOString();
    saveIdeas();
  }
  window.setTimeout(render, 180);
}

function restoreIdea(id) {
  const idea = state.ideas.find((item) => item.id === id);
  if (idea) {
    idea.completed = false;
    idea.completedAt = null;
    idea.updatedAt = new Date().toISOString();
    saveIdeas();
  }
  render();
}

function openBackupDialog() {
  backupText.value = "";
  setBackupStatus("");
  backupDialog.showModal();
  backupText.focus();
}

function closeBackupDialog() {
  backupForm.reset();
  setBackupStatus("");
  backupDialog.close();
}

function importBackup(event) {
  event.preventDefault();
  let incoming;
  try {
    incoming = JSON.parse(backupText.value);
  } catch {
    setBackupStatus("Backup JSON is not valid.", true);
    return;
  }

  const importedIdeas = Array.isArray(incoming)
    ? incoming
    : Array.isArray(incoming.ideas)
      ? incoming.ideas
      : [];

  if (importedIdeas.length === 0) {
    setBackupStatus("No ideas found in that backup.", true);
    return;
  }

  const existingIds = new Set(state.ideas.map((idea) => idea.id));
  let added = 0;
  for (const idea of importedIdeas.map(normalizeIdea)) {
    if (!existingIds.has(idea.id)) {
      state.ideas.push(idea);
      existingIds.add(idea.id);
      added += 1;
    }
  }

  saveIdeas();
  render();
  setBackupStatus(`${added} idea${added === 1 ? "" : "s"} imported.`);
  window.setTimeout(closeBackupDialog, 900);
}

async function exportBackup() {
  const payload = JSON.stringify({ ideas: state.ideas }, null, 2);
  try {
    await navigator.clipboard.writeText(payload);
    setStatus("Backup copied.");
  } catch {
    backupText.value = payload;
    setBackupStatus("Copy this backup JSON.");
    backupDialog.showModal();
  }
}

form.addEventListener("submit", addIdea);
editForm.addEventListener("submit", saveEditedIdea);
cancelEditButton.addEventListener("click", closeEditIdea);
editDialog.addEventListener("click", (event) => {
  if (event.target === editDialog) closeEditIdea();
});
searchInput.addEventListener("input", render);
priorityFilter.addEventListener("change", render);
riskFilter.addEventListener("change", render);
statusFilter.addEventListener("change", render);
importButton.addEventListener("click", openBackupDialog);
exportButton.addEventListener("click", exportBackup);
backupForm.addEventListener("submit", importBackup);
cancelBackupButton.addEventListener("click", closeBackupDialog);
backupDialog.addEventListener("click", (event) => {
  if (event.target === backupDialog) closeBackupDialog();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

loadIdeas();
