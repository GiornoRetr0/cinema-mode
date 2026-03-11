(() => {
  let active = false;
  let originalStyles = null;
  let targetEl = null;
  let overlay = null;
  let escHandler = null;

  // Common player container selectors across popular sites
  const PLAYER_SELECTORS = [
    // YouTube
    "#movie_player",
    "ytd-player",
    // Twitch
    ".video-player",
    '[data-a-target="video-player"]',
    // Vimeo
    ".vp-video-wrapper",
    ".player_container",
    // Dailymotion
    ".dmp_Player",
    // HTML5 common patterns
    ".video-player",
    ".player-container",
    ".video-container",
    ".media-player",
    '[class*="player"]',
    '[class*="Player"]',
    '[id*="player"]',
    '[id*="Player"]',
  ];

  function findVideo() {
    const videos = Array.from(document.querySelectorAll("video"));
    if (videos.length === 0) return null;
    if (videos.length === 1) return videos[0];

    return videos.reduce((best, v) => {
      const area = v.getBoundingClientRect().width * v.getBoundingClientRect().height;
      const bestArea = best.getBoundingClientRect().width * best.getBoundingClientRect().height;
      return area > bestArea ? v : best;
    });
  }

  function findPlayerContainer(video) {
    // Walk up from the video and find the best player wrapper
    // Strategy: check known selectors, then fall back to size heuristic

    // 1. Check if any ancestor matches a known player selector
    for (const selector of PLAYER_SELECTORS) {
      const container = video.closest(selector);
      if (container) return container;
    }

    // 2. Heuristic: walk up and find the closest ancestor that is
    //    roughly the same size as the video (contains controls but
    //    not too much other page content)
    const videoRect = video.getBoundingClientRect();
    const videoArea = videoRect.width * videoRect.height;
    let best = null;
    let node = video.parentElement;

    while (node && node !== document.body && node !== document.documentElement) {
      const rect = node.getBoundingClientRect();
      const nodeArea = rect.width * rect.height;
      const ratio = nodeArea / videoArea;

      // The player container is typically 1x-1.5x the video area
      // (extra space for controls). Stop if it gets too large.
      if (ratio > 2.0) break;

      // Prefer the largest container that's still close in size
      if (ratio >= 1.0 && ratio <= 2.0) {
        best = node;
      }

      node = node.parentElement;
    }

    return best || video;
  }

  function saveStyles(el) {
    const saved = [];
    let node = el;
    while (node && node !== document.documentElement) {
      saved.push({
        el: node,
        style: node.getAttribute("style") || "",
      });
      node = node.parentElement;
    }
    return saved;
  }

  function restoreStyles(saved) {
    for (const { el, style } of saved) {
      if (style) {
        el.setAttribute("style", style);
      } else {
        el.removeAttribute("style");
      }
      el.classList.remove("cinema-mode-ancestor");
    }
  }

  function enableCinema() {
    const video = findVideo();
    if (!video) return;

    const container = findPlayerContainer(video);
    targetEl = container;
    originalStyles = saveStyles(container);

    // Dark overlay behind everything
    overlay = document.createElement("div");
    overlay.id = "cinema-mode-overlay";
    document.documentElement.appendChild(overlay);

    // Force all ancestors to allow fixed positioning to escape
    let node = container.parentElement;
    while (node && node !== document.documentElement) {
      node.classList.add("cinema-mode-ancestor");
      node = node.parentElement;
    }

    // Maximize the player container
    container.classList.add("cinema-mode-target");

    // Make the video inside fill the container
    video.classList.add("cinema-mode-video-inner");

    // ESC to exit
    escHandler = (e) => {
      if (e.key === "Escape") {
        disableCinema();
      }
    };
    document.addEventListener("keydown", escHandler, true);

    active = true;
  }

  function disableCinema() {
    if (!active) return;

    if (targetEl) {
      targetEl.classList.remove("cinema-mode-target");
      // Also clean up the video class
      const video = targetEl.querySelector("video") || targetEl;
      video.classList.remove("cinema-mode-video-inner");
    }

    if (originalStyles) {
      restoreStyles(originalStyles);
      originalStyles = null;
    }

    if (overlay) {
      overlay.remove();
      overlay = null;
    }

    if (escHandler) {
      document.removeEventListener("keydown", escHandler, true);
      escHandler = null;
    }

    targetEl = null;
    active = false;
  }

  function toggle() {
    if (active) {
      disableCinema();
    } else {
      enableCinema();
    }
  }

  const api = typeof browser !== "undefined" ? browser : chrome;
  api.runtime.onMessage.addListener((msg) => {
    if (msg.action === "toggle-cinema") {
      toggle();
    }
  });
})();
