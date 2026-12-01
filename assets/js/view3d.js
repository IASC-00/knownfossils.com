// Loads a 3D viewer only when the reader asks for it: nothing from the viewer's site loads before the click.
document.querySelectorAll("button[data-embed]").forEach(function (b) {
  b.addEventListener("click", function () {
    var src = b.getAttribute("data-embed");
    if (!/^https:\/\/(sketchfab\.com|3d-api\.si\.edu)\//.test(src)) return;
    var f = document.createElement("iframe");
    f.src = src;
    f.title = b.getAttribute("data-title");
    f.allow = "fullscreen; xr-spatial-tracking";
    f.setAttribute("allowfullscreen", "");
    f.className = "viewer3d";
    b.replaceWith(f);
  });
});
