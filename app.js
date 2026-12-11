"use strict";

const records = [
  {
    id: "pekan",
    title: "Transformasi pendidikan kewarganegaraan: Rekonstruksi pendidikan nilai melalui media digital berbasis kewarganegaraan digital",
    authors: "Nurhalisa, E., Marzuki, M., & Istiqomah, A.",
    journal: "Jurnal PEKAN: Jurnal Pendidikan Kewarganegaraan",
    volume: "11", issue: "2", pages: "370–387", year: 2026, rank: 3,
    doi: "10.31932/jpk.v11i2.6673",
    summary: "Kajian pustaka ini mengaitkan pembelajaran nilai Pancasila dengan etika dan partisipasi di ruang digital.",
    quote: "media digital berperan vital sebagai sumber belajar, ruang partisipasi, dan agen sosialisasi nilai.",
    keywords: "ppkn hoaks etika pancasila literasi nilai perundungan kewarganegaraan digital",
    lang: "id"
  },
  {
    id: "civics",
    title: "Implementation of augmented reality-based digital citizenship learning to improve students' civic communication competence in higher education",
    authors: "Fadhillah, D. N., Taufik, C. M., Febrianti, N., Suhaeri, S., & Nur, S. M.",
    journal: "Jurnal Civics: Media Kajian Kewarganegaraan",
    volume: "23", issue: "1", pages: "158–171", year: 2026, rank: 1,
    doi: "10.21831/jc.v23i1.90017",
    summary: "Penelitian ini melaporkan bahwa augmented reality membantu mahasiswa mengenali bentuk kewarganegaraan digital.",
    quote: "the use of augmented reality in civic education courses can help students identify forms of digital citizenship.",
    keywords: "ppkn kewarganegaraan digital komunikasi mahasiswa augmented reality kenyataan tertambah",
    lang: "en"
  }
];

const templates = {
  atp: {
    title: "Alur Tujuan Pembelajaran",
    fields: ["Capaian pembelajaran", "Tujuan pembelajaran", "Urutan tujuan", "Bukti ketercapaian"],
    example: [
      "Peserta didik memahami hak dan tanggung jawab warga negara di ruang digital.",
      "Menganalisis dan mengevaluasi kasus hoaks di media sosial.",
      "Mulai dengan diskusi tentang etika digital, lalu telaah sebuah kasus hoaks dalam kelompok.",
      "Analisis tertulis dengan alasan dan rujukan yang dapat diperiksa."
    ]
  },
  modul: {
    title: "Modul Ajar",
    fields: ["Identitas dan karakteristik siswa", "Tujuan pembelajaran", "Kegiatan pembelajaran", "Asesmen dan refleksi"],
    example: [
      "PPKn · Fase F · Kelas XI · 2 × 45 menit",
      "Menganalisis peran media digital dalam pembentukan nilai Pancasila.",
      "Pendahuluan: diskusikan kebiasaan bermedia. Inti: bandingkan dua sumber informasi. Penutup: catat temuan kelompok.",
      "Gunakan rubrik ketepatan sumber dan kualitas alasan. Akhiri dengan refleksi individu."
    ]
  }
};

const $ = id => document.getElementById(id);
const storageKey = "civicref.prototype.v1";
const defaults = { saved: [], profile: null, useContext: false, drafts: {} };
let state = { ...defaults };

try {
  state = { ...defaults, ...JSON.parse(localStorage.getItem(storageKey)) };
} catch {
  // A damaged or unavailable store should leave the demo usable.
}

const savedIds = new Set(Array.isArray(state.saved) ? state.saved : []);
const pages = ["cari", "koleksi", "templat", "konteks"];
const profileFields = ["course", "topic", "instructions"];
const dialog = $("article-dialog");
let page = "cari";
let activeTemplate = null;
let searched = false;
let busy = false;
let toastTimer;

function icon(name) {
  const span = document.createElement("span");
  span.className = "icon";
  span.setAttribute("aria-hidden", "true");
  span.textContent = name;
  return span;
}

