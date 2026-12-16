/* Looping screen recordings (video.shot-video).
   - Nothing autoplays from markup: the poster image shows until this runs, so
     with JS off, or before it loads, the still is what people see.
   - A video plays only while it is on screen, and pauses when it scrolls away.
   - Every video gets a pause / play button. A video someone paused stays
     paused when they scroll away and back.
   - Under prefers-reduced-motion: reduce, videos start still and play only if
     someone presses play. If the setting changes while the page is open,
     playback follows it, except where someone already chose. */
(function () {
  var videos = Array.prototype.slice.call(document.querySelectorAll("video.shot-video"));
  if (!videos.length) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var visible = new Map();
  var choice = new Map();   // video -> true (play) or false (pause), once someone presses the button
  var buttons = new Map();

  var PAUSE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
  var PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';

  function wanted(video) {
    return choice.has(video) ? choice.get(video) : !reduce.matches;
  }

  function label(video) {
    var b = buttons.get(video);
    var on = wanted(video);
    b.innerHTML = on ? PAUSE : PLAY;
    b.setAttribute("aria-label", (on ? "Pause " : "Play ") + b.dataset.name + " video");
  }

  function update(video) {
    label(video);
    if (wanted(video) && visible.get(video)) {
      if (video.preload === "none") video.preload = "auto";
      var p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(function (err) {
          // AbortError only means it scrolled away before it started.
          if (!err || err.name !== "NotAllowedError") return;
          // Autoplay refused (e.g. data saver): leave the poster and offer play.
          choice.set(video, false);
          label(video);
        });
      }
    } else {
      video.pause();
    }
  }

  videos.forEach(function (video) {
    var scope = video.closest(".project, .case");
    var title = scope && scope.querySelector("h1, h2");
    var b = document.createElement("button");
    b.type = "button";
    b.className = "shot-toggle";
    b.dataset.name = title ? title.textContent.trim() : "this";
    b.addEventListener("click", function () {
      choice.set(video, !wanted(video));
      update(video);
    });
    buttons.set(video, b);
    label(video);
    video.insertAdjacentElement("afterend", b);
  });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        visible.set(e.target, e.isIntersecting);
        update(e.target);
      });
    }, { threshold: 0.25 });
    videos.forEach(function (v) { io.observe(v); });
  } else {
    videos.forEach(function (v) { visible.set(v, true); update(v); });
  }

  var onChange = function () { videos.forEach(update); };
  if (reduce.addEventListener) reduce.addEventListener("change", onChange);
  else if (reduce.addListener) reduce.addListener(onChange);
})();
