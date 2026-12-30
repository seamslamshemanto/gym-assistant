// Exercise Library page: search, muscle group & equipment filters, form tips, and common mistakes.

import { EXERCISES } from "./exercise-data.js";

const MUSCLES = ["All", "Legs", "Chest", "Back", "Shoulders", "Arms", "Core"];

export function renderLibrary(container) {
  if (!container) return;
  let selectedMuscle = "All";
  let selectedEquipment = "all";
  let searchQuery = "";

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Exercise Library</h2>
        <p class="muted-text">Learn clean form and avoid common mistakes before adding weight.</p>
      </div>
    </div>

    <article class="glass-card card">
      <div class="field-grid">
        <div class="field">
          <label for="lib-search">Search exercises</label>
          <input id="lib-search" type="search" placeholder="Search by name or muscle..." />
        </div>
        <div class="field">
          <label for="lib-equip">Equipment</label>
          <select id="lib-equip">
            <option value="all">All Equipment</option>
            <option value="full_gym">Full Gym</option>
            <option value="dumbbells_only">Dumbbells Only</option>
            <option value="bodyweight">Bodyweight</option>
          </select>
        </div>
      </div>

      <div class="chip-row" id="lib-muscle-chips" role="group" aria-label="Filter by muscle group">
        ${MUSCLES.map(
          (m) =>
            `<button type="button" class="chip ${m === "All" ? "active" : ""}" data-muscle="${m}">${m}</button>`
        ).join("")}
      </div>
    </article>

    <div id="lib-results" class="library-grid"></div>
  `;

  const resultsEl = document.getElementById("lib-results");

  function renderList() {
    const q = searchQuery.trim().toLowerCase();
    const filtered = EXERCISES.filter((ex) => {
      const matchMuscle = selectedMuscle === "All" || ex.muscle === selectedMuscle;
      const matchEquip = selectedEquipment === "all" || ex.allEquipment.includes(selectedEquipment);
      const matchQuery =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.muscle.toLowerCase().includes(q) ||
        ex.secondary.toLowerCase().includes(q);
      return matchMuscle && matchEquip && matchQuery;
    });

    if (!filtered.length) {
      resultsEl.innerHTML = `
        <article class="glass-card card">
          <p class="muted-text">No exercises match your filters. Try clearing your search.</p>
        </article>
      `;
      return;
    }

    resultsEl.innerHTML = filtered
      .map(
        (ex) => `
        <article class="glass-card card">
          <div class="card-header">
            <div>
              <h3>${ex.name}</h3>
              <span class="muted-text">${ex.muscle} · Secondary: ${ex.secondary}</span>
            </div>
            <span class="badge">${ex.equipment.replace("_", " ")}</span>
          </div>
          <div class="lib-details">
            <div>
              <strong class="text-accent">Form Tips</strong>
              <ul class="compact-list">
                ${ex.tips.map((t) => `<li>${t}</li>`).join("")}
              </ul>
            </div>
            <div>
              <strong class="text-danger">Common Mistakes</strong>
              <ul class="compact-list">
                ${ex.mistakes.map((m) => `<li>${m}</li>`).join("")}
              </ul>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  }

  document.getElementById("lib-search")?.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderList();
  });

  document.getElementById("lib-equip")?.addEventListener("change", (e) => {
    selectedEquipment = e.target.value;
    renderList();
  });

  container.querySelectorAll("#lib-muscle-chips .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      selectedMuscle = chip.dataset.muscle;
      container.querySelectorAll("#lib-muscle-chips .chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      renderList();
    });
  });

  renderList();
}