function button(label, action, className = "button secondary", symbol) {
  const control = document.createElement("button");
  control.type = "button";
  control.className = className;
  if (symbol) control.append(icon(symbol));
  control.append(label);
  control.addEventListener("click", action);
  return control;
}

function notify(message) {
  $("toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").textContent = ""; }, 3500);
}

function persist(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    if (message) notify(message);
    return true;
  } catch {
    notify("Penyimpanan lokal tidak tersedia. Perubahan berlaku selama halaman ini terbuka.");
    return false;
  }
}

function route(moveFocus = false) {
  const [target, kind] = location.hash.slice(1).split("/");
  page = pages.includes(target) ? target : "cari";
  if (dialog.open) dialog.close();
  for (const view of document.querySelectorAll("[data-page]")) view.hidden = view.id !== page;
  for (const nav of document.querySelectorAll("[data-nav]")) {
    if (nav.dataset.nav === page) nav.setAttribute("aria-current", "page");
    else nav.removeAttribute("aria-current");
  }

  if (page === "koleksi") renderLibrary();
  if (page === "konteks") showProfile();
  if (page === "templat") showTemplate(Object.hasOwn(templates, kind) ? kind : null);

  const title = document.querySelector("[data-page]:not([hidden]) h1:not([hidden])");
  const heading = page === "templat" && activeTemplate ? $("editor-title") : title;
  document.title = `CivicRef · ${heading.textContent.replace(/\.$/, "")}`;
  if (moveFocus) {
    window.scrollTo(0, 0);
    heading.focus({ preventScroll: true });
  }
}

// The evidence and citations come from the two records supplied in the Stitch export.
const doiUrl = record => `https://doi.org/${record.doi}`;

function citation(record) {
  const paragraph = document.createElement("p");
  const journal = document.createElement("i");
  paragraph.className = "citation";
  paragraph.append(`${record.authors} (${record.year}). ${record.title}. `);
  journal.textContent = `${record.journal}, ${record.volume}`;
  paragraph.append(journal, `(${record.issue}), ${record.pages}. ${doiUrl(record)}`);
  return paragraph;
}

async function copyText(node, result, success) {
  try {
    await navigator.clipboard.writeText(node.textContent);
    result.textContent = success;
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
    result.textContent = "Teks dipilih. Tekan Ctrl+C atau Cmd+C untuk menyalin.";
  }
}

function openArticle(record, view) {
  $("dialog-kicker").textContent = view === "evidence" ? "Bukti dari abstrak" : "Sitasi APA 7";
  const heading = $("dialog-title");
  heading.textContent = record.title;
  heading.lang = record.lang;
  const body = $("dialog-body");
  body.replaceChildren();

  const source = document.createElement("p");
  source.className = "dialog-source";
  source.textContent = `${record.authors} · ${record.journal} · SINTA ${record.rank} · ${record.year}`;
  body.append(source);

  const result = document.createElement("p");
  result.className = "dialog-status";
  result.setAttribute("role", "status");
  const actions = document.createElement("div");
  actions.className = "form-actions";

  if (view === "evidence") {
    const quote = document.createElement("blockquote");
    quote.lang = record.lang;
    quote.textContent = `“${record.quote}”`;
    const summary = document.createElement("p");
    const summaryTitle = document.createElement("p");
    summaryTitle.className = "summary-label";
    summaryTitle.textContent = "Ringkasan AI · Simulasi";
    summary.textContent = record.summary;
    body.append(quote, summaryTitle, summary);
    actions.append(button("Salin kutipan", () => copyText(quote, result, "Kutipan disalin."), "button secondary", "content_copy"));
  } else {
    const text = citation(record);
    body.append(text);
    actions.append(button("Salin sitasi", () => copyText(text, result, "Sitasi APA 7 disalin."), "button primary", "content_copy"));
  }

  const sourceLink = document.createElement("a");
  sourceLink.className = "button secondary";
  sourceLink.href = doiUrl(record);
  sourceLink.target = "_blank";
  sourceLink.rel = "noopener noreferrer";
  sourceLink.append("Buka artikel asli", icon("open_in_new"));
  actions.append(sourceLink);
  body.append(actions, result);
  dialog.showModal();
}

