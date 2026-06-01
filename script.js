const folderInput = document.getElementById("folderInput");
const audioPlayer = document.getElementById("audioPlayer");
const playlist = document.getElementById("playlist");
const emptyState = document.getElementById("emptyState");
const trackCount = document.getElementById("trackCount");
const nowPlayingTitle = document.getElementById("nowPlayingTitle");
const nowPlayingMeta = document.getElementById("nowPlayingMeta");
const timeLabel = document.getElementById("timeLabel");
const progressTrack = document.getElementById("progressTrack");
const progressFill = document.getElementById("progressFill");
const progressThumb = document.getElementById("progressThumb");
const volumeSlider = document.getElementById("volumeSlider");
const playBtn = document.getElementById("playBtn");
const pauseBtn = document.getElementById("pauseBtn");
const stopBtn = document.getElementById("stopBtn");
const nextBtn = document.getElementById("nextBtn");
const prevBtn = document.getElementById("prevBtn");

const supportedExtensions = new Set(["mp3", "wav", "ogg", "oga", "m4a", "aac", "flac", "webm"]);

let tracks = [];
let currentIndex = -1;
let objectUrls = [];

function cleanTrackName(fileName) {
  return fileName.replace(/\.[^/.]+$/, "");
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }

  const totalSeconds = Math.floor(seconds);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const remainingSeconds = String(totalSeconds % 60).padStart(2, "0");

  return `${minutes}:${remainingSeconds}`;
}

function revokeObjectUrls() {
  objectUrls.forEach((url) => URL.revokeObjectURL(url));
  objectUrls = [];
}

function setTimeDisplay() {
  const current = formatTime(audioPlayer.currentTime);
  const duration = formatTime(audioPlayer.duration);
  timeLabel.textContent = `${current} / ${duration}`;
}

function setProgress(percent) {
  const safePercent = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
  progressFill.style.width = `${safePercent}%`;
  progressThumb.style.left = `${safePercent}%`;
  progressTrack.setAttribute("aria-valuenow", String(Math.round(safePercent)));
}

function updatePlaylistHighlight() {
  document.querySelectorAll(".playlist-item").forEach((item) => {
    item.classList.toggle("is-active", Number(item.dataset.index) === currentIndex);
  });
}

function updateNowPlaying() {
  if (currentIndex < 0 || !tracks[currentIndex]) {
    nowPlayingTitle.textContent = "Nenhuma faixa selecionada";
    nowPlayingMeta.textContent = "Escolhe uma pasta para começar.";
    setTimeDisplay();
    setProgress(0);
    updatePlaylistHighlight();
    return;
  }

  const currentTrack = tracks[currentIndex];
  nowPlayingTitle.textContent = currentTrack.displayName;
  nowPlayingMeta.textContent = `${currentIndex + 1} de ${tracks.length} · ${currentTrack.file.type || "tipo de áudio desconhecido"}`;
  updatePlaylistHighlight();
}

function loadTrack(index, shouldPlay = true) {
  if (!tracks[index]) {
    return;
  }

  currentIndex = index;
  audioPlayer.src = tracks[index].url;
  audioPlayer.load();
  updateNowPlaying();

  if (shouldPlay) {
    audioPlayer.play().catch(() => {
      // A reprodução pode exigir interação explícita em alguns navegadores.
    });
  }
}

function stopPlayback() {
  audioPlayer.pause();
  audioPlayer.currentTime = 0;
  setProgress(0);
  setTimeDisplay();
}

function nextTrack() {
  if (!tracks.length) {
    return;
  }

  const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % tracks.length;
  loadTrack(nextIndex, true);
}

function previousTrack() {
  if (!tracks.length) {
    return;
  }

  const previousIndex = currentIndex <= 0 ? tracks.length - 1 : currentIndex - 1;
  loadTrack(previousIndex, true);
}

function renderPlaylist() {
  playlist.innerHTML = "";

  if (!tracks.length) {
    playlist.classList.add("hidden");
    emptyState.classList.remove("hidden");
    trackCount.textContent = "0 faixas";
    updateNowPlaying();
    return;
  }

  playlist.classList.remove("hidden");
  emptyState.classList.add("hidden");
  trackCount.textContent = `${tracks.length} faixa${tracks.length === 1 ? "" : "s"}`;

  tracks.forEach((track, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "playlist-item";
    button.dataset.index = String(index);
    button.innerHTML = `
      <span class="track-index">${String(index + 1).padStart(2, "0")}</span>
      <span class="track-name flex-1 text-left">${track.displayName}</span>
      <span class="track-duration">${track.file.type || "audio"}</span>
    `;
    button.addEventListener("click", () => loadTrack(index, true));
    playlist.appendChild(button);
  });

  updateNowPlaying();
}

function handleFolderSelection(files) {
  revokeObjectUrls();

  const audioFiles = Array.from(files)
    .filter((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase() || "";
      return supportedExtensions.has(extension);
    })
    .sort((left, right) => left.name.localeCompare(right.name, "pt", { sensitivity: "base" }));

  tracks = audioFiles.map((file) => {
    const url = URL.createObjectURL(file);
    objectUrls.push(url);
    return {
      file,
      url,
      displayName: cleanTrackName(file.name),
    };
  });

  currentIndex = tracks.length ? 0 : -1;
  renderPlaylist();

  if (tracks.length) {
    loadTrack(0, false);
    audioPlayer.currentTime = 0;
    setTimeDisplay();
    setProgress(0);
  } else {
    audioPlayer.removeAttribute("src");
    audioPlayer.load();
    setTimeDisplay();
    setProgress(0);
  }

  folderInput.value = "";
}

folderInput.addEventListener("change", (event) => {
  handleFolderSelection(event.target.files || []);
});

playBtn.addEventListener("click", () => {
  if (!tracks.length) {
    return;
  }

  if (currentIndex < 0) {
    loadTrack(0, true);
    return;
  }

  audioPlayer.play().catch(() => {});
});

pauseBtn.addEventListener("click", () => {
  audioPlayer.pause();
});

stopBtn.addEventListener("click", stopPlayback);
nextBtn.addEventListener("click", nextTrack);
prevBtn.addEventListener("click", previousTrack);

volumeSlider.addEventListener("input", (event) => {
  audioPlayer.volume = Number(event.target.value);
});

progressTrack.addEventListener("click", (event) => {
  if (!Number.isFinite(audioPlayer.duration) || audioPlayer.duration <= 0) {
    return;
  }

  const rect = progressTrack.getBoundingClientRect();
  const ratio = (event.clientX - rect.left) / rect.width;
  audioPlayer.currentTime = Math.min(audioPlayer.duration, Math.max(0, ratio * audioPlayer.duration));
});

audioPlayer.addEventListener("loadedmetadata", () => {
  setTimeDisplay();
  setProgress(0);
});

audioPlayer.addEventListener("timeupdate", () => {
  if (!Number.isFinite(audioPlayer.duration) || audioPlayer.duration <= 0) {
    return;
  }

  const percent = (audioPlayer.currentTime / audioPlayer.duration) * 100;
  setProgress(percent);
  setTimeDisplay();
});

audioPlayer.addEventListener("ended", () => {
  if (!tracks.length) {
    return;
  }

  nextTrack();
});

audioPlayer.addEventListener("play", () => {
  updateNowPlaying();
});

audioPlayer.addEventListener("pause", () => {
  updateNowPlaying();
});

window.addEventListener("beforeunload", revokeObjectUrls);

volumeSlider.dispatchEvent(new Event("input"));
renderPlaylist();
