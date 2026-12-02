(function () {
  const toggle = document.querySelector("[data-nav-toggle]");
  const dialog = document.querySelector("[data-nav-dialog]");
  const closeBtn = document.querySelector("[data-nav-close]");

  function openNav() {
    if (!dialog || !toggle) return;
    dialog.classList.add("is-open");
    dialog.removeAttribute("hidden");
    toggle.setAttribute("aria-expanded", "true");
    (closeBtn || dialog.querySelector("a")).focus();
  }

  function closeNav() {
    if (!dialog || !toggle) return;
    dialog.classList.remove("is-open");
    dialog.setAttribute("hidden", "");
    toggle.setAttribute("aria-expanded", "false");
    toggle.focus();
  }

  if (toggle && dialog) {
    toggle.addEventListener("click", function () {
      const open = toggle.getAttribute("aria-expanded") === "true";
      if (open) closeNav();
      else openNav();
    });
    if (closeBtn) closeBtn.addEventListener("click", closeNav);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        e.preventDefault();
        closeNav();
      }
    });
  }

  document.querySelectorAll("[data-filter]").forEach(function (group) {
    group.addEventListener("click", function (e) {
      const btn = e.target.closest("button[data-cat]");
      if (!btn) return;
      group.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-checked", b === btn ? "true" : "false");
      });
      const cat = btn.getAttribute("data-cat");
      document.querySelectorAll("[data-item-cat]").forEach(function (card) {
        const show = cat === "all" || card.getAttribute("data-item-cat") === cat;
        card.hidden = !show;
      });
      const visible = document.querySelectorAll("[data-item-cat]:not([hidden])").length;
      const empty = document.querySelector("[data-filter-empty]");
      if (empty) empty.hidden = visible > 0;
    });
  });

  const openDelete = document.querySelector("[data-open-delete]");
  const modal = document.querySelector("[data-delete-modal]");
  const cancelDelete = document.querySelector("[data-cancel-delete]");
  const confirmDelete = document.querySelector("[data-confirm-delete]");

  function closeModal() {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.removeAttribute("open");
    if (openDelete) openDelete.focus();
  }

  if (openDelete && modal) {
    openDelete.addEventListener("click", function () {
      modal.classList.add("is-open");
      modal.setAttribute("open", "");
      (cancelDelete || modal).focus();
    });
  }
  if (cancelDelete) cancelDelete.addEventListener("click", closeModal);
  if (confirmDelete) {
    confirmDelete.addEventListener("click", function () {
      closeModal();
      const toast = document.querySelector("[data-toast]");
      if (toast) {
        toast.hidden = false;
        toast.textContent = "Karya dihapus (contoh mockup, tidak tersimpan).";
      }
    });
  }
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) {
        e.preventDefault();
        closeModal();
      }
    });
  }
})();
