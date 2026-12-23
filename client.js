const invitationGate = document.querySelector("#invitation-gate");
const openInvitationButton = document.querySelector("#open-invitation");
const invitationContent = document.querySelector("#invitation-content");
const backgroundMusic = document.querySelector("#background-music");
const musicToggle = document.querySelector("#music-toggle");
const contactButton = document.querySelector("#contact-button");
const eventMapLink = document.querySelector("#event-map-link");
const eventArtwork = document.querySelector(".event-artwork");
const contactDialog = document.querySelector("#contact-dialog");
const contactDialogClose = document.querySelector("#contact-dialog-close");
const backgroundMusicUrl = backgroundMusic.dataset.src;
const invitationTitle = document.querySelector("#v2-couple-title");
const form = document.querySelector("#rsvp-form");
const rsvpWebAppUrl = window.RSVP_WEB_APP_URL || "";
if (rsvpWebAppUrl) {
  form.action = rsvpWebAppUrl;
}
const statusMessage = document.querySelector("#form-status");
const submitButton = document.querySelector("#submit-button");
const submissionIdField = document.createElement("input");
submissionIdField.type = "hidden";
submissionIdField.name = "submissionId";
form.appendChild(submissionIdField);
const acceptanceFollowup = document.querySelector("#acceptance-followup");
const guestCount = document.querySelector("#guest-count");
const messageField = document.querySelector("#message");
const publishWishCheckbox = document.querySelector("#publish-wish");
const followupFields = acceptanceFollowup.querySelectorAll("select, textarea, input[type='checkbox']");
const wishesCarousel = document.querySelector("#wishes-carousel");
const wishesTrack = document.querySelector("#wishes-track");
const wishesDots = document.querySelector("#wishes-dots");
const wishCopy = document.querySelector("#wish-copy");
const wishMessage = document.querySelector("#wish-message");
const wishAuthor = document.querySelector("#wish-author");
const wishesStatus = document.querySelector("#wishes-status");
const wishesHint = document.querySelector("#wishes-hint");
const FOLLOWUP_TRANSITION_MS = 600;
let responseTimeout;
let followupHideTimeout;
let wishesRequestSequence = 0;
let publicWishes = [];
let activeWishIndex = 0;
let wishTouchStart = null;
let invitationOpening = false;
let audioContext;
let masterGain;
let musicEnabled = false;
const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;

const initiallyOpen = new URLSearchParams(window.location.search).get("open") === "1";
invitationGate.hidden = initiallyOpen;
invitationContent.hidden = !initiallyOpen;
invitationContent.setAttribute("aria-hidden", String(!initiallyOpen));

