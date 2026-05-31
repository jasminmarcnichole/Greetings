const websiteSettings = {
  password: "04012021",
  partnerName: "My Love",
  senderName: "Marc",
  startDate: "2021-04-01",
  autoPlayMusicAfterUnlock: true,
  secretVoiceSrc: "assets/secret-message.mp3",
  cardMessage: "Thank you for the forgiveness, the effort, and especially the unconditional love you have given.",
  backgroundPhotos: [
    "assets/photo1.jpg",
    "assets/photo2.jpg",
    "assets/photo3.jpg",
    "assets/photo4.jpg",
    "assets/photo5.jpg",
    "assets/photo6.jpg",
    "assets/photo7.jpg",
    "assets/photo8.jpg",
    "assets/photo9.jpg"
  ],
  surpriseMessages: [
    "You make my world feel calmer, softer, and more beautiful than before.",
    "Every month with you feels like another quiet miracle in my life.",
    "If love had a safe place, I think it would feel a lot like you.",
    "Thank you for being one of my favorite reasons to smile.",
    "I hope you always know how deeply appreciated you are."
  ],
  loveReasons: [
    "You make ordinary days feel meaningful.",
    "Your presence feels like peace to my heart.",
    "You make love feel gentle, safe, and real.",
    "Even silence feels warm when it is shared with you.",
    "You bring light into places I didn't know were dim.",
    "You make me grateful for the little things.",
    "You are one of the most beautiful parts of my life.",
    "Being with you feels like coming home."
  ],
  letterText: `Happy monthsary, my love.

Thank you for being one of the most beautiful parts of my life. Every little moment with you becomes something I want to remember.

I appreciate your presence, your care, your patience, and the warmth you bring into my world. This little website may be simple, but every part of it was made to remind you that you are deeply special to me.

Here's to more months, more laughter, more quiet comfort, more memories, and more love worth celebrating.`
};

const CARD_WIDTH = 900;
const CARD_HEIGHT = 600;
const DAY_IN_MS = 1000 * 60 * 60 * 24;
const MUSIC_PLAY_LABEL = "\u266B Play Music";
const MUSIC_PAUSE_LABEL = "\u266B Pause Music";
const DEFAULT_MUSIC_VOLUME = 0.5;
const BACKGROUND_MUSIC_VOLUME = 0.15;

let isPlaying = false;
let floatingPhotoInterval = null;
let heartInterval = null;
let envelopeOpened = false;
let lastFocusedElement = null;
let lastSurpriseMessage = "";
let lastLoveReason = websiteSettings.loveReasons[0];
let musicVolumeBeforeVoice = DEFAULT_MUSIC_VOLUME;
let isMusicDuckedForVoice = false;

function initWebsite() {
  setText("partnerName", websiteSettings.partnerName);
  setText("partnerNameLetter", websiteSettings.partnerName);
  setText("senderNameScript", websiteSettings.senderName);

  updateDateCounters();
  setupSecretVoice();
  drawGreetingCard();
  bindControls();
  bindGalleryFallbacks();
}

