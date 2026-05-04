const API_KEY = "aJPJ0qPkBXQYj2FXGIjGaJE325Jjg37DUrpjn0JJpfIFyxeE";

const articleList  = document.getElementById("article-list");
const loadingEl    = document.getElementById("loading");
const errorEl      = document.getElementById("error-msg");
const applyBtn     = document.getElementById("apply-btn");
const dateEl       = document.getElementById("today-date");

(function setDate() {
  const opts = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
  dateEl.textContent = new Date().toLocaleDateString("en-US", opts);
})();

function getSelectedValue(name) {
  return document.querySelector(`input[name="${name}"]:checked`)?.value;
}

function showLoading() {
  loadingEl.classList.remove("hidden");
  articleList.classList.add("hidden");
  errorEl.classList.add("hidden");
}

function showError(msg) {
  loadingEl.classList.add("hidden");
  articleList.classList.add("hidden");
  errorEl.textContent = msg;
  errorEl.classList.remove("hidden");
}

function showArticles() {
  loadingEl.classList.add("hidden");
  errorEl.classList.add("hidden");
  articleList.classList.remove("hidden");
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric"
  });
}

function buildUrl(sort, period) {
  return `https://api.nytimes.com/svc/mostpopular/v2/${sort}/${period}.json?api-key=${API_KEY}`;
}

function getImageUrl(article) {
  const media = article.media?.[0];
  if (!media || media.type !== "image") return null;
  const sizes = media["media-metadata"];
  if (!sizes || sizes.length === 0) return null;
  return sizes[sizes.length - 1].url;
}

function createCard(article, rank) {
  const imgUrl = getImageUrl(article);

  const card = document.createElement("a");
  card.href = article.url;
  card.target = "_blank";
  card.rel = "noopener noreferrer";
  card.className = "article-card";

  const rankEl = document.createElement("div");
  rankEl.className = "card-rank";
  rankEl.textContent = rank;

  let mediaEl;
  if (imgUrl) {
    mediaEl = document.createElement("img");
    mediaEl.className = "card-img";
    mediaEl.src = imgUrl;
    mediaEl.alt = article.title || "Article image";
    mediaEl.loading = "lazy";
  } else {
    mediaEl = document.createElement("div");
    mediaEl.className = "card-img-placeholder";
    mediaEl.textContent = "📰";
  }

  const body = document.createElement("div");
  body.className = "card-body";

  const section = document.createElement("span");
  section.className = "card-section";
  section.textContent = article.section || "";

  const title = document.createElement("h2");
  title.className = "card-title";
  title.textContent = article.title || "";

  const byline = document.createElement("p");
  byline.className = "card-byline";
  byline.textContent = article.byline || "";

  const abstract = document.createElement("p");
  abstract.className = "card-abstract";
  abstract.textContent = article.abstract || "";

  const date = document.createElement("span");
  date.className = "card-date";
  date.textContent = formatDate(article.published_date);

  body.append(section, title, byline, abstract, date);
  card.append(rankEl, mediaEl, body);
  return card;
}

async function fetchArticles() {
  const sort   = getSelectedValue("sort") || "shared";
  const period = getSelectedValue("time") || "30";

  showLoading();
  articleList.innerHTML = "";

  let allArticles;
  try {
    const url  = buildUrl(sort, period);
    const res  = await fetch(url);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.fault?.faultstring || `HTTP ${res.status}`);
    }
    const data = await res.json();
    allArticles = data.results || [];
  } catch (err) {
    showError(`Failed to load articles: ${err.message}`);
    return;
  }

  let rank = 1;
  let i    = 0;
  while (rank <= 5 && i < allArticles.length) {
    try {
      const article = allArticles[i];
      if (!article.title) throw new Error("No title");
      const card = createCard(article, rank);
      articleList.appendChild(card);
      rank++;
    } catch (e) {
      console.warn(`Skipping article at index ${i}:`, e.message);
    }
    i++;
  }

  if (rank === 1) {
    showError("No articles could be loaded for this selection. Please try again.");
    return;
  }

  showArticles();
}

applyBtn.addEventListener("click", fetchArticles);

document.querySelectorAll("input[type='radio']").forEach(radio => {
  radio.addEventListener("change", fetchArticles);
});

fetchArticles();