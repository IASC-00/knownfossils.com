// Fossil detective: a case per round. Clues are facts the dinosaur pages already cite (see detective-data.js).
(function () {
  var DATA = window.DETECTIVE_DATA || [];
  var board = document.getElementById("case");
  var score = { right: 0, played: 0 };
  var current = null;

  function pick(n, not) {
    var out = [];
    while (out.length < n) {
      var c = DATA[Math.floor(Math.random() * DATA.length)];
      if (c !== not && out.indexOf(c) === -1) out.push(c);
    }
    return out;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function newCase() {
    current = DATA[Math.floor(Math.random() * DATA.length)];
    var choices = pick(3, current).concat([current]).sort(function () { return Math.random() - 0.5; });
    board.innerHTML =
      '<div class="clue-card">' +
        '<h2>Who left this?</h2>' +
        '<img src="/assets/silhouettes/' + esc(current.img) + '" alt="Silhouette of the mystery animal" class="suspect">' +
        '<ol class="clues">' +
          '<li>It lived in the <strong>' + esc(current.period) + '</strong>.</li>' +
          '<li>It was a <strong>' + esc(current.diet) + '</strong>.</li>' +
          '<li>Its fossils have been found in <strong>' + esc(current.country) + '</strong>.</li>' +
        '</ol>' +
        '<div class="choices">' + choices.map(function (c, i) {
          return '<button type="button" data-i="' + i + '">' + esc(c.name) + '</button>';
        }).join("") + '</div>' +
        '<p id="verdict" role="status"></p>' +
        '<p class="dim">Score: <span id="score">' + score.right + '</span> of ' + score.played + '</p>' +
      '</div>';
    board.querySelectorAll(".choices button").forEach(function (b) {
      b.addEventListener("click", function () { answer(choices[Number(b.getAttribute("data-i"))], choices); });
    });
  }

  function answer(c, choices) {
    board.querySelectorAll(".choices button").forEach(function (b) { b.disabled = true; });
    score.played++;
    var right = c === current;
    if (right) score.right++;
    var v = document.getElementById("verdict");
    v.innerHTML = (right ? "Correct. " : "Not this one. It was <i>" + esc(current.name) + "</i>. ") +
      '<a href="' + esc(current.page) + '">Its page</a> cites ' +
      '<a href="' + esc(current.source) + '">the Paleobiology Database record</a>.';
    document.getElementById("score").textContent = score.right;
    var next = document.createElement("button");
    next.type = "button"; next.textContent = "Next case";
    next.addEventListener("click", newCase);
    v.parentNode.insertBefore(next, v.nextSibling);
  }

  if (DATA.length) newCase(); else board.textContent = "No cases yet.";
})();
