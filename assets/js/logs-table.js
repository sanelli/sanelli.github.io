(function () {
  var table = document.querySelector("[data-logs-table]");
  if (!table) return;

  var tbody = table.tBodies[0];
  var titleInput = document.querySelector(".logs-filter-title");
  var byInput = document.querySelector(".logs-filter-by");
  var dateFrom = document.querySelector(".logs-date-from");
  var dateTo = document.querySelector(".logs-date-to");
  var status = document.querySelector(".logs-filter-status");
  var ratingRoot = document.querySelector("[data-logs-rating-filter]");
  var iconRoot = document.querySelector("[data-logs-icon-filter]");
  var sortKey = "date";
  var sortDir = "desc";
  var STORAGE_KEY = "log-book-filters";

  var iconLabels = {
    books: "Books",
    manga: "Manga",
    music: "Music",
    movies: "Movies",
    games: "Games",
    theater: "Theater",
    travels: "Travels",
    posts: "Posts",
    portfolio: "Portfolio",
    website: "Website",
    pencil: "Thoughts",
    stats: "Stats"
  };

  function rows() {
    return Array.prototype.slice.call(tbody.querySelectorAll("tr.logs-row"));
  }

  function selectedValues(root) {
    if (!root) return [];
    return Array.prototype.map.call(root.querySelectorAll('input[type="checkbox"]:checked'), function (input) {
      return input.value;
    });
  }

  function setCheckedValues(root, values) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('input[type="checkbox"]'), function (input) {
      input.checked = values.indexOf(input.value) !== -1;
    });
  }

  function closeFilters(except) {
    Array.prototype.forEach.call(table.querySelectorAll(".logs-filter"), function (filter) {
      if (filter === except) return;
      filter.classList.remove("is-open");
      var toggle = filter.querySelector(".logs-filter-toggle");
      var menu = filter.querySelector(".logs-filter-menu");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
      if (menu) menu.hidden = true;
    });
  }

  function filterIsActive(filter) {
    var kind = filter.getAttribute("data-logs-filter");
    if (kind === "icon" || kind === "stars") return selectedValues(filter).length > 0;
    if (kind === "title") return Boolean(titleInput && titleInput.value.trim());
    if (kind === "by") return Boolean(byInput && byInput.value.trim());
    if (kind === "date") {
      return Boolean((dateFrom && dateFrom.value) || (dateTo && dateTo.value));
    }
    return false;
  }

  function syncFilterButtons() {
    Array.prototype.forEach.call(table.querySelectorAll(".logs-filter"), function (filter) {
      var toggle = filter.querySelector(".logs-filter-toggle");
      if (toggle) toggle.classList.toggle("is-active", filterIsActive(filter));
    });
  }

  function initFilters() {
    Array.prototype.forEach.call(table.querySelectorAll(".logs-filter"), function (filter) {
      var toggle = filter.querySelector(".logs-filter-toggle");
      var menu = filter.querySelector(".logs-filter-menu");
      if (!toggle || !menu) return;

      toggle.addEventListener("click", function (event) {
        event.stopPropagation();
        var open = menu.hidden;
        closeFilters(open ? filter : null);
        menu.hidden = !open;
        filter.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) {
          var field = menu.querySelector("input[type='search'], input[type='date']");
          if (field) field.focus();
        }
      });

      menu.addEventListener("click", function (event) {
        event.stopPropagation();
      });
    });
  }

  function fillIconMenu() {
    if (!iconRoot) return;
    var menu = iconRoot.querySelector(".logs-icon-menu");
    if (!menu) return;
    var seen = {};
    rows().forEach(function (row) {
      var icon = row.getAttribute("data-icon") || "";
      if (icon) seen[icon] = true;
    });
    Object.keys(seen)
      .sort()
      .forEach(function (icon) {
        var label = document.createElement("label");
        label.className = "media-rating-combo-option";
        label.setAttribute("role", "option");
        var input = document.createElement("input");
        input.type = "checkbox";
        input.value = icon;
        input.setAttribute("aria-label", iconLabels[icon] || icon);
        var text = document.createElement("span");
        text.className = "logs-icon-option";
        text.innerHTML =
          '<svg class="icon icon-' +
          icon +
          '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#icon-' +
          icon +
          '"></use></svg>' +
          (iconLabels[icon] || icon);
        label.appendChild(input);
        label.appendChild(text);
        menu.appendChild(label);
      });
  }

  function cellSortValue(row, key) {
    var cell = row.querySelector(".logs-col-" + key);
    if (!cell) return "";
    return cell.getAttribute("data-sort") || cell.textContent || "";
  }

  function compareRows(a, b) {
    var left = cellSortValue(a, sortKey);
    var right = cellSortValue(b, sortKey);
    var result = 0;
    if (sortKey === "stars") {
      result = (parseInt(left, 10) || 0) - (parseInt(right, 10) || 0);
    } else {
      result = String(left).localeCompare(String(right), undefined, { numeric: true, sensitivity: "base" });
    }
    if (result === 0) {
      result = String(cellSortValue(a, "title")).localeCompare(String(cellSortValue(b, "title")), undefined, {
        numeric: true,
        sensitivity: "base"
      });
    }
    return sortDir === "asc" ? result : -result;
  }

  function sortRows() {
    var ordered = rows().sort(compareRows);
    ordered.forEach(function (row) {
      tbody.appendChild(row);
    });
    Array.prototype.forEach.call(table.querySelectorAll("th[data-sort-key]"), function (th) {
      var key = th.getAttribute("data-sort-key");
      if (key === sortKey) th.setAttribute("aria-sort", sortDir === "asc" ? "ascending" : "descending");
      else th.setAttribute("aria-sort", "none");
    });
  }

  function currentFilters() {
    return {
      title: titleInput ? titleInput.value : "",
      by: byInput ? byInput.value : "",
      from: dateFrom ? dateFrom.value : "",
      to: dateTo ? dateTo.value : "",
      icons: selectedValues(iconRoot),
      stars: selectedValues(ratingRoot)
    };
  }

  function filtersAreEmpty(filters) {
    return !(
      (filters.title && filters.title.trim()) ||
      (filters.by && filters.by.trim()) ||
      filters.from ||
      filters.to ||
      (filters.icons && filters.icons.length) ||
      (filters.stars && filters.stars.length)
    );
  }

  function splitParam(value) {
    if (!value) return [];
    return value.split(",").filter(Boolean);
  }

  function readFiltersFromUrl() {
    try {
      var params = new URLSearchParams(window.location.search);
      if (![ "title", "by", "from", "to", "icon", "stars" ].some(function (key) { return params.has(key); })) {
        return null;
      }
      return {
        title: params.get("title") || "",
        by: params.get("by") || "",
        from: params.get("from") || "",
        to: params.get("to") || "",
        icons: splitParam(params.get("icon")),
        stars: splitParam(params.get("stars"))
      };
    } catch (err) {
      return null;
    }
  }

  function readFiltersFromStorage() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return {
        title: parsed.title || "",
        by: parsed.by || "",
        from: parsed.from || "",
        to: parsed.to || "",
        icons: Array.isArray(parsed.icons) ? parsed.icons : [],
        stars: Array.isArray(parsed.stars) ? parsed.stars : []
      };
    } catch (err) {
      return null;
    }
  }

  function applyFilterState(filters) {
    if (!filters) return;
    if (titleInput) titleInput.value = filters.title || "";
    if (byInput) byInput.value = filters.by || "";
    if (dateFrom) dateFrom.value = filters.from || "";
    if (dateTo) dateTo.value = filters.to || "";
    setCheckedValues(iconRoot, filters.icons || []);
    setCheckedValues(ratingRoot, filters.stars || []);
  }

  function restoreFilters() {
    applyFilterState(readFiltersFromUrl() || readFiltersFromStorage());
  }

  function syncFiltersToUrl() {
    try {
      var url = new URL(window.location.href);
      var filters = currentFilters();
      ["title", "by", "from", "to", "icon", "stars"].forEach(function (key) {
        url.searchParams.delete(key);
      });
      if (filters.title.trim()) url.searchParams.set("title", filters.title.trim());
      if (filters.by.trim()) url.searchParams.set("by", filters.by.trim());
      if (filters.from) url.searchParams.set("from", filters.from);
      if (filters.to) url.searchParams.set("to", filters.to);
      if (filters.icons.length) url.searchParams.set("icon", filters.icons.join(","));
      if (filters.stars.length) url.searchParams.set("stars", filters.stars.join(","));
      var next = url.pathname + url.search + url.hash;
      var current = window.location.pathname + window.location.search + window.location.hash;
      if (next !== current) history.replaceState(null, "", next);
    } catch (err) {
      /* ignore */
    }
  }

  function syncFiltersToStorage() {
    try {
      var filters = currentFilters();
      if (filtersAreEmpty(filters)) sessionStorage.removeItem(STORAGE_KEY);
      else sessionStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch (err) {
      /* ignore */
    }
  }

  function syncPaginationLinks() {
    var search = window.location.search;
    Array.prototype.forEach.call(document.querySelectorAll(".logs-pagination a[href]"), function (link) {
      try {
        var url = new URL(link.getAttribute("href"), window.location.origin);
        url.search = search;
        link.setAttribute("href", url.pathname + url.search);
      } catch (err) {
        /* ignore */
      }
    });
  }

  function persistFilters() {
    syncFiltersToUrl();
    syncFiltersToStorage();
    syncPaginationLinks();
  }

  function applyFilters() {
    var titleQuery = titleInput ? titleInput.value.trim().toLowerCase() : "";
    var byQuery = byInput ? byInput.value.trim().toLowerCase() : "";
    var ratings = selectedValues(ratingRoot).map(function (value) {
      return parseInt(value, 10);
    });
    var icons = selectedValues(iconRoot);
    var from = dateFrom && dateFrom.value ? dateFrom.value : "";
    var to = dateTo && dateTo.value ? dateTo.value : "";
    var visible = 0;
    var total = 0;
    var filtering = Boolean(titleQuery || byQuery || ratings.length || icons.length || from || to);

    rows().forEach(function (row) {
      total += 1;
      var titleText = (row.querySelector(".logs-col-title") || {}).textContent || "";
      var byText = (row.querySelector(".logs-col-by") || {}).textContent || "";
      var rating = parseInt(row.getAttribute("data-rating") || "", 10);
      var icon = row.getAttribute("data-icon") || "";
      var date = row.getAttribute("data-date") || "";
      var matchesTitle = !titleQuery || titleText.toLowerCase().indexOf(titleQuery) !== -1;
      var matchesBy = !byQuery || byText.toLowerCase().indexOf(byQuery) !== -1;
      var matchesRating = !ratings.length || (!isNaN(rating) && ratings.indexOf(rating) !== -1);
      var matchesIcon = !icons.length || icons.indexOf(icon) !== -1;
      var matchesFrom = !from || date >= from;
      var matchesTo = !to || date <= to;
      var show = matchesTitle && matchesBy && matchesRating && matchesIcon && matchesFrom && matchesTo;
      row.hidden = !show;
      if (show) visible += 1;
    });

    if (status) {
      status.hidden = !filtering;
      status.textContent = filtering ? visible + " of " + total + " rows match." : "";
    }
    syncFilterButtons();
    persistFilters();
  }

  fillIconMenu();
  initFilters();
  restoreFilters();

  if (titleInput) titleInput.addEventListener("input", applyFilters);
  if (byInput) byInput.addEventListener("input", applyFilters);
  if (dateFrom) dateFrom.addEventListener("change", applyFilters);
  if (dateTo) dateTo.addEventListener("change", applyFilters);
  if (ratingRoot) ratingRoot.addEventListener("change", applyFilters);
  if (iconRoot) iconRoot.addEventListener("change", applyFilters);

  Array.prototype.forEach.call(table.querySelectorAll("th[data-sort-key] .logs-sort"), function (button) {
    button.addEventListener("click", function () {
      var th = button.closest("th");
      var key = th && th.getAttribute("data-sort-key");
      if (!key) return;
      if (sortKey === key) sortDir = sortDir === "asc" ? "desc" : "asc";
      else {
        sortKey = key;
        sortDir = key === "date" || key === "stars" ? "desc" : "asc";
      }
      sortRows();
    });
  });

  document.addEventListener("click", function () {
    closeFilters();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeFilters();
  });

  sortRows();
  applyFilters();

  window.addEventListener("pageshow", function () {
    restoreFilters();
    applyFilters();
  });
})();