if (initiallyOpen) {
  invitationContent.classList.add("is-open");
  if (window.location.hash === "#rsvp") {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

if (!invitationGate.hidden) {
  document.body.classList.add("gate-closed");
}

const revealSections = document.querySelectorAll(".v2-details:not(.v2-details-art), .v2-event, .rsvp-section");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobileArtworkMotionEnabled = !prefersReducedMotion &&
  window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
const desktopArtworkAnimationsEnabled = !prefersReducedMotion &&
  window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)").matches;
if (mobileArtworkMotionEnabled) {
  invitationContent.classList.add("mobile-motion");
}
const pageFlagWaveAnimation = document.querySelector("#page-flag-wave-motion");
const coverArtwork = document.querySelector(".cover-artwork");
const detailsArtwork = document.querySelector(".details-artwork");
let pageFlagWaveStarted = false;
let coverArtworkStarted = false;
let coverArtworkLoadPending = false;
let detailsArtworkStarted = false;
let detailsArtworkLoadPending = false;
let detailsArtworkStartPending = false;
let detailsArtworkMotionLayers = null;
let detailsArtworkMotionPrepared = false;
let eventArtworkStarted = false;
let eventArtworkPrepared = false;
let eventArtworkLoadPending = false;
let eventArtworkStartPending = false;
let eventArtworkMotionLayers = null;

function revealMobileArtwork(artwork) {
  if (!mobileArtworkMotionEnabled) {
    return;
  }
  artwork.animate(
    [
      { opacity: 0, transform: "translateY(10px) scale(0.99)" },
      { opacity: 1, transform: "translateY(0) scale(1)" }
    ],
    { duration: 650, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "forwards" }
  );
}

function startPageFlagWave() {
  if (!desktopArtworkAnimationsEnabled || pageFlagWaveStarted || !pageFlagWaveAnimation) {
    return;
  }
  pageFlagWaveAnimation.beginElement();
  pageFlagWaveStarted = true;
}

function startCoverArtwork() {
  if (prefersReducedMotion || coverArtworkStarted || !coverArtwork) {
    return;
  }
  const svgDocument = coverArtwork.contentDocument;
  const svgRoot = svgDocument && svgDocument.documentElement;
  if (!svgRoot || svgRoot.id !== "Cover") {
    if (!coverArtworkLoadPending) {
      coverArtworkLoadPending = true;
      coverArtwork.addEventListener("load", () => {
        coverArtworkLoadPending = false;
        startCoverArtwork();
      }, { once: true });
    }
    return;
  }

  const visualLayers = Array.from(svgRoot.children)
    .filter((element) => element.localName !== "defs");
  const viewBox = svgRoot.viewBox.baseVal;
  const frameLayers = visualLayers.filter((element) =>
    element.localName === "path" &&
    element.getBBox().width >= viewBox.width * 0.9
  );
  const ornamentLayers = visualLayers.filter((element) =>
    element.localName === "g" &&
    element.getBBox().height >= viewBox.height * 0.2
  );
  const textLayers = visualLayers
    .filter((element) => !frameLayers.includes(element) && !ornamentLayers.includes(element))
    .sort((left, right) => left.getBBox().y - right.getBBox().y);
  const frameDuration = mobileArtworkMotionEnabled ? 1250 : 1850;
  const ornamentDuration = mobileArtworkMotionEnabled ? 1600 : 2100;

  function drawLayer(layer, duration, delay) {
    layer.setAttribute("pathLength", "1");
    layer.style.stroke = "#d1a342";
    layer.style.strokeWidth = "2";
    layer.style.strokeLinecap = "round";
    layer.style.strokeDasharray = "1";
    layer.style.strokeDashoffset = "1";
    layer.style.fillOpacity = "0";
    layer.animate(
      [
        { strokeDashoffset: "1", strokeOpacity: 0.9, fillOpacity: 0 },
        { strokeDashoffset: "0", strokeOpacity: 0.9, fillOpacity: 0.18, offset: 0.78 },
        { strokeDashoffset: "0", strokeOpacity: 0, fillOpacity: 1 }
      ],
      { duration, delay, easing: "ease-in-out", fill: "forwards" }
    );
  }

  frameLayers.forEach((layer, index) => {
    drawLayer(layer, frameDuration, index * 180);
  });
  ornamentLayers.forEach((layer, index) => {
    layer.style.opacity = "0";
    layer.style.transform = "scale(0.9)";
    layer.style.transformBox = "fill-box";
    layer.style.transformOrigin = "center";
    layer.animate(
      [
        { opacity: 0, transform: "scale(0.9)" },
        { opacity: 1, transform: "scale(1)" }
      ],
      {
        duration: ornamentDuration,
        delay: 200 + index * 360,
        easing: "cubic-bezier(.22, 1, .36, 1)",
        fill: "forwards"
      }
    );
    Array.from(layer.children).forEach((path, pathIndex) => {
      if (path.localName === "path") {
        drawLayer(path, ornamentDuration * 0.85, 320 + index * 360 + pathIndex * 170);
      }
    });
  });
  textLayers.forEach((layer, index) => {
    layer.style.opacity = "0";
    layer.style.transform = "translateY(8px)";
    layer.animate(
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      {
        duration: mobileArtworkMotionEnabled ? 700 : 950,
        delay: (mobileArtworkMotionEnabled ? 2700 : 3400) +
          index * (mobileArtworkMotionEnabled ? 230 : 300),
        easing: "ease-out",
        fill: "forwards"
      }
    );
  });

  if (mobileArtworkMotionEnabled) {
    svgRoot.classList.add("mobile-motion");
    revealMobileArtwork(coverArtwork);
  }
  svgRoot.classList.add("is-open");
  coverArtworkStarted = true;
}

function getDetailsSvgRoot() {
  const svgDocument = detailsArtwork && detailsArtwork.contentDocument;
  const svgRoot = svgDocument && svgDocument.documentElement;
  return svgRoot && svgRoot.id === "Details" ? svgRoot : null;
}

function getDetailsArtworkMotionLayers(svgRoot) {
  const groups = Array.from(svgRoot.children).filter((element) => element.localName === "g");
  const ornamentGroups = groups.filter((group) => {
    const children = Array.from(group.children);
    return children.length === 4 && children.every((child) => child.localName === "path");
  });
  const calligraphyGroup = groups.find((group) => {
    const children = Array.from(group.children);
    return children.length > 20 && children.every((child) => child.localName === "path");
  });
  const textBlocks = groups.filter((group) =>
    Array.from(group.children).some((child) => child.localName === "g")
  );
  if (ornamentGroups.length !== 2 || !calligraphyGroup || textBlocks.length !== 2) {
    return null;
  }
  return { ornamentGroups, calligraphyGroup, textBlocks };
}

function getDetailsArtworkTextLines(textBlock) {
  const lineItems = Array.from(textBlock.children)
    .filter((element) => element.localName === "g")
    .map((element) => {
      const bounds = element.getBBox();
      return { element, centerY: bounds.y + bounds.height / 2 };
    })
    .sort((left, right) => left.centerY - right.centerY);
  const lines = [];
  lineItems.forEach((item) => {
    let line = lines.find((candidate) => Math.abs(candidate.centerY - item.centerY) < 18);
    if (!line) {
      line = { centerY: item.centerY, items: [] };
      lines.push(line);
    }
    line.items.push(item);
    line.centerY = line.items.reduce((sum, current) => sum + current.centerY, 0) / line.items.length;
  });
  return lines.map((line) => line.items.map((item) => item.element));
}

function waitForDetailsArtworkLoad() {
  if (detailsArtworkLoadPending || !detailsArtwork) {
    return;
  }
  detailsArtworkLoadPending = true;
  detailsArtwork.addEventListener("load", () => {
    detailsArtworkLoadPending = false;
    prepareDetailsArtwork();
    if (detailsArtworkStartPending) {
      detailsArtworkStartPending = false;
      startDetailsArtwork();
    }
  }, { once: true });
}

function prepareDetailsArtwork() {
  if (prefersReducedMotion || !detailsArtwork || detailsArtworkMotionPrepared) {
    return;
  }
  const svgRoot = getDetailsSvgRoot();
  if (!svgRoot) {
    waitForDetailsArtworkLoad();
    return;
  }
  detailsArtworkMotionLayers = getDetailsArtworkMotionLayers(svgRoot);
  if (!detailsArtworkMotionLayers) {
    console.warn(
      "Details SVG animation layers were not found; showing the artwork without its internal animation."
    );
    svgRoot.classList.add("motion-ready");
    detailsArtworkMotionPrepared = true;
    return;
  }
  detailsArtworkMotionLayers.ornamentGroups.forEach((group) => {
    group.classList.add("details-ornament");
    Array.from(group.children).forEach((path) => {
      path.setAttribute("pathLength", "1");
      path.style.stroke = "#cf9e3f";
      path.style.strokeWidth = "2.4";
      path.style.strokeOpacity = "0.55";
      path.style.strokeDasharray = "1";
      path.style.strokeDashoffset = "1";
      path.style.fillOpacity = "0";
    });
  });
  detailsArtworkMotionLayers.calligraphyGroup.classList.add("details-text-unit");
  detailsArtworkMotionLayers.calligraphyGroup.style.opacity = "0";
  detailsArtworkMotionLayers.textBlocks.forEach((block) => {
    Array.from(block.children)
      .filter((element) => element.localName === "g")
      .forEach((line) => {
        line.classList.add("details-text-line");
        line.style.opacity = "0";
      });
  });
  if (mobileArtworkMotionEnabled) {
    svgRoot.classList.add("mobile-motion");
  }
  svgRoot.classList.add("motion-ready");
  detailsArtworkMotionPrepared = true;
}

function startDetailsArtwork() {
  if (prefersReducedMotion || detailsArtworkStarted || !detailsArtwork) {
    return;
  }
  const svgRoot = getDetailsSvgRoot();
  if (!svgRoot) {
    detailsArtworkStartPending = true;
    waitForDetailsArtworkLoad();
    return;
  }
  if (!detailsArtworkMotionPrepared) {
    prepareDetailsArtwork();
  }
  if (!detailsArtworkMotionLayers) {
    if (detailsArtworkMotionPrepared) {
      detailsArtworkStarted = true;
    } else {
      detailsArtworkStartPending = true;
      waitForDetailsArtworkLoad();
    }
    return;
  }
  if (mobileArtworkMotionEnabled) {
    svgRoot.classList.add("mobile-motion");
  }
  svgRoot.classList.add("motion-ready", "is-open");
  const ornaments = detailsArtworkMotionLayers.ornamentGroups
    .slice()
    .sort((left, right) => left.getBBox().y - right.getBBox().y);
  const topDelays = mobileArtworkMotionEnabled ? [0, 0.35, 0.7, 1.05] : [0, 0.16, 0.33, 0.49];
  const bottomDelays = mobileArtworkMotionEnabled ? [0.18, 0.53, 0.88, 1.23] : [0.66, 0.82, 0.99, 1.15];
  const ornamentDuration = mobileArtworkMotionEnabled ? 1300 : 2000;
  ornaments.forEach((group, groupIndex) => {
    const delays = groupIndex === 0 ? topDelays : bottomDelays;
    Array.from(group.children).forEach((path, pathIndex) => {
      path.animate(
        [
          { strokeDashoffset: 1, fillOpacity: 0 },
          { strokeDashoffset: 0, fillOpacity: 0, offset: 0.82 },
          { strokeDashoffset: 0, fillOpacity: 1 }
        ],
        {
          duration: ornamentDuration,
          delay: delays[pathIndex] * 1000,
          easing: "cubic-bezier(.2, .7, .25, 1)",
          fill: "forwards"
        }
      );
    });
  });
  const [mainTextLines, coupleTextLines] = detailsArtworkMotionLayers.textBlocks
    .map(getDetailsArtworkTextLines);
  const textUnits = [[detailsArtworkMotionLayers.calligraphyGroup]];
  if (mainTextLines.length === 8 && coupleTextLines.length === 3) {
    textUnits.push(
      mainTextLines[0],
      mainTextLines.slice(1, 3).flat(),
      mainTextLines.slice(3).flat(),
      coupleTextLines.flat()
    );
  } else {
    console.warn("Details SVG text lines changed; fading each line independently.");
    textUnits.push(...mainTextLines, ...coupleTextLines);
  }
  for (let index = textUnits.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [textUnits[index], textUnits[randomIndex]] = [textUnits[randomIndex], textUnits[index]];
  }
  const textFadeDuration = mobileArtworkMotionEnabled ? 450 : 850;
  const finalOrnamentDelay = Math.max(...topDelays, ...bottomDelays) * 1000 + ornamentDuration;
  textUnits.forEach((line, index) => {
    line.forEach((element) => {
      element.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        {
          duration: textFadeDuration,
          delay: finalOrnamentDelay + index * 160,
          easing: "ease-out",
          fill: "forwards"
        }
      );
    });
  });
  detailsArtworkStarted = true;
}

