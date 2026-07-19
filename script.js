// ---- Element references ----
const form = document.getElementById('Search-form');
const input = document.getElementById('word-input');
const errorMessage = document.getElementById('error-message');
const resultsSection = document.getElementById('results');
const wordTitle = document.getElementById('word-title');
const phonetic = document.getElementById('phonetic');
const meaningsDiv = document.getElementById('meanings');
const playAudioBtn = document.getElementById('play-audio');
const saveWordBtn = document.getElementById('save-word');
const savedList = document.getElementById('saved-list');

const API_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en/';

let currentWord = null;   // the word currently displayed
let currentAudio = null;  // audio URL for the current word

// ---- Saved words persistence ----
function getSavedWords() {
  const saved = localStorage.getItem('wordly-saved-words');
  return saved ? JSON.parse(saved) : [];
}

function setSavedWords(words) {
  localStorage.setItem('wordly-saved-words', JSON.stringify(words));
}

function renderSavedWords() {
  const words = getSavedWords();
  savedList.innerHTML = '';

  if (words.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No words saved yet.';
    li.classList.add('empty-message');
    savedList.appendChild(li);
    return;
  }

  words.forEach((word) => {
    const li = document.createElement('li');

    const wordSpan = document.createElement('span');
    wordSpan.textContent = word;
    wordSpan.classList.add('saved-word-text');
    wordSpan.addEventListener('click', () => {
      input.value = word;
      lookupWord(word);
    });

    const removeBtn = document.createElement('button');
    removeBtn.textContent = 'Remove';
    removeBtn.classList.add('remove-btn');
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeSavedWord(word);
    });

    li.appendChild(wordSpan);
    li.appendChild(removeBtn);
    savedList.appendChild(li);
  });
}

function addSavedWord(word) {
  const words = getSavedWords();
  const normalized = word.toLowerCase();
  if (!words.includes(normalized)) {
    words.push(normalized);
    setSavedWords(words);
    renderSavedWords();
  }
}

function removeSavedWord(word) {
  const words = getSavedWords().filter((w) => w !== word.toLowerCase());
  setSavedWords(words);
  renderSavedWords();
  updateSaveButtonState();
}

function updateSaveButtonState() {
  if (!currentWord) return;
  const words = getSavedWords();
  const isSaved = words.includes(currentWord.toLowerCase());
  saveWordBtn.textContent = isSaved ? 'Saved ✓' : 'Save';
  saveWordBtn.classList.toggle('is-saved', isSaved);
}

// ---- UI helpers ----
function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('hidden');
  resultsSection.classList.add('hidden');
}

function clearError() {
  errorMessage.textContent = '';
  errorMessage.classList.add('hidden');
}

function showLoading() {
  clearError();
  resultsSection.classList.add('hidden');
  errorMessage.textContent = 'Searching...';
  errorMessage.classList.remove('hidden');
}

// ---- Rendering results ----
function renderResults(entry) {
  currentWord = entry.word;
  currentAudio = null;

  wordTitle.textContent = entry.word;

  // Phonetic text (fall back through phonetics array if top-level is missing)
  let phoneticText = entry.phonetic || '';
  if (!phoneticText && Array.isArray(entry.phonetics)) {
    const withText = entry.phonetics.find((p) => p.text);
    if (withText) phoneticText = withText.text;
  }
  phonetic.textContent = phoneticText;

  // Audio (first entry that has one)
  if (Array.isArray(entry.phonetics)) {
    const withAudio = entry.phonetics.find((p) => p.audio);
    if (withAudio && withAudio.audio) {
      currentAudio = withAudio.audio;
    }
  }
  playAudioBtn.classList.toggle('hidden', !currentAudio);

  // Meanings
  meaningsDiv.innerHTML = '';
  (entry.meanings || []).forEach((meaning) => {
    const block = document.createElement('div');
    block.classList.add('meaning-block');

    const pos = document.createElement('h3');
    pos.textContent = meaning.partOfSpeech;
    block.appendChild(pos);

    const list = document.createElement('ol');
    (meaning.definitions || []).slice(0, 5).forEach((def) => {
      const li = document.createElement('li');

      const defText = document.createElement('p');
      defText.textContent = def.definition;
      li.appendChild(defText);

      if (def.example) {
        const example = document.createElement('p');
        example.classList.add('example');
        example.textContent = `"${def.example}"`;
        li.appendChild(example);
      }

      list.appendChild(li);
    });

    block.appendChild(list);
    meaningsDiv.appendChild(block);
  });

  clearError();
  resultsSection.classList.remove('hidden');
  updateSaveButtonState();
}

// ---- API lookup ----
async function lookupWord(word) {
  const trimmed = word.trim();
  if (!trimmed) return;

  showLoading();

  try {
    const response = await fetch(API_URL + encodeURIComponent(trimmed));

    if (!response.ok) {
      if (response.status === 404) {
        showError(`No definitions found for "${trimmed}". Check the spelling and try again.`);
      } else {
        showError('Something went wrong while fetching that word. Please try again.');
      }
      return;
    }

    const data = await response.json();
    renderResults(data[0]);
  } catch (err) {
    showError('Network error — check your connection and try again.');
  }
}

// ---- Event listeners ----
form.addEventListener('submit', (e) => {
  e.preventDefault();
  lookupWord(input.value);
});

playAudioBtn.addEventListener('click', () => {
  if (currentAudio) {
    const audio = new Audio(currentAudio);
    audio.play();
  }
});

saveWordBtn.addEventListener('click', () => {
  if (!currentWord) return;
  const words = getSavedWords();
  if (words.includes(currentWord.toLowerCase())) {
    removeSavedWord(currentWord);
  } else {
    addSavedWord(currentWord);
  }
  updateSaveButtonState();
});

// ---- Init ----
renderSavedWords();