// Dinosaur list: filter the rows by any word typed (name, diet, period, country). No data leaves the page.
(function () {
  var input = document.getElementById("dino-find");
  var status = document.getElementById("dino-find-status");
  if (!input) return;
  var sections = Array.prototype.slice.call(document.querySelectorAll("main section.dinos"));
  input.addEventListener("input", function () {
    var words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    var shown = 0;
    sections.forEach(function (sec) {
      var any = false;
      sec.querySelectorAll("li").forEach(function (li) {
        var text = li.textContent.toLowerCase();
        var ok = words.every(function (w) { return text.indexOf(w) !== -1; });
        li.hidden = !ok;
        if (ok) { any = true; shown++; }
      });
      sec.hidden = !any;
    });
    status.textContent = words.length ? shown + " shown" : "";
  });
})();