function getEventSvgRoot() {
  const svgDocument = eventArtwork && eventArtwork.contentDocument;
  const svgRoot = svgDocument && svgDocument.documentElement;
  return svgRoot && svgRoot.id === "Event" ? svgRoot : null;
}

function getEventArtworkMotionLayers(svgRoot) {
  const children = Array.from(svgRoot.children);
  const frame = children.find((item) => item.localName === "path");
  const dividerLines = children.filter((item) => item.localName === "line");
  const textUnits = children.filter((item) =>
    ["text", "g", "rect"].includes(item.localName)
  );
  if (
    !frame ||
    dividerLines.length !== 4 ||
    !textUnits.some((item) => item.localName === "g")
  ) {
    return null;
  }
  return { frame, dividerLines, textUnits };
}

function waitForEventArtworkLoad() {
  if (eventArtworkLoadPending || !eventArtwork) {
    return;
  }
  eventArtworkLoadPending = true;
  eventArtwork.addEventListener("load", () => {
    eventArtworkLoadPending = false;
    prepareEventArtwork();
    if (eventArtworkStartPending) {
      eventArtworkStartPending = false;
      startEventArtwork();
    }
  }, { once: true });
}

function prepareEventArtwork() {
  if (prefersReducedMotion || eventArtworkPrepared || !eventArtwork) {
    return;
  }
  const svgRoot = getEventSvgRoot();
  if (!svgRoot) {
    waitForEventArtworkLoad();
    return;
  }
  eventArtworkMotionLayers = getEventArtworkMotionLayers(svgRoot);
  if (!eventArtworkMotionLayers) {
    console.warn(
      "Event SVG animation layers were not found; showing the artwork without its internal animation."
    );
    eventArtworkPrepared = true;
    return;
  }
  const { frame, dividerLines, textUnits } = eventArtworkMotionLayers;
  frame.setAttribute("pathLength", "1");
  frame.style.stroke = "#cf9e3f";
  frame.style.strokeWidth = "2.4";
  frame.style.strokeOpacity = "0.55";
  frame.style.strokeDasharray = "1";
  frame.style.strokeDashoffset = "1";
  frame.style.fillOpacity = "0";
  dividerLines.forEach((line) => {
    line.setAttribute("pathLength", "1");
    line.style.strokeDasharray = "1";
    line.style.strokeDashoffset = "1";
  });
  textUnits.forEach((item) => {
    item.style.opacity = "0";
  });
  eventArtworkPrepared = true;
}