function bindControls() {
  const passwordInput = document.getElementById("passwordInput");
  const unlockBtn = document.getElementById("unlockBtn");
  const musicBtn = document.getElementById("musicBtn");
  const readLetterBtn = document.getElementById("readLetterBtn");
  const surpriseBtn = document.getElementById("surpriseBtn");
  const closeSurpriseBtn = document.getElementById("closeSurpriseBtn");
  const envelope = document.getElementById("envelope");
  const surprisePopup = document.getElementById("surprisePopup");
  const secretVoice = document.getElementById("secretVoice");

  unlockBtn.addEventListener("click", unlockWebsite);
  musicBtn.addEventListener("click", toggleMusic);
  readLetterBtn.addEventListener("click", () => scrollToSection("letterSection"));
  surpriseBtn.addEventListener("click", showSurprise);
  closeSurpriseBtn.addEventListener("click", closeSurprise);
  envelope.addEventListener("click", openEnvelope);
  envelope.addEventListener("keydown", handleEnvelopeKeydown);
  secretVoice.addEventListener("play", duckBackgroundMusicForVoice);
  secretVoice.addEventListener("pause", restoreBackgroundMusicAfterVoice);
  secretVoice.addEventListener("ended", restoreBackgroundMusicAfterVoice);

  passwordInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") unlockWebsite();
  });

  surprisePopup.addEventListener("click", (event) => {
    if (event.target === surprisePopup) closeSurprise();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && surprisePopup.style.display === "grid") {
      closeSurprise();
    }
  });

  document.querySelectorAll("[data-final-answer]").forEach((button) => {
    button.addEventListener("click", () => finalAnswer(button.dataset.finalAnswer));
  });

  document.getElementById("reasonBtn").addEventListener("click", showRandomReason);
  document.getElementById("downloadCardBtn").addEventListener("click", downloadGreetingCard);
}

function bindGalleryFallbacks() {
  document.querySelectorAll(".gallery-photo").forEach((image) => {
    image.addEventListener("error", showPhotoPlaceholder, { once: true });
  });
}

function setupSecretVoice() {
  const wrapper = document.getElementById("voiceMessage");
  const audio = document.getElementById("secretVoice");
  const note = document.getElementById("voiceNote");

  if (!wrapper || !audio || !note || !websiteSettings.secretVoiceSrc) return;

  wrapper.hidden = false;
  audio.hidden = true;
  audio.src = websiteSettings.secretVoiceSrc;
  note.textContent = `Add your recording as ${websiteSettings.secretVoiceSrc}.`;

  audio.addEventListener("loadedmetadata", () => {
    audio.hidden = false;
    note.textContent = "Play my voice message for you.";
  });

  audio.addEventListener("error", () => {
    audio.hidden = true;
    note.textContent = `Add your recording as ${websiteSettings.secretVoiceSrc}.`;
  });

  audio.load();
}

function setText(id, text) {
  const element = document.getElementById(id);
  if (element) element.textContent = text;
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* Unlock */
function unlockWebsite() {
  const input = document.getElementById("passwordInput").value.trim();
  const error = document.getElementById("errorMessage");

  if (input.toLowerCase() === websiteSettings.password.toLowerCase()) {
    document.getElementById("lockScreen").style.display = "none";
    document.getElementById("mainWebsite").classList.remove("hidden");
    error.textContent = "";

    drawGreetingCard();

    if (!prefersReducedMotion()) {
      startFloatingPhotos();
      startFloatingHearts();
      launchHeartBurst();
    }

    if (websiteSettings.autoPlayMusicAfterUnlock) {
      playMusicAfterUnlock();
    }
  } else {
    error.textContent = "Oops, wrong password. Try again. \u2764";
  }
}

/* Counters */
function parseLocalDate(dateString) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) return new Date();

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();

  return new Date(year, month, Math.min(day, lastDayOfMonth));
}

function getMonthlyDate(year, month, day) {
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, lastDayOfMonth));
}

function calculateMonthsTogether(startDate) {
  const start = parseLocalDate(startDate);
  const today = new Date();

  let months = (today.getFullYear() - start.getFullYear()) * 12 + (today.getMonth() - start.getMonth());
  const milestoneThisMonth = getMonthlyDate(today.getFullYear(), today.getMonth(), start.getDate());

  if (today < milestoneThisMonth) months--;
  return Math.max(months, 0);
}

function getNextMonthsary(startDate) {
  const start = parseLocalDate(startDate);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let next = getMonthlyDate(now.getFullYear(), now.getMonth(), start.getDate());
  if (next < today) {
    next = getMonthlyDate(now.getFullYear(), now.getMonth() + 1, start.getDate());
  }

  return next;
}

function daysUntilNextMonthsary(startDate) {
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const next = getNextMonthsary(startDate);
  const nextUtc = Date.UTC(next.getFullYear(), next.getMonth(), next.getDate());

  return Math.max(0, Math.round((nextUtc - todayUtc) / DAY_IN_MS));
}