function updateBookmark(control) {
  const isSaved = savedIds.has(control.dataset.save);
  control.setAttribute("aria-pressed", String(isSaved));
  const action = isSaved ? "Hapus dari koleksi" : "Simpan ke koleksi";
  control.setAttribute("aria-label", action);
  control.title = action;
  control.firstElementChild.textContent = isSaved ? "check" : "bookmark";
}

function updateCollectionCount() {
  const count = $("nav-count");
  count.textContent = savedIds.size;
  count.hidden = savedIds.size === 0;
}

function toggleBookmark(record) {
  const wasSaved = savedIds.delete(record.id);
  if (!wasSaved) savedIds.add(record.id);
  state.saved = [...savedIds];
  persist(wasSaved ? "Artikel dihapus dari koleksi." : "Artikel disimpan ke koleksi.");
  updateCollectionCount();
  document.querySelectorAll(".save-article").forEach(updateBookmark);
  if (page === "koleksi") {
    renderLibrary();
    ($("library").querySelector("button, a") || $("collection-title")).focus();
  }
}

function articleCard(record, showSummary) {
  const card = $("article-template").content.firstElementChild.cloneNode(true);
  const title = card.querySelector(".article-title");
  title.textContent = record.title;
  title.lang = record.lang;
  card.querySelector(".rank").textContent = `SINTA ${record.rank}`;
  card.querySelector(".article-year").textContent = record.year;
  card.querySelector(".article-source").textContent = `${record.authors} · ${record.journal}`;
  card.querySelector(".article-summary").textContent = record.summary;
  card.querySelector(".article-details").hidden = !showSummary;
  const bookmark = card.querySelector(".save-article");
  bookmark.dataset.save = record.id;
  updateBookmark(bookmark);
  bookmark.addEventListener("click", () => toggleBookmark(record));
  card.querySelector(".open-evidence").addEventListener("click", () => openArticle(record, "evidence"));
  card.querySelector(".open-citation").addEventListener("click", () => openArticle(record, "citation"));
  return card;
}

function stateCard(symbol, title, message, action, className = "") {
  const card = document.createElement("div");
  card.className = `panel empty-state ${className}`;
  const marker = icon(symbol);
  marker.classList.add("card-leading");
  const heading = document.createElement("h2");
  heading.textContent = title;
  const description = document.createElement("p");
  description.textContent = message;
  card.append(marker, heading, description);
  if (action) card.append(action);
  return card;
}

function renderLibrary() {
  const articles = records.filter(record => savedIds.has(record.id));
  const library = $("library");
  if (articles.length) {
    library.replaceChildren(...articles.map(record => articleCard(record, true)));
    return;
  }

  const link = document.createElement("a");
  link.className = "button primary";
  link.href = "#cari";
  link.append(icon("search"), "Cari referensi");
  library.replaceChildren(stateCard("bookmark", "Koleksi masih kosong", "Simpan artikel dari hasil pencarian untuk membukanya kembali di sini.", link));
}

const ignoredWords = new Set("ada apa apakah bagaimana baik buat cari artikel dengan dan dari dalam hasil ini itu lainnya media mengenai pada penelitian saya studi tentang telah terkait untuk yang era".split(" "));

function words(text) {
  const tokens = text.toLowerCase().match(/\p{L}{3,}/gu) || [];
  return [...new Set(tokens.filter(word => !ignoredWords.has(word)))];
}

function selectRecords(query, rank, year, context) {
  const searchTerms = words(query);
  const contextTerms = words(context);
  return records
    .filter(record => (!rank || record.rank === Number(rank)) && (!year || record.year === Number(year)))
    .map(record => {
      const index = new Set(words(`${record.title} ${record.keywords}`));
      return {
        record,
        matches: searchTerms.filter(word => index.has(word)).length,
        relevance: contextTerms.filter(word => index.has(word)).length
      };
    })
    .filter(hit => !searchTerms.length || hit.matches)
    .sort((a, b) => b.matches - a.matches || b.relevance - a.relevance)
    .map(hit => hit.record);
}

