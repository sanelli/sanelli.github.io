(function () {
  var menus = document.querySelectorAll("details.nav-lists");
  var trigger = document.getElementById("nav-trigger");
  var nav = document.querySelector(".site-nav");

  document.addEventListener("click", function (event) {
    menus.forEach(function (menu) {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });

    if (!trigger || !trigger.checked || !nav) return;
    if (nav.contains(event.target)) return;
    trigger.checked = false;
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    menus.forEach(function (menu) {
      if (!menu.open) return;
      menu.open = false;
      var summary = menu.querySelector("summary");
      if (summary) summary.focus();
    });
    if (trigger && trigger.checked) {
      trigger.checked = false;
      var label = document.querySelector('label[for="nav-trigger"]');
      if (label) label.focus();
    }
  });
})();