function formatDate(date) {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

function updateDateCounters() {
  const start = parseLocalDate(websiteSettings.startDate);
  const nextMonthsary = getNextMonthsary(websiteSettings.startDate);

  setText("monthsCount", calculateMonthsTogether(websiteSettings.startDate));
  setText("countdownDays", daysUntilNextMonthsary(websiteSettings.startDate));
  setText("nextMonthsaryDate", formatDate(nextMonthsary));
  setText("startDateText", `Since ${formatDate(start)}, the story has kept unfolding beautifully.`);
}

/* Scroll */
function scrollToSection(sectionId) {
  const section = document.getElementById(sectionId);
  if (!section) return;

  section.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth"
  });
}

/* Popup */
function showSurprise() {
  const message = pickRandom(websiteSettings.surpriseMessages, lastSurpriseMessage);
  const popup = document.getElementById("surprisePopup");

  lastSurpriseMessage = message;
  lastFocusedElement = document.activeElement;
  setText("surpriseText", message);

  popup.style.display = "grid";
  popup.setAttribute("aria-hidden", "false");
  document.getElementById("closeSurpriseBtn").focus();
  playSecretVoice();
}

function closeSurprise() {
  const popup = document.getElementById("surprisePopup");

  stopSecretVoice();
  popup.style.display = "none";
  popup.setAttribute("aria-hidden", "true");

  if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
    lastFocusedElement.focus();
  }
}

function stopSecretVoice() {
  const audio = document.getElementById("secretVoice");
  if (!audio) return;

  audio.pause();
  audio.currentTime = 0;
  restoreBackgroundMusicAfterVoice();
}

function playSecretVoice() {
  const audio = document.getElementById("secretVoice");
  const note = document.getElementById("voiceNote");

  if (!audio || !audio.src) return;

  audio.currentTime = 0;
  audio.play().then(() => {
    if (note) note.textContent = "Playing my voice message for you.";
  }).catch(() => {
    if (note) note.textContent = "Tap play to hear my voice message.";
  });
}

function pickRandom(items, previousItem) {
  if (!items.length) return "";
  if (items.length === 1) return items[0];

  let item = previousItem;
  while (item === previousItem) {
    item = items[Math.floor(Math.random() * items.length)];
  }

  return item;
}

/* Music */
function playMusicAfterUnlock() {
  const music = document.getElementById("bgMusic");
  const button = document.getElementById("musicBtn");
  music.volume = DEFAULT_MUSIC_VOLUME;

  music.play().then(() => {
    isPlaying = true;
    button.textContent = MUSIC_PAUSE_LABEL;
    button.removeAttribute("title");
  }).catch(() => {
    isPlaying = false;
    button.textContent = MUSIC_PLAY_LABEL;
    button.title = "Tap to start music if the browser blocked autoplay.";
  });
}

function toggleMusic() {
  const music = document.getElementById("bgMusic");
  const button = document.getElementById("musicBtn");

  if (!isPlaying) {
    music.volume = isMusicDuckedForVoice ? BACKGROUND_MUSIC_VOLUME : DEFAULT_MUSIC_VOLUME;
    music.play().then(() => {
      isPlaying = true;
      button.textContent = MUSIC_PAUSE_LABEL;
      button.removeAttribute("title");
    }).catch(() => {
      isPlaying = false;
      button.textContent = MUSIC_PLAY_LABEL;
      button.title = "Music could not start. Check assets/music.mp3.";
    });
  } else {
    music.pause();
    isPlaying = false;
    button.textContent = MUSIC_PLAY_LABEL;
  }
}

function duckBackgroundMusicForVoice() {
  const music = document.getElementById("bgMusic");

  if (!music || music.paused) return;

  if (!isMusicDuckedForVoice) {
    musicVolumeBeforeVoice = music.volume;
  }

  music.volume = Math.min(musicVolumeBeforeVoice, BACKGROUND_MUSIC_VOLUME);
  isMusicDuckedForVoice = true;
}