function loadResultCards(articles, showSummary) {
  $("result-count").textContent = `${articles.length} artikel`;
  $("result-list").replaceChildren(...articles.map(record => articleCard(record, showSummary)));
}

function resetSearch() {
  $("search-form").reset();
  setFilter(false);
  runSearch();
}

function setFilter(open) {
  $("filter-toggle").setAttribute("aria-expanded", String(open));
  $("search-submit").lastElementChild.textContent = open ? "Terapkan filter" : "Cari artikel";
  const count = Number(Boolean($("rank").value)) + Number(Boolean($("year").value));
  $("filter-count").textContent = count;
  $("filter-count").hidden = count === 0;
}

async function runSearch(simulateError = false, moveToResults = true) {
  if (busy) return;
  busy = true;
  searched = true;
  const submit = $("search-submit");
  const retryDemo = $("simulate-error");
  const results = $("results");
  const heading = $("result-heading");
  const list = $("result-list");
  const active = $("query").value.trim();
  const rank = $("rank").value;
  const year = $("year").value;
  const context = state.useContext ? state.profile?.topic || "" : "";
  const articles = selectRecords(active, rank, year, context);

  setFilter(false);
  submit.disabled = retryDemo.disabled = true;
  submit.lastElementChild.textContent = "Mencari…";
  results.setAttribute("aria-busy", "true");
  heading.hidden = true;
  list.replaceChildren(stateCard("search", "Mencari artikel…", "Menyiapkan hasil dan kutipan bukti.", null, "loading"));
  $("search-feedback").textContent = "Mencari artikel.";
  if (moveToResults) results.scrollIntoView({ block: "nearest" });

  await new Promise(resolve => setTimeout(resolve, 480));
  busy = false;
  submit.disabled = retryDemo.disabled = false;
  submit.lastElementChild.textContent = "Cari artikel";
  results.setAttribute("aria-busy", "false");

  if (simulateError) {
    const retry = button("Coba lagi", () => runSearch(), "button primary", "search");
    list.replaceChildren(stateCard("error", "Pencarian terputus", "Gangguan koneksi disimulasikan. Pertanyaan dan filter Anda masih tersedia.", retry, "error-state"));
    $("search-feedback").textContent = "Pencarian terputus. Coba lagi untuk melanjutkan.";
    return;
  }

  heading.hidden = false;
  heading.querySelector("h2").textContent = "Hasil pencarian";
  heading.querySelector("p").textContent = [
    active && `“${active}”`,
    rank && `SINTA ${rank}`,
    year,
    context && "Konteks aktif"
  ].filter(Boolean).join(" · ") || "Semua artikel dalam prototipe.";
  $("search-feedback").textContent = `${articles.length} artikel ditemukan.`;
  loadResultCards(articles, true);
  if (!articles.length) {
    const reset = button("Lihat semua artikel", resetSearch);
    list.append(stateCard("search", "Tidak ada artikel yang cocok", "Ubah topik atau longgarkan filter untuk mencari kembali.", reset));
  }
}

function showProfile() {
  const profile = state.profile;
  for (const id of profileFields) $(id).value = profile?.[id] || "";
  $("context-settings").hidden = !profile;
  $("use-context").checked = Boolean(profile && state.useContext);
  $("context-description").textContent = profile
    ? `${profile.course} · ${profile.topic}`
    : "Simpan topik tugas dan arahan dosen. Topik membantu mengurutkan hasil pencarian.";
  const link = $("context-link");
  link.replaceChildren(profile ? "Sunting konteks" : "Atur konteks", icon("arrow_forward"));
}

function setContext(enabled) {
  state.useContext = enabled;
  persist();
  showProfile();
}

function getDraft(kind) {
  state.drafts[kind] ??= { fields: [], reference: "", reviewed: false };
  return state.drafts[kind];
}