function startEventArtwork() {
  if (prefersReducedMotion || eventArtworkStarted || !eventArtwork) {
    return;
  }
  const svgRoot = getEventSvgRoot();
  if (!svgRoot) {
    eventArtworkStartPending = true;
    waitForEventArtworkLoad();
    return;
  }
  if (!eventArtworkPrepared) {
    prepareEventArtwork();
    if (!eventArtworkPrepared) {
      eventArtworkStartPending = true;
      return;
    }
  }
  if (!eventArtworkMotionLayers) {
    eventArtworkStarted = true;
    return;
  }
  const { frame, dividerLines, textUnits } = eventArtworkMotionLayers;
  const frameDuration = mobileArtworkMotionEnabled ? 1350 : 1800;
  const lineDuration = mobileArtworkMotionEnabled ? 850 : 1050;
  const lineDelays = mobileArtworkMotionEnabled
    ? [180, 300, 420, 540]
    : [240, 400, 560, 720];
  frame.animate(
    [
      { strokeDashoffset: 1, fillOpacity: 0 },
      { strokeDashoffset: 0, fillOpacity: 0, offset: 0.84 },
      { strokeDashoffset: 0, fillOpacity: 1 }
    ],
    {
      duration: frameDuration,
      easing: "cubic-bezier(.2, .7, .25, 1)",
      fill: "forwards"
    }
  );
  const orderedLines = dividerLines.slice().sort((left, right) =>
    Number(left.getAttribute("y1")) - Number(right.getAttribute("y1")) ||
    Number(left.getAttribute("x1")) - Number(right.getAttribute("x1"))
  );
  orderedLines.forEach((line, index) => {
    line.animate(
      [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      {
        duration: lineDuration,
        delay: lineDelays[index] || 0,
        easing: "ease-out",
        fill: "forwards"
      }
    );
  });
  for (let index = textUnits.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [textUnits[index], textUnits[randomIndex]] = [textUnits[randomIndex], textUnits[index]];
  }
  const finalDrawingDelay = Math.max(
    frameDuration,
    ...lineDelays.map((delay) => delay + lineDuration)
  );
  const textFadeDuration = mobileArtworkMotionEnabled ? 375 : 700;
  const textStagger = mobileArtworkMotionEnabled ? 100 : 140;
  textUnits.forEach((item, index) => {
    item.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      {
        duration: textFadeDuration,
        delay: finalDrawingDelay + index * textStagger,
        easing: "ease-out",
        fill: "forwards"
      }
    );
  });
  eventArtworkStarted = true;
}