function restoreBackgroundMusicAfterVoice() {
  const music = document.getElementById("bgMusic");

  if (!music || !isMusicDuckedForVoice) return;

  music.volume = musicVolumeBeforeVoice;
  isMusicDuckedForVoice = false;
}

/* Floating photos */
function createFloatingPhoto() {
  const layer = document.getElementById("floatingPhotoLayer");
  if (!layer || !websiteSettings.backgroundPhotos.length || prefersReducedMotion()) return;

  const img = document.createElement("img");
  const src = websiteSettings.backgroundPhotos[Math.floor(Math.random() * websiteSettings.backgroundPhotos.length)];

  img.src = src;
  img.classList.add("floating-photo");
  if (Math.random() > 0.5) img.classList.add("circle");
  img.alt = "";
  img.setAttribute("aria-hidden", "true");

  const size = Math.floor(Math.random() * 80) + 100;
  const duration = Math.random() * 10 + 14;
  const left = Math.random() * 100;
  const drift = Math.floor(Math.random() * 180) - 90;

  img.style.width = `${size}px`;
  img.style.height = `${Math.floor(size * 1.25)}px`;
  img.style.left = `${left}vw`;
  img.style.animationDuration = `${duration}s`;
  img.style.setProperty("--drift", `${drift}px`);

  img.onerror = () => img.remove();

  layer.appendChild(img);
  setTimeout(() => img.remove(), duration * 1000);
}

function startFloatingPhotos() {
  if (floatingPhotoInterval || prefersReducedMotion()) return;

  createFloatingPhoto();
  setTimeout(createFloatingPhoto, 1200);
  setTimeout(createFloatingPhoto, 2400);
  setTimeout(createFloatingPhoto, 3600);
  floatingPhotoInterval = setInterval(createFloatingPhoto, 3000);
}

/* Floating hearts */
function createFloatingHeart() {
  const layer = document.getElementById("heartLayer");
  if (!layer || prefersReducedMotion()) return;

  const heart = document.createElement("div");
  heart.className = "floating-heart";
  heart.textContent = Math.random() > 0.4 ? "\u2764" : "\u2726";
  heart.setAttribute("aria-hidden", "true");

  heart.style.left = `${Math.random() * 100}vw`;
  heart.style.bottom = "-40px";
  heart.style.fontSize = `${Math.random() * 18 + 12}px`;
  heart.style.animationDuration = `${Math.random() * 5 + 6}s`;

  layer.appendChild(heart);
  setTimeout(() => heart.remove(), 12000);
}

function startFloatingHearts() {
  if (heartInterval || prefersReducedMotion()) return;
  heartInterval = setInterval(createFloatingHeart, 900);
}

/* Burst */
function launchHeartBurst() {
  const layer = document.getElementById("burstLayer");
  if (!layer || prefersReducedMotion()) return;

  const centerX = window.innerWidth / 2;
  const centerY = window.innerHeight / 2;
  const symbols = ["\u2764", "\u2726", "\u2764", "\u274B", "\u2764"];

  for (let i = 0; i < 36; i++) {
    const piece = document.createElement("div");
    piece.className = "burst-piece";
    piece.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    piece.setAttribute("aria-hidden", "true");
    piece.style.left = `${centerX}px`;
    piece.style.top = `${centerY}px`;

    const angle = (Math.PI * 2 * i) / 36;
    const distance = 130 + Math.random() * 170;
    piece.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
    piece.style.setProperty("--y", `${Math.sin(angle) * distance}px`);

    layer.appendChild(piece);
    setTimeout(() => piece.remove(), 1700);
  }
}

/* Envelope and letter */
function handleEnvelopeKeydown(event) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    openEnvelope();
  }
}

