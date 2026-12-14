const invitationGate = document.querySelector("#invitation-gate");
const openInvitationButton = document.querySelector("#open-invitation");
const invitationContent = document.querySelector("#invitation-content");
const backgroundMusic = document.querySelector("#background-music");
const musicToggle = document.querySelector("#music-toggle");
const musicTab = document.querySelector("#music-tab");
const contactTab = document.querySelector("#contact-tab");
const locationTab = document.querySelector("#location-tab");
const backgroundMusicUrl = backgroundMusic.dataset.src;
const rsvpTitle = document.querySelector("#rsvp-title");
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
const FOLLOWUP_TRANSITION_MS = 800;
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

if (!invitationGate.hidden) {
  document.body.classList.add("gate-closed");
}

if (!backgroundMusicUrl) {
  musicToggle.disabled = true;
  musicToggle.title = "Pautan muzik latar belum disediakan.";
  musicTab.disabled = true;
  musicTab.title = "Pautan muzik latar belum disediakan.";
}

function configureNavigationLink(link, url, missingTitle) {
  if (url) {
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.classList.remove("is-unavailable");
    link.removeAttribute("aria-disabled");
    link.removeAttribute("title");
    link.removeAttribute("tabindex");
    return;
  }
  link.setAttribute("aria-disabled", "true");
  link.setAttribute("tabindex", "-1");
  link.title = missingTitle;
  link.addEventListener("click", (event) => event.preventDefault());
}

configureNavigationLink(
  contactTab,
  window.RSVP_CONTACT_URL || "",
  "Pautan WhatsApp belum ditetapkan dalam config.js."
);
configureNavigationLink(
  locationTab,
  window.RSVP_LOCATION_URL || "",
  "Pautan lokasi belum ditetapkan dalam config.js."
);

function updateMusicToggle() {
  musicToggle.textContent = musicEnabled ? "♫ Muzik dimainkan" : "♫ Muzik ditutup";
  musicTab.setAttribute("aria-pressed", String(musicEnabled));
  musicTab.setAttribute("aria-label", musicEnabled ? "Matikan muzik" : "Hidupkan muzik");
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

musicTab.addEventListener("click", () => {
  if (musicEnabled) {
    stopBackgroundMusic();
  } else {
    startBackgroundMusic();
  }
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
    document.body.classList.remove("gate-closed");
    rsvpTitle.setAttribute("tabindex", "-1");
    rsvpTitle.focus({ preventScroll: true });
    rsvpTitle.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start"
    });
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
