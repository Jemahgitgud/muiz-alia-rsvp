const invitationGate = document.querySelector("#invitation-gate");
const openInvitationButton = document.querySelector("#open-invitation");
const invitationContent = document.querySelector("#invitation-content");
const backgroundMusic = document.querySelector("#background-music");
const musicToggle = document.querySelector("#music-toggle");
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
  musicToggle.title = "Add a guest-accessible audio URL in Code.gs to enable background music.";
}

function updateMusicToggle() {
  musicToggle.textContent = musicEnabled ? "♫ Music on" : "♫ Music off";
  musicToggle.setAttribute("aria-pressed", String(musicEnabled));
  musicToggle.setAttribute(
    "aria-label",
    musicEnabled ? "Turn background music off" : "Turn background music on"
  );
}

function getAudioContext() {
  if (!AudioContextConstructor) {
    musicToggle.disabled = true;
    musicToggle.title = "Audio playback is not supported by this browser.";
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
    musicToggle.textContent = "♫ Try again";
    musicToggle.setAttribute("aria-label", "Background music could not start. Tap to try again.");
    musicToggle.title = "Playback error: " + (error && error.message ? error.message : String(error));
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
    setFormStatus("Set the Apps Script web app URL in config.js before submitting.", "error");
    return;
  }
  submitButton.disabled = true;
  setFormStatus("Sending your reply…", "success");
  clearTimeout(responseTimeout);
  responseTimeout = window.setTimeout(() => {
    submitButton.disabled = false;
    setFormStatus("We couldn’t confirm your reply. Please try again.", "error");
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
    setFormStatus("Your reply is in — thank you! We can’t wait to celebrate with you.", "success");
    return;
  }

  setFormStatus(event.data.message || "We couldn’t save your reply. Please try again.", "error");
});

updateAttendanceFields();
