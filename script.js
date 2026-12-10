/* Bozorcha — mahsulotlar katalogi
 * Tuzilishi: sozlamalar → holat → DOM → yordamchi funksiyalar → render → hodisalar → ishga tushirish
 */
"use strict";

// ===== Sozlamalar =====
const API_URL = "https://fakestoreapi.com/products";
const ALL = "all";
const SEARCH_DELAY_MS = 250;
const SKELETON_COUNT = 8;

const CATEGORY_LABELS = {
  "men's clothing": "Erkaklar kiyimi",
  "women's clothing": "Ayollar kiyimi",
  jewelery: "Zargarlik buyumlari",
  electronics: "Elektronika",
};

// ===== Holat =====
const state = {
  products: [],
  category: ALL,
  query: "",
  sort: "default",
};

// ===== DOM elementlari =====
const el = {
  grid: document.getElementById("productGrid"),
  loader: document.getElementById("loader"),
  stateBox: document.getElementById("stateBox"),
  categoryList: document.getElementById("categoryList"),
  search: document.getElementById("searchInput"),
  sort: document.getElementById("sortSelect"),
  title: document.getElementById("pageTitle"),
  info: document.getElementById("resultInfo"),
  sidebar: document.getElementById("sidebar"),
  overlay: document.getElementById("overlay"),
  menuBtn: document.getElementById("menuBtn"),
};

// ===== Yordamchi funksiyalar =====
const categoryLabel = (name) => CATEGORY_LABELS[name] ?? name;

const formatPrice = (value) => value.toFixed(2);

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function pluralize(count) {
  return `${count} ta mahsulot topildi`;
}

// ===== Ma'lumotlarni yuklash =====
async function fetchProducts() {
  const response = await fetch(API_URL);
  if (!response.ok) {
    throw new Error(`Server xatosi: ${response.status}`);
  }
  return response.json();
}

async function loadProducts() {
  showLoading();
  try {
    state.products = await fetchProducts();
    renderCategories();
    render();
  } catch (error) {
    console.error(error);
    showError();
  } finally {
    el.loader.hidden = true;
  }
}

// ===== Filtrlash, qidiruv va saralash =====
function getVisibleProducts() {
  const query = state.query.trim().toLowerCase();

  const filtered = state.products.filter((product) => {
    const matchesCategory = state.category === ALL || product.category === state.category;
    const matchesQuery = product.title.toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });

  if (state.sort === "asc") return [...filtered].sort((a, b) => a.price - b.price);
  if (state.sort === "desc") return [...filtered].sort((a, b) => b.price - a.price);
  return filtered;
}

function getCategories() {
  return [...new Set(state.products.map((product) => product.category))];
}

// ===== Render =====
function categoryButton(value, label, count) {
  const active = state.category === value ? " active" : "";
  return `
    <li>
      <button class="nav-btn${active}" data-category="${escapeHtml(value)}" aria-pressed="${state.category === value}">
        <span class="dot"></span>
        <span>${escapeHtml(label)}</span>
        <span class="count">${count}</span>
      </button>
    </li>`;
}

function renderCategories() {
  const items = [categoryButton(ALL, "Barchasi", state.products.length)];
  getCategories().forEach((name) => {
    const count = state.products.filter((product) => product.category === name).length;
    items.push(categoryButton(name, categoryLabel(name), count));
  });
  el.categoryList.innerHTML = items.join("");
}

function productCard(product, index) {
  const ratingPercent = (product.rating.rate / 5) * 100;
  return `
    <article class="card" style="--i:${index}">
      <div class="card-media">
        <span class="badge">${escapeHtml(categoryLabel(product.category))}</span>
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" loading="lazy">
      </div>
      <div class="card-body">
        <h3 class="card-title" title="${escapeHtml(product.title)}">${escapeHtml(product.title)}</h3>
        <div class="rating">
          <span class="stars" aria-hidden="true"><span style="width:${ratingPercent}%"></span></span>
          <span>${product.rating.rate} (${product.rating.count})</span>
        </div>
        <div class="card-foot">
          <span class="price"><small>$</small>${formatPrice(product.price)}</span>
          <button class="add-btn" aria-label="Savatga qo'shish: ${escapeHtml(product.title)}">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
          </button>
        </div>
      </div>
    </article>`;
}

function skeletonCard() {
  return `
    <div class="card skeleton" aria-hidden="true">
      <div class="sk sk-img"></div>
      <div class="card-body">
        <div class="sk sk-line"></div>
        <div class="sk sk-line" style="width:60%"></div>
        <div class="sk sk-line" style="width:40%"></div>
      </div>
    </div>`;
}

function showLoading() {
  el.stateBox.hidden = true;
  el.loader.hidden = false;
  el.grid.innerHTML = Array.from({ length: SKELETON_COUNT }, skeletonCard).join("");
}

function showMessage(icon, title, text, withRetry = false) {
  el.grid.innerHTML = "";
  el.stateBox.hidden = false;
  el.stateBox.innerHTML = `
    <div class="state-icon">${icon}</div>
    <h2>${title}</h2>
    <p>${text}</p>
    ${withRetry ? '<button class="btn" id="retryBtn">Qayta urinish</button>' : ""}`;
  if (withRetry) document.getElementById("retryBtn").addEventListener("click", loadProducts);
}

function showError() {
  el.info.textContent = "Ma'lumotlar yuklanmadi";
  showMessage("📡", "Ulanishda xatolik", "Internet aloqasini tekshirib, qayta urinib ko'ring.", true);
}

function render() {
  const products = getVisibleProducts();

  el.title.textContent = state.category === ALL ? "Barcha mahsulotlar" : categoryLabel(state.category);
  el.info.textContent = pluralize(products.length);

  if (products.length === 0) {
    showMessage("🔍", "Hech narsa topilmadi", "Boshqa so'z yozing yoki kategoriyani almashtiring.");
    return;
  }

  el.stateBox.hidden = true;
  el.grid.innerHTML = products.map(productCard).join("");
}

// ===== Menyu (mobil) =====
function toggleMenu(open) {
  el.sidebar.classList.toggle("open", open);
  el.overlay.classList.toggle("show", open);
}

// ===== Hodisalar =====
el.categoryList.addEventListener("click", (event) => {
  const button = event.target.closest(".nav-btn");
  if (!button) return;
  state.category = button.dataset.category;
  renderCategories();
  render();
  toggleMenu(false);
});

el.search.addEventListener("input", debounce((event) => {
  state.query = event.target.value;
  render();
}, SEARCH_DELAY_MS));

el.sort.addEventListener("change", (event) => {
  state.sort = event.target.value;
  render();
});

el.menuBtn.addEventListener("click", () => toggleMenu(true));
el.overlay.addEventListener("click", () => toggleMenu(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") toggleMenu(false);
});

// ===== Ishga tushirish =====
loadProducts();