function openEnvelope() {
  if (envelopeOpened) return;
  envelopeOpened = true;

  const envelope = document.getElementById("envelope");
  envelope.classList.add("open");
  envelope.setAttribute("aria-disabled", "true");

  setTimeout(() => {
    document.getElementById("letterContainer").classList.remove("hidden");
    typeLetter();
  }, prefersReducedMotion() ? 0 : 700);
}

function typeLetter() {
  const textElement = document.getElementById("typewriterText");
  const signature = document.getElementById("letterSignature");
  const text = websiteSettings.letterText;

  textElement.textContent = "";

  if (prefersReducedMotion()) {
    textElement.textContent = text;
    signature.classList.remove("hidden");
    return;
  }

  let index = 0;

  function typeNext() {
    if (index < text.length) {
      textElement.textContent += text[index];
      index++;
      setTimeout(typeNext, 24);
    } else {
      signature.classList.remove("hidden");
    }
  }

  typeNext();
}

/* Reasons */
function showRandomReason() {
  const reason = pickRandom(websiteSettings.loveReasons, lastLoveReason);
  lastLoveReason = reason;
  setText("reasonDisplay", reason);
}

/* Final response */
function finalAnswer(choice) {
  const response = document.getElementById("finalResponse");
  response.classList.remove("hidden");

  if (choice === "yes") {
    response.textContent = "Yay. Thank you for saying yes. I would love more quiet days, more laughter, and more beautiful memories with you. \uD83D\uDC96";
  } else {
    response.textContent = "Always sounds like the sweetest answer. Thank you for choosing this love and everything beautiful we are still becoming. \u2764\uFE0F";
  }

  response.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "center"
  });
}

/* Gallery */
function showPhotoPlaceholder(event) {
  const image = event.currentTarget;
  const placeholder = image.nextElementSibling;

  image.style.display = "none";
  if (placeholder) placeholder.style.display = "grid";
}

/* Canvas */
function drawGreetingCard() {
  const canvas = document.getElementById("greetingCanvas");
  if (!canvas) return;

  const scale = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  canvas.width = CARD_WIDTH * scale;
  canvas.height = CARD_HEIGHT * scale;

  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const bg = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  bg.addColorStop(0, "#171114");
  bg.addColorStop(1, "#2a1c20");

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const glow = ctx.createRadialGradient(210, 130, 30, 210, 130, 280);
  glow.addColorStop(0, "rgba(255, 180, 198, 0.16)");
  glow.addColorStop(1, "rgba(255, 180, 198, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  ctx.fillStyle = "rgba(255,255,255,0.06)";
  roundRect(ctx, 85, 80, 730, 440, 32, true);

  ctx.textAlign = "center";
  ctx.fillStyle = "#eec78a";
  ctx.font = "bold 20px serif";
  ctx.fillText("HAPPY MONTHSARY", 450, 145);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 54px serif";
  ctx.fillText(websiteSettings.partnerName, 450, 215);

  ctx.fillStyle = "#d9c9c5";
  ctx.font = "24px sans-serif";
  wrapText(ctx, websiteSettings.cardMessage, 450, 285, 560, 34);

  ctx.fillStyle = "#ffb4c6";
  ctx.font = "italic 28px serif";
  ctx.fillText("With love,", 450, 410);

  ctx.fillStyle = "#ffffff";
  ctx.font = "38px cursive";
  ctx.fillText(websiteSettings.senderName, 450, 455);
}

function roundRect(ctx, x, y, width, height, radius, fill) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  if (fill) ctx.fill();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";

  for (let n = 0; n < words.length; n++) {
    const testLine = `${line}${words[n]} `;
    const metrics = ctx.measureText(testLine);

    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, y);
      line = `${words[n]} `;
      y += lineHeight;
    } else {
      line = testLine;
    }
  }

  ctx.fillText(line.trim(), x, y);
}

function downloadGreetingCard() {
  drawGreetingCard();

  const canvas = document.getElementById("greetingCanvas");
  const link = document.createElement("a");
  link.download = "cinematic-monthsary-card.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}

initWebsite();