if (initiallyOpen) {
  startPageFlagWave();
  startCoverArtwork();
}

if (!prefersReducedMotion && "IntersectionObserver" in window) {
  prepareEventArtwork();
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        if (entry.target.matches(".v2-event-art")) {
          startEventArtwork();
        }
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: mobileArtworkMotionEnabled ? 0.15 : 0.12 });
  revealSections.forEach((section) => {
    section.classList.add("motion-ready");
    revealObserver.observe(section);
  });
  if (mobileArtworkMotionEnabled) {
    const detailsSection = document.querySelector(".v2-details-art");
    if (detailsSection) {
      detailsSection.classList.add("motion-ready");
      revealObserver.observe(detailsSection);
    }
  }
  if (detailsArtwork) {
    prepareDetailsArtwork();
    const detailsObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          startDetailsArtwork();
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    detailsObserver.observe(detailsArtwork);
  }
}

if (!backgroundMusicUrl) {
  musicToggle.disabled = true;
  musicToggle.title = "Pautan muzik latar belum disediakan.";
}

const mapsUrl = window.RSVP_LOCATION_URL ||
  "https://www.google.com/maps/search/?api=1&query=Muzium+Negeri+Terengganu%2C+Kuala+Terengganu";
eventMapLink.href = mapsUrl;

function updateMusicToggle() {
  musicToggle.textContent = musicEnabled ? "♫ Muzik dimainkan" : "♫ Muzik ditutup";
  musicToggle.setAttribute("aria-pressed", String(musicEnabled));
  musicToggle.setAttribute(
    "aria-label",
    musicEnabled ? "Matikan muzik latar" : "Hidupkan muzik latar"
  );
}

function getAudioContext() {
  if (!AudioContextConstructor) {
    musicToggle.disabled = true;
    musicToggle.title = "Pelayar ini tidak menyokong audio.";
    return false;
  }
  if (!audioContext) {
    audioContext = new AudioContextConstructor();
    masterGain = audioContext.createGain();
    masterGain.gain.setValueAtTime(0.55, audioContext.currentTime);
    masterGain.connect(audioContext.destination);
  }
  return true;
}