function fillReferenceField(draft) {
  const select = $("outline-reference");
  const available = records.filter(record => savedIds.has(record.id) || record.id === draft.reference);
  select.replaceChildren(new Option("Tanpa rujukan", ""));
  for (const record of available) select.add(new Option(record.journal.split(":")[0], record.id));
  select.value = draft.reference || "";
  select.hidden = !available.length;
  $("reference-description").textContent = available.length
    ? "Pilih satu artikel dari koleksi untuk dicantumkan dalam kerangka."
    : "Simpan artikel ke koleksi untuk menggunakannya dalam kerangka ini.";
}

function showTemplate(kind) {
  activeTemplate = kind;
  $("template-picker").hidden = Boolean(kind);
  $("editor").hidden = !kind;
  $("templat").setAttribute("aria-labelledby", kind ? "editor-title" : "templates-title");
  for (const [id, label] of [["atp", "ATP"], ["modul", "Modul Ajar"]]) {
    const hasDraft = state.drafts[id]?.fields.some(Boolean);
    $("open-" + id).replaceChildren(`${hasDraft ? "Buka draf" : "Mulai"} ${label}`, icon("arrow_forward"));
  }
  if (!kind) return;

  const template = templates[kind];
  const draft = getDraft(kind);
  $("editor-title").textContent = template.title;
  $("outline-feedback").hidden = true;
  const fields = $("outline-fields");
  fields.replaceChildren();
  template.fields.forEach((name, index) => {
    const wrapper = document.createElement("div");
    wrapper.className = "field";
    const label = document.createElement("label");
    const input = document.createElement("textarea");
    input.id = `outline-${index}`;
    input.rows = 3;
    input.maxLength = 3000;
    input.value = draft.fields[index] || "";
    input.placeholder = index === 1
      ? "Gunakan satu KKO per tujuan. Contoh: Menganalisis kasus hoaks."
      : `Tulis ${name.toLowerCase()}…`;
    label.htmlFor = input.id;
    label.textContent = `${index + 1}. ${name}`;
    wrapper.append(label, input);
    fields.append(wrapper);
    input.addEventListener("input", () => {
      draft.fields[index] = input.value;
      draft.reviewed = false;
      $("outline-feedback").hidden = true;
      persist();
    });
  });

  fillReferenceField(draft);
  $("fill-example").disabled = draft.fields.some(value => value?.trim());
  if (draft.reviewed) showOutlineFeedback("Kerangka tersimpan", "Kerangka telah ditinjau dan tersedia di browser ini.", true, false);
}

const verbs = /\b(mengidentifikasi|menjelaskan|menyebutkan|menguraikan|membedakan|menerapkan|membandingkan|menganalisis|menilai|mengevaluasi|memverifikasi|merancang|menyusun|membuat|merumuskan|menyimpulkan)\b/gi;

function reviewObjectives(text) {
  // shortcut: checks common KKO in each line, expand the vocabulary if more subjects are added.
  return text.split("\n").map(line => line.trim()).filter(Boolean)
    .map(line => [...new Set(line.toLowerCase().match(verbs) || [])]);
}

