const STORAGE_KEY = "idea-sheet-v1";

const state = {
  ideas: [],
  lastAddedId: null
};

const form = document.querySelector("#ideaForm");
const captionInput = document.querySelector("#caption");
const linkInput = document.querySelector("#link");
const addButton = document.querySelector("#addButton");
const formStatus = document.querySelector("#formStatus");
const searchInput = document.querySelector("#searchInput");
const priorityFilter = document.querySelector("#priorityFilter");
const list = document.querySelector("#ideasList");
const template = document.querySelector("#ideaTemplate");
const emptyState = document.querySelector("#emptyState");
const totalCount = document.querySelector("#totalCount");
const totalLabel = document.querySelector("#totalLabel");
const shownCount = document.querySelector("#shownCount");

const priorityNames = {
  1: "Gold",
  2: "Silver",
  3: "Bronze"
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

function loadIdeas() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    state.ideas = Array.isArray(saved) ? saved : [];
  } catch {
    state.ideas = [];
  }
  render();
}

function saveIdeas() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.ideas));
}

function activeIdeas() {
  return state.ideas
    .filter((idea) => !idea.completed)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

function filteredIdeas() {
  const query = searchInput.value.trim().toLowerCase();
  const priority = priorityFilter.value;

  return activeIdeas().filter((idea) => {
    const matchesText = !query || idea.caption.toLowerCase().includes(query);
    const matchesPriority = priority === "all" || String(idea.priority) === priority;
    return matchesText && matchesPriority;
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

function updateStats(active, shown) {
  totalCount.textContent = active.length;
  totalLabel.textContent = active.length === 1 ? "idea" : "ideas";
  shownCount.textContent = `${shown.length} shown`;
}

function render() {
  const active = activeIdeas();
  const shown = filteredIdeas();
  updateStats(active, shown);
  list.replaceChildren();

  emptyState.hidden = shown.length !== 0;
  emptyState.textContent = active.length === 0 ? "No ideas yet." : "No matching ideas.";

  for (const idea of shown) {
    const node = template.content.firstElementChild.cloneNode(true);
    node.dataset.id = idea.id;
    node.classList.add(`priority-${idea.priority}`);

    if (idea.id === state.lastAddedId) {
      node.classList.add("is-new");
      node.addEventListener("animationend", () => {
        node.classList.remove("is-new");
        if (state.lastAddedId === idea.id) state.lastAddedId = null;
      }, { once: true });
    }

    node.querySelector(".idea-caption").textContent = idea.caption;
    node.querySelector(".priority-badge").textContent = `${idea.priority} ${priorityNames[idea.priority]}`;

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

    node.querySelector(".done-button").addEventListener("click", () => completeIdea(idea.id, node));
    list.appendChild(node);
  }
}

function addIdea(event) {
  event.preventDefault();
  const caption = captionInput.value.trim();
  const priority = Number(new FormData(form).get("priority"));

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
    createdAt: new Date().toISOString(),
    completed: false,
    completedAt: null
  };

  state.ideas.push(idea);
  state.lastAddedId = idea.id;
  saveIdeas();

  form.reset();
  document.querySelector("input[name='priority'][value='1']").checked = true;
  captionInput.focus();
  addButton.classList.add("is-added");
  setStatus("Added.");
  render();

  window.setTimeout(() => addButton.classList.remove("is-added"), 700);
  window.setTimeout(() => {
    if (formStatus.textContent === "Added.") setStatus("");
  }, 1600);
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

form.addEventListener("submit", addIdea);
searchInput.addEventListener("input", render);
priorityFilter.addEventListener("change", render);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

loadIdeas();
