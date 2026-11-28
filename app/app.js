// DealHound — the deal finder itself. Plain ES module, no libraries,
// no network: it reads the deals from data.js in this same folder and
// renders them. Search, filters and sort all run in the page, and each
// deal opens its own detail view at #/deal/<id>.

import { CATEGORIES, CHECKED_AT, DEALS, SOURCE, STORES, discountOf, signalLabel } from "./data.js";

const $ = (sel) => document.querySelector(sel);
const resultsEl = $("#results");
const detailEl = $("#detail");
const searchEl = $("#search");
const categoryEl = $("#filter-category");
const storeEl = $("#filter-store");
const discountEl = $("#filter-discount");
const sortEl = $("#sort");

const money = (n) =>
  "$" + n.toFixed(2).replace(/\.00$/, "");

// Fill the two filter selects from the data, so the options can never
// drift from the deals on the page.
for (const c of CATEGORIES) {
  const o = document.createElement("option");
  o.value = c;
  o.textContent = c;
  categoryEl.appendChild(o);
}
for (const s of STORES) {
  const o = document.createElement("option");
  o.value = s;
  o.textContent = s;
  storeEl.appendChild(o);
}

$("#checked-line").textContent =
  "Prices checked " + new Date(CHECKED_AT).toUTCString().replace(" GMT", " UTC");
$("#source-line").textContent = "Source: " + SOURCE;

function card(deal) {
  const off = discountOf(deal);
  const li = document.createElement("li");
  li.className = "card";
  li.innerHTML =
    '<h2><a href="#/deal/' + deal.id + '">' + escapeHtml(deal.product) + "</a></h2>" +
    '<div class="where"><span>' + escapeHtml(deal.store) + " · " + escapeHtml(deal.category) + "</span><span>" + escapeHtml(deal.ends) + "</span></div>" +
    '<div class="price-row"><span class="price">' + money(deal.price) + '</span><span class="was">' + money(deal.was) + '</span><span class="off">−' + off + "%</span></div>" +
    '<p class="note">' + escapeHtml(deal.note) + "</p>" +
    '<div class="verdict"><span class="sig ' + deal.signal + '">' + signalLabel(deal.signal) + "</span></div>" +
    '<a class="store-btn" href="' + deal.url + '" target="_blank" rel="noopener">See it at ' + escapeHtml(deal.store) + " →</a>";
  return li;
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function visibleDeals() {
  const q = searchEl.value.trim().toLowerCase();
  const cat = categoryEl.value;
  const store = storeEl.value;
  const minOff = Number(discountEl.value);
  const sort = sortEl.value;
  const list = DEALS.filter((d) => {
    if (q && !(d.product + " " + d.store + " " + d.category).toLowerCase().includes(q)) return false;
    if (cat && d.category !== cat) return false;
    if (store && d.store !== store) return false;
    if (discountOf(d) < minOff) return false;
    return true;
  });
  if (sort === "discount") list.sort((a, b) => discountOf(b) - discountOf(a));
  if (sort === "saving") list.sort((a, b) => b.was - b.price - (a.was - a.price));
  if (sort === "price") list.sort((a, b) => a.price - b.price);
  return list;
}

function renderList() {
  detailEl.hidden = true;
  resultsEl.hidden = false;
  const list = visibleDeals();
  $("#count-line").textContent =
    list.length + " of " + DEALS.length + " deals · 4 stores";
  resultsEl.innerHTML = "";
  if (list.length === 0) {
    const div = document.createElement("div");
    div.className = "empty";
    div.innerHTML =
      "<p>No deals match that search. Try a different word, or clear a filter.</p>";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Clear search and filters";
    btn.addEventListener("click", () => {
      searchEl.value = "";
      categoryEl.value = "";
      storeEl.value = "";
      discountEl.value = "0";
      renderList();
    });
    div.appendChild(btn);
    resultsEl.appendChild(div);
    return;
  }
  const ul = document.createElement("ul");
  ul.className = "grid";
  for (const d of list) ul.appendChild(card(d));
  resultsEl.appendChild(ul);
}

function renderDetail(id) {
  const deal = DEALS.find((d) => d.id === id);
  if (!deal) {
    location.hash = "#/";
    return;
  }
  resultsEl.hidden = true;
  detailEl.hidden = false;
  const off = discountOf(deal);
  detailEl.innerHTML =
    '<article class="detail-card">' +
    '<a class="back" href="#/">← All deals</a>' +
    "<h1>" + escapeHtml(deal.product) + "</h1>" +
    '<p class="where"><span>' + escapeHtml(deal.store) + " · " + escapeHtml(deal.category) + "</span><span>" + escapeHtml(deal.ends) + "</span></p>" +
    '<div class="price-row"><span class="detail-price">' + money(deal.price) + '</span><span class="was">' + money(deal.was) + '</span><span class="off">−' + off + "%</span></div>" +
    '<dl class="detail-grid">' +
    "<div><dt>You save</dt><dd>" + money(deal.was - deal.price) + " (" + off + "% off)</dd></div>" +
    "<div><dt>Verdict</dt><dd><span class=\"sig " + deal.signal + "\">" + signalLabel(deal.signal) + "</span></dd></div>" +
    "<div><dt>Why this verdict</dt><dd>" + escapeHtml(deal.note) + "</dd></div>" +
    "<div><dt>Price checked</dt><dd>" + new Date(CHECKED_AT).toUTCString().replace(" GMT", " UTC") + "</dd></div>" +
    "<div><dt>Checked in</dt><dd>" + escapeHtml(SOURCE) + "</dd></div>" +
    "</dl>" +
    '<a class="store-btn" href="' + deal.url + '" target="_blank" rel="noopener">See it at ' + escapeHtml(deal.store) + " →</a>" +
    "</article>";
  window.scrollTo(0, 0);
}

function route() {
  const hash = location.hash || "#/";
  const m = hash.match(/^#\/deal\/([a-z0-9-]+)$/);
  if (m) renderDetail(m[1]);
  else renderList();
}

for (const el of [searchEl, categoryEl, storeEl, discountEl, sortEl]) {
  el.addEventListener("input", () => {
    if (location.hash !== "#/") location.hash = "#/";
    renderList();
  });
}
window.addEventListener("hashchange", route);
route();