function exportOutline() {
  const template = templates[activeTemplate];
  const draft = getDraft(activeTemplate);
  const record = records.find(item => item.id === draft.reference);
  const text = [template.title, ...template.fields.map((name, index) => `${index + 1}. ${name}\n${draft.fields[index]}`)];
  if (record) text.push("Rujukan (APA 7)\n" + citation(record).textContent);
  const url = URL.createObjectURL(new Blob([text.join("\n\n")], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `civicref-${activeTemplate}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showOutlineFeedback(title, message, success, moveFocus = true) {
  const feedback = $("outline-feedback");
  const heading = document.createElement("h2");
  const description = document.createElement("p");
  heading.textContent = title;
  description.textContent = message;
  feedback.classList.toggle("success", success);
  feedback.replaceChildren(heading, description);
  if (success) {
    const actions = document.createElement("div");
    actions.className = "form-actions";
    actions.append(button("Unduh kerangka (.txt)", exportOutline, "button secondary", "description"));
    const record = records.find(item => item.id === getDraft(activeTemplate).reference);
    if (record) actions.append(button("Buka sitasi rujukan", () => openArticle(record, "citation")));
    feedback.append(actions);
  }

  feedback.hidden = false;
  if (moveFocus) feedback.focus();
}

$("search-form").addEventListener("submit", event => {
  event.preventDefault();
  runSearch();
});
$("filter-toggle").addEventListener("click", event => {
  setFilter(event.currentTarget.getAttribute("aria-expanded") === "false");
});
$("clear-filters").addEventListener("click", () => {
  $("rank").value = $("year").value = "";
  setFilter(true);
  $("rank").focus();
});
$("simulate-error").addEventListener("click", () => runSearch(true));
for (const example of document.querySelectorAll("[data-example]")) {
  example.addEventListener("click", () => {
    if (busy) return;
    $("query").value = example.dataset.example;
    runSearch();
  });
}

$("use-context").addEventListener("change", event => {
  setContext(event.currentTarget.checked);
  if (searched) runSearch(false, false);
});
$("without-context").addEventListener("click", () => {
  setContext(false);
  if (searched) runSearch(false, false);
});
$("profile").addEventListener("submit", event => {
  event.preventDefault();
  const profile = Object.fromEntries(profileFields.map(id => [id, $(id).value.trim()]));
  for (const id of ["course", "topic"]) {
    $(id).value = profile[id];
    if (!$(id).reportValidity()) return;
  }
  state.profile = profile;
  state.useContext = true;
  persist("Konteks tersimpan dan aktif.");
  showProfile();
  if (searched) runSearch(false, false);
  location.hash = "cari";
});

$("outline-reference").addEventListener("change", event => {
  const draft = getDraft(activeTemplate);
  draft.reference = event.currentTarget.value;
  draft.reviewed = false;
  $("outline-feedback").hidden = true;
  persist();
});
$("fill-example").addEventListener("click", () => {
  const draft = getDraft(activeTemplate);
  if (draft.fields.some(value => value?.trim())) return;
  draft.fields = [...templates[activeTemplate].example];
  persist("Contoh dimasukkan ke draf.");
  showTemplate(activeTemplate);
  $("outline-0").focus();
});
$("outline").addEventListener("input", () => {
  $("fill-example").disabled = [...$("outline-fields").querySelectorAll("textarea")].some(input => input.value.trim());
});
$("outline").addEventListener("submit", event => {
  event.preventDefault();
  const template = templates[activeTemplate];
  const draft = getDraft(activeTemplate);
  const missing = template.fields.filter((_, index) => !draft.fields[index]?.trim());
  if (missing.length) {
    showOutlineFeedback("Kerangka belum lengkap", `Lengkapi bagian berikut: ${missing.join(", ")}.`, false);
    return;
  }

  const objectives = reviewObjectives(draft.fields[1]);
  const multiple = objectives.findIndex(words => words.length > 1);
  if (multiple !== -1) {
    showOutlineFeedback("Tinjau kata kerja operasional", `Tujuan pada baris ${multiple + 1} memiliki lebih dari satu KKO: ${objectives[multiple].join(", ")}. Pilih satu KKO atau pisahkan tujuan ke baris baru.`, false);
    return;
  }

  const unknown = objectives.findIndex(words => !words.length);
  if (unknown !== -1) {
    showOutlineFeedback("Tinjau kata kerja operasional", `KKO pada baris ${unknown + 1} belum dikenali dalam simulasi. Gunakan kata kerja terukur seperti menganalisis, membandingkan, atau menjelaskan.`, false);
    return;
  }

  draft.reviewed = true;
  const stored = persist();
  showOutlineFeedback("Kerangka tersimpan", stored ? "Setiap tujuan memiliki satu KKO yang dikenali. Kerangka dapat dibuka kembali di browser ini." : "Setiap tujuan memiliki satu KKO yang dikenali. Kerangka dapat diunduh dari sesi ini.", true);
});

document.querySelector(".skip-link").addEventListener("click", event => {
  event.preventDefault();
  $("main").focus();
});
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});
window.addEventListener("hashchange", () => route(true));
updateCollectionCount();
showProfile();
loadResultCards(records, false);
route();