function playOpeningCue() {
  const now = audioContext.currentTime;
  [659.25, 880].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.04 + index * 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(now + index * 0.12);
    oscillator.stop(now + 1.55);
  });
}

function playSealCue() {
  try {
    if (!getAudioContext()) {
      return;
    }
  } catch (error) {
    console.error("Could not initialize the invitation opening chime:", error);
    return;
  }
  audioContext.resume().then(() => {
    playOpeningCue();
  }).catch((error) => {
    console.error("Could not play the invitation opening chime:", error);
  });
}

function startBackgroundMusic() {
  if (!backgroundMusicUrl) {
    return;
  }
  if (!backgroundMusic.hasAttribute("src")) {
    backgroundMusic.crossOrigin = "anonymous";
    backgroundMusic.src = backgroundMusicUrl;
  }
  musicEnabled = true;
  updateMusicToggle();
  musicToggle.removeAttribute("title");
  function showPlaybackError(error) {
    console.error("Could not start the invitation background music:", error);
    musicEnabled = false;
    updateMusicToggle();
    musicToggle.textContent = "♫ Cuba lagi";
    musicToggle.setAttribute("aria-label", "Muzik latar tidak dapat dimainkan. Sentuh untuk cuba lagi.");
    musicToggle.title = "Ralat main balik: " + (error && error.message ? error.message : String(error));
  }
  try {
    const playback = backgroundMusic.play();
    if (playback) {
      playback.catch(showPlaybackError);
    }
  } catch (error) {
    showPlaybackError(error);
  }
}

function stopBackgroundMusic() {
  backgroundMusic.pause();
  musicEnabled = false;
  updateMusicToggle();
}

musicToggle.addEventListener("click", () => {
  if (musicEnabled) {
    stopBackgroundMusic();
  } else {
    startBackgroundMusic();
  }
});

function pauseBackgroundMusicWhenHidden() {
  if (musicEnabled) {
    stopBackgroundMusic();
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    pauseBackgroundMusicWhenHidden();
  }
});
window.addEventListener("pagehide", pauseBackgroundMusicWhenHidden);

function setContactNumber(index, contact) {
  const label = document.querySelector("#contact-label-" + index);
  const placeholder = document.querySelector("#contact-placeholder-" + index);
  const link = document.querySelector("#contact-number-" + index);
  const whatsappLink = document.querySelector("#contact-whatsapp-" + index);
  const phone = contact && String(contact.phone || "").trim();

  if (contact && contact.label) {
    label.textContent = contact.label;
  }
  if (!phone) {
    return;
  }

  const tel = phone.replace(/[^\d+]/g, "");
  const digits = phone.replace(/\D/g, "");
  link.href = "tel:" + tel;
  link.textContent = phone;
  link.hidden = false;
  placeholder.hidden = true;
  if (digits.length >= 8 && digits.length <= 15) {
    whatsappLink.href = "https://wa.me/" + digits;
    whatsappLink.setAttribute(
      "aria-label",
      "Chat di WhatsApp dengan " + (contact.label || "pasangan")
    );
    whatsappLink.hidden = false;
  } else {
    console.warn("A contact number could not be used to create a WhatsApp link.");
  }
}

(window.RSVP_CONTACTS || []).slice(0, 2).forEach((contact, index) => {
  setContactNumber(index + 1, contact);
});

function renderPublicWishes(wishes) {
  publicWishes = wishes
    .filter((wish) => wish && typeof wish.message === "string" && wish.message.trim())
    .slice(0, 50)
    .map((wish) => ({
      message: wish.message.trim().slice(0, 500),
      name: typeof wish.name === "string" ? wish.name : ""
    }));
  wishesDots.replaceChildren(...publicWishes.map((_, index) => {
    const dot = document.createElement("button");
    dot.className = "wishes-dot";
    dot.type = "button";
    dot.setAttribute("aria-label", "Papar ucapan " + (index + 1));
    dot.addEventListener("click", () => showWish(index));
    return dot;
  }));
  wishesCarousel.hidden = publicWishes.length === 0;
  wishesHint.hidden = publicWishes.length < 2;
  if (!publicWishes.length) {
    wishMessage.textContent = "";
    wishAuthor.textContent = "";
    wishAuthor.hidden = true;
    wishesStatus.textContent = "Ucapan yang dikongsi dengan izin akan dipaparkan di sini.";
    return;
  }
  wishesStatus.textContent = "";
  activeWishIndex = 0;
  showWish(0);
}

