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
const responseFrame = document.querySelector('iframe[name="rsvp-response"]');
const acceptanceFollowup = document.querySelector("#acceptance-followup");
const guestCount = document.querySelector("#guest-count");
const followupFields = acceptanceFollowup.querySelectorAll("select, textarea");
const FOLLOWUP_TRANSITION_MS = 600;
let responseTimeout;
let followupHideTimeout;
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
let eventArtworkStarted = false;
let eventArtworkPrepared = false;
let eventArtworkLoadPending = false;
let eventArtworkStartPending = false;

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
  if (prefersReducedMotion || !detailsArtwork) {
    return;
  }
  const svgRoot = getDetailsSvgRoot();
  if (!svgRoot) {
    waitForDetailsArtworkLoad();
    return;
  }
  if (mobileArtworkMotionEnabled) {
    svgRoot.classList.add("mobile-motion");
  }
  svgRoot.classList.add("motion-ready");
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
  if (mobileArtworkMotionEnabled) {
    svgRoot.classList.add("mobile-motion");
  }
  svgRoot.classList.add("motion-ready", "is-open");
  detailsArtworkStarted = true;
}

function getEventSvgRoot() {
  const svgDocument = eventArtwork && eventArtwork.contentDocument;
  const svgRoot = svgDocument && svgDocument.documentElement;
  return svgRoot && svgRoot.id === "Event" ? svgRoot : null;
}

function getEventFadeItems(svgRoot) {
  return Array.from(svgRoot.children).filter((item) =>
    !["defs", "title", "desc", "metadata"].includes(item.localName)
  );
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
  if (!desktopArtworkAnimationsEnabled || eventArtworkPrepared || !eventArtwork) {
    return;
  }
  const svgRoot = getEventSvgRoot();
  if (!svgRoot) {
    waitForEventArtworkLoad();
    return;
  }
  getEventFadeItems(svgRoot).forEach((item) => {
    item.style.opacity = "0";
  });
  eventArtworkPrepared = true;
}

function startEventArtwork() {
  if (!desktopArtworkAnimationsEnabled) {
    eventArtworkStarted = true;
    return;
  }
  if (eventArtworkStarted || !eventArtwork) {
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
  getEventFadeItems(svgRoot).forEach((item, index) => {
    item.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 500, delay: index * 180, easing: "ease-out", fill: "forwards" }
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
    }, { threshold: 0.35 });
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
  backgroundMusic.crossOrigin = "anonymous";
  backgroundMusic.src = backgroundMusicUrl;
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

function setContactNumber(index, contact) {
  const label = document.querySelector("#contact-label-" + index);
  const placeholder = document.querySelector("#contact-placeholder-" + index);
  const link = document.querySelector("#contact-number-" + index);
  const phone = contact && String(contact.phone || "").trim();

  if (contact && contact.label) {
    label.textContent = contact.label;
  }
  if (!phone) {
    return;
  }

  const tel = phone.replace(/[^\d+]/g, "");
  link.href = "tel:" + tel;
  link.textContent = phone;
  link.hidden = false;
  placeholder.hidden = true;
}

(window.RSVP_CONTACTS || []).slice(0, 2).forEach((contact, index) => {
  setContactNumber(index + 1, contact);
});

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
    "Please enter your name and a valid email address.": "Sila masukkan nama dan alamat e-mel yang sah.",
    "Please choose whether you can attend.": "Sila pilih sama ada anda akan hadir.",
    "Please choose a guest count between 1 and 8.": "Bilangan tetamu mestilah antara 1 hingga 8 orang."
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
  submitButton.disabled = true;
  setFormStatus("Menghantar jawapan anda…", "success");
  clearTimeout(responseTimeout);
  responseTimeout = window.setTimeout(() => {
    submitButton.disabled = false;
    setFormStatus("Jawapan anda belum dapat disahkan. Sila cuba lagi.", "error");
  }, 30000);
});

window.addEventListener("message", (event) => {
  if (event.source !== responseFrame.contentWindow ||
      !event.data ||
      event.data.type !== "rsvp-submit-result") {
    return;
  }

  clearTimeout(responseTimeout);
  submitButton.disabled = false;

  if (event.data.ok) {
    form.reset();
    updateAttendanceFields();
    setFormStatus("Jawapan anda telah diterima. Terima kasih! Kami tidak sabar untuk meraikannya bersama anda.", "success");
    return;
  }

  setFormStatus(
    localizeSubmissionMessage(event.data.message || "Jawapan anda tidak dapat disimpan. Sila cuba lagi."),
    "error"
  );
});

updateAttendanceFields();