function showWish(index) {
  if (index < 0 || index >= publicWishes.length) {
    return;
  }

  activeWishIndex = index;
  const wish = publicWishes[index];
  wishMessage.textContent = wish.message;
  wishAuthor.textContent = wish.name.trim().slice(0, 120);
  wishAuthor.hidden = !wish.name.trim();
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    wishCopy.animate(
      [
        { opacity: 0.35, transform: "translateY(4px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      { duration: 240, easing: "ease-out" }
    );
  }
  Array.from(wishesDots.children).forEach((dot, dotIndex) => {
    if (dotIndex === activeWishIndex) {
      dot.setAttribute("aria-current", "true");
    } else {
      dot.removeAttribute("aria-current");
    }
  });
}

wishesTrack.addEventListener("touchstart", (event) => {
  if (event.touches.length === 1) {
    const touch = event.touches[0];
    wishTouchStart = { x: touch.clientX, y: touch.clientY };
  } else {
    wishTouchStart = null;
  }
}, { passive: true });
wishesTrack.addEventListener("touchend", (event) => {
  if (!wishTouchStart) {
    return;
  }
  const start = wishTouchStart;
  wishTouchStart = null;
  if (!event.changedTouches.length) {
    return;
  }
  const touch = event.changedTouches[0];
  const deltaX = touch.clientX - start.x;
  const deltaY = touch.clientY - start.y;
  if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
    showWish(activeWishIndex + (deltaX < 0 ? 1 : -1));
  }
}, { passive: true });
wishesTrack.addEventListener("touchcancel", () => {
  wishTouchStart = null;
}, { passive: true });
wishesTrack.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    showWish(activeWishIndex + (event.key === "ArrowRight" ? 1 : -1));
  }
});

function loadPublicWishes() {
  if (!rsvpWebAppUrl) {
    wishesStatus.textContent = "Ucapan belum dapat dimuatkan buat masa ini.";
    return;
  }

  const requestId = ++wishesRequestSequence;
  const callbackName = "rsvpWishesCallback" + requestId;
  const script = document.createElement("script");
  let completed = false;
  let timeoutId;
  const separator = rsvpWebAppUrl.includes("?") ? "&" : "?";
  script.src = rsvpWebAppUrl + separator +
    "action=wishes&callback=" + encodeURIComponent(callbackName) +
    "&_=" + Date.now();

  function finishRequest() {
    if (completed) {
      return;
    }
    completed = true;
    clearTimeout(timeoutId);
    script.remove();
    delete window[callbackName];
  }

  function showLoadError() {
    if (completed) {
      return;
    }
    finishRequest();
    if (requestId === wishesRequestSequence) {
      wishesStatus.textContent = "Ucapan belum dapat dimuatkan buat masa ini.";
      console.error("The public wishes could not be loaded.");
    }
  }

  window[callbackName] = (result) => {
    finishRequest();
    if (requestId !== wishesRequestSequence) {
      return;
    }
    if (!result || result.error || !Array.isArray(result.wishes)) {
      wishesStatus.textContent = "Ucapan belum dapat dimuatkan buat masa ini.";
      console.error("The public wishes response was invalid.", result && result.error);
      return;
    }
    renderPublicWishes(result.wishes);
  };
  script.onerror = showLoadError;
  script.onload = () => window.setTimeout(showLoadError, 0);
  timeoutId = window.setTimeout(showLoadError, 15000);
  document.head.append(script);
}

function openDialog(dialog) {
  dialog.classList.remove("is-closing");
  dialog.showModal();
}

function closeDialog(dialog) {
  if (!dialog.open || dialog.classList.contains("is-closing")) {
    return;
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    dialog.close();
    return;
  }
  dialog.classList.add("is-closing");
  window.setTimeout(() => {
    if (dialog.open) {
      dialog.close();
    }
  }, 220);
}

function setupAnimatedDialog(dialog, closeButton) {
  closeButton.addEventListener("click", () => closeDialog(dialog));
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDialog(dialog);
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeDialog(dialog);
    }
  });
  dialog.addEventListener("close", () => {
    dialog.classList.remove("is-closing");
  });
}

setupAnimatedDialog(contactDialog, contactDialogClose);

contactButton.addEventListener("click", () => {
  openDialog(contactDialog);
});

openInvitationButton.addEventListener("click", (event) => {
  event.preventDefault();
  if (invitationOpening) {
    return;
  }
  invitationOpening = true;
  playSealCue();
  startBackgroundMusic();
  openInvitationButton.setAttribute("aria-disabled", "true");
  invitationGate.classList.add("is-opening");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const openingDelay = reducedMotion ? 0 : 1600;

  window.setTimeout(() => {
    invitationGate.hidden = true;
    invitationContent.hidden = false;
    invitationContent.setAttribute("aria-hidden", "false");
    invitationContent.classList.add("is-open");
    startPageFlagWave();
    startCoverArtwork();
    document.body.classList.remove("gate-closed");
    invitationTitle.setAttribute("tabindex", "-1");
    invitationTitle.focus({ preventScroll: true });
  }, openingDelay);
});

function setFormStatus(message, state) {
  statusMessage.textContent = message;
  statusMessage.dataset.state = state || "success";
}

function localizeSubmissionMessage(message) {
  const translations = {
    "Please enter your name and a valid phone number.": "Sila masukkan nama dan nombor telefon yang sah.",
    "Please choose whether you can attend.": "Sila pilih sama ada anda akan hadir.",
    "Please choose a guest count between 1 and 4.": "Bilangan tetamu mestilah antara 1 hingga 4 orang."
  };
  const saveError = message.match(/^We couldn’t save your reply just now\. Please try again or contact the couple with reference (.+)\.$/);
  if (saveError) {
    return "Maaf, jawapan anda tidak dapat disimpan buat masa ini. Sila cuba lagi atau maklumkan kepada pasangan dengan kod rujukan " + saveError[1] + ".";
  }
  return translations[message] || message;
}

function updateAttendanceFields() {
  const attending = form.querySelector('input[name="attending"]:checked');
  const accepted = attending && attending.value === "yes";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  clearTimeout(followupHideTimeout);
  followupFields.forEach((field) => {
    field.disabled = !accepted;
  });

  if (accepted) {
    acceptanceFollowup.hidden = false;
    acceptanceFollowup.setAttribute("aria-hidden", "false");
    if (reducedMotion) {
      acceptanceFollowup.classList.add("is-visible");
    } else {
      window.requestAnimationFrame(() => {
        const currentChoice = form.querySelector('input[name="attending"]:checked');
        if (currentChoice && currentChoice.value === "yes") {
          acceptanceFollowup.classList.add("is-visible");
        }
      });
    }
    return;
  }

  acceptanceFollowup.classList.remove("is-visible");
  acceptanceFollowup.setAttribute("aria-hidden", "true");
  if (reducedMotion) {
    acceptanceFollowup.hidden = true;
  } else {
    followupHideTimeout = window.setTimeout(() => {
      if (!acceptanceFollowup.classList.contains("is-visible")) {
        acceptanceFollowup.hidden = true;
      }
    }, FOLLOWUP_TRANSITION_MS);
  }
}

form.querySelectorAll('input[name="attending"]').forEach((option) => {
  option.addEventListener("change", updateAttendanceFields);
});

form.addEventListener("submit", (event) => {
  if (!rsvpWebAppUrl) {
    event.preventDefault();
    setFormStatus("Pautan RSVP belum ditetapkan. Sila hubungi pasangan.", "error");
    return;
  }
  const randomValues = new Uint8Array(16);
  window.crypto.getRandomValues(randomValues);
  submissionIdField.value = Array.from(
    randomValues,
    (value) => value.toString(16).padStart(2, "0")
  ).join("");
  submitButton.disabled = true;
  setFormStatus("Menghantar jawapan anda…", "success");
  clearTimeout(responseTimeout);
  responseTimeout = window.setTimeout(() => {
    submitButton.disabled = false;
    setFormStatus(
      "Jawapan anda mungkin telah disimpan, tetapi belum dapat disahkan. Semak dengan pasangan sebelum menghantar semula.",
      "error"
    );
  }, 30000);
});

window.addEventListener("message", (event) => {
  const isAppsScriptOrigin = event.origin === "null" ||
    event.origin === "https://script.google.com" ||
    event.origin === "https://googleusercontent.com" ||
    event.origin.endsWith(".googleusercontent.com");
  if (!isAppsScriptOrigin ||
      !event.data ||
      event.data.type !== "rsvp-submit-result" ||
      event.data.submissionId !== submissionIdField.value ||
      !submissionIdField.value) {
    return;
  }

  clearTimeout(responseTimeout);
  submitButton.disabled = false;

  if (event.data.ok) {
    const submittedWish = messageField.value.trim();
    const wishIsPublic = publishWishCheckbox.checked;
    form.reset();
    updateAttendanceFields();
    if (wishIsPublic && submittedWish) {
      loadPublicWishes();
    }
    setFormStatus("Jawapan anda telah diterima. Terima kasih! Kami tidak sabar untuk meraikannya bersama anda.", "success");
    return;
  }

  setFormStatus(
    localizeSubmissionMessage(event.data.message || "Jawapan anda tidak dapat disimpan. Sila cuba lagi."),
    "error"
  );
});

updateAttendanceFields();
loadPublicWishes();
