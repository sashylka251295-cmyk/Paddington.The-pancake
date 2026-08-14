const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

const state = {
  sound: true,
  word: 0,
  wordOrder: [],
  solved: 0,
  wordLocked: false,
  selectedClue: null,
  chestSolved: 0,
  deck: [],
  currentChallenge: null,
  answerRevealed: false,
  boxMatch: null,
  memoryOrder: [],
  memoryRevealed: 0,
  memoryComplete: false
};

const words = [
  ['rmrowbn', 'Mr Brown', 'Rodion'],
  ['palpe', 'apple', 'Nastya'], ['goman', 'mango', 'Nastya'], ['gpaer', 'grape', 'Nastya'],
  ['aerp', 'pear', 'Nastya'], ['wmteloarln', 'watermelon', 'Nastya'],
  ['psono', 'spoon', 'Alisa'], ['tals', 'salt', 'Alisa'], ['lufor', 'flour', 'Alisa'],
  ['abre', 'bear', 'Alisa'], ['ewrat', 'water', 'Alisa'], ['rhaice', 'chair', 'Alisa']
];

const boxes = [
  {title: 'Cozy Morning', asset: 'assets/boxes/cozy-morning.png', items: ['alarm clock', 'blanket', 'mug', 'book', 'slippers'], prompts: ['What time do you wake up?', 'What makes you excited in the morning?']},
  {title: 'Kitchen Trouble', asset: 'assets/boxes/kitchen-trouble.png', items: ['stove', 'bowl', 'flour', 'frying pan', 'spoon'], prompts: ['What can Paddington cook on the stove?', 'Which kitchen thing would you take?']},
  {title: 'Sweet Breakfast', asset: 'assets/boxes/sweet-breakfast.png', items: ['strawberry', 'blueberry', 'cottage cheese pancakes', 'honey'], prompts: ['Which topping would you choose?', 'What do you like to eat cottage cheese pancakes with?']},
  {title: 'Letter & Adventure', asset: 'assets/boxes/letter-adventure.png', items: ['paper', 'envelope', 'pen', 'suitcase', 'map'], prompts: ['Who would you like to write a letter to?', 'What would you write about?']},
  {title: 'Bear Care', asset: 'assets/boxes/bear-care.png', items: ['coat', 'hat', 'marmalade', 'blanket', 'brush'], prompts: ['How can you look after a bear?', 'Which thing does Paddington need most?']},
  {title: 'Wild Card', asset: 'assets/boxes/wild-card.png', items: ['tiny telescope', 'striped scarf', 'mystery key', 'old camera', 'red notebook'], prompts: ['Choose only one thing.', 'Why do you want it?', 'What could Paddington do with it?']}
];

const challenges = [
  {sentence: 'I ___ at seven o’clock every morning.', answer: 'wake up'},
  {sentence: 'We are very ___ about our class trip.', answer: 'excited'},
  {sentence: 'Dad cooks soup on the ___.', answer: 'stove'},
  {sentence: 'We need some ___ to make pancakes.', answer: 'flour'},
  {sentence: 'Paddington puts the ___ on the stove.', answer: 'frying pan'},
  {sentence: 'Mix everything with a wooden ___.', answer: 'spoon'},
  {sentence: 'I put a red ___ on my pancakes.', answer: 'strawberry'},
  {sentence: 'A ___ is small, round and blue.', answer: 'blueberry'},
  {sentence: 'We ate ___ for breakfast.', answer: 'cottage cheese pancakes'},
  {sentence: 'The pancakes taste sweet with ___.', answer: 'honey'},
  {sentence: 'I want to ___ to my friend in London.', answer: 'write a letter'},
  {sentence: 'Paddington packs his clothes in a ___.', answer: 'suitcase'},
  {sentence: 'The Brown family know how to ___.', answer: 'look after a bear'},
  {sentence: 'Paddington’s favourite sandwich has ___ in it.', answer: 'marmalade'},
  {sentence: 'He looks at the stars through a tiny ___.', answer: 'telescope'},
  {sentence: 'We take adventure pictures with an old ___.', answer: 'camera'}
];

const clues = [
  {id: 'pan', label: 'frying pan', image: 'assets/clues/frying-pan.png'},
  {id: 'pigeon', label: 'pigeon', image: 'assets/clues/pigeon.png'},
  {id: 'fork', label: 'fork', image: 'assets/clues/fork.png'},
  {id: 'pot', label: 'pot', image: 'assets/clues/pot.png'}
];

let audioCtx;
function tone(kind = 'click') {
  if (!state.sound) return;
  audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
  const t = audioCtx.currentTime;
  const oscillator = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const sound = {click: [340, .055, 'triangle'], correct: [620, .18, 'sine'], wrong: [135, .2, 'sawtooth'], open: [220, .35, 'triangle'], unlock: [440, .8, 'sine']}[kind];
  oscillator.type = sound[2];
  oscillator.frequency.setValueAtTime(sound[0], t);
  if (kind === 'correct') oscillator.frequency.exponentialRampToValueAtTime(920, t + .18);
  if (kind === 'unlock') oscillator.frequency.exponentialRampToValueAtTime(1050, t + .75);
  if (kind === 'wrong') oscillator.frequency.exponentialRampToValueAtTime(85, t + .2);
  gain.gain.setValueAtTime(.0001, t);
  gain.gain.exponentialRampToValueAtTime(.14, t + .015);
  gain.gain.exponentialRampToValueAtTime(.0001, t + sound[1]);
  oscillator.connect(gain).connect(audioCtx.destination);
  oscillator.start(t);
  oscillator.stop(t + sound[1] + .03);
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function toast(message) {
  const element = $('#toast');
  element.textContent = message;
  element.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove('show'), 2400);
}

function showScreen(id) {
  if (id === 'chest' && !state.memoryComplete) {
    id = 'remember';
    setTimeout(() => toast('First remember and reveal all four clues.'), 100);
  }
  $$('.screen').forEach(screen => screen.classList.toggle('active', screen.id === id));
  $('.back-btn').hidden = id === 'academy';
  window.scrollTo({top: 0, behavior: 'smooth'});
  tone();
  if (id === 'chest' && !$('#chest-clues').children.length) renderChestClues();
}

$$('[data-open]').forEach(button => button.addEventListener('click', () => showScreen(button.dataset.open)));
$$('[data-locked]').forEach(button => button.addEventListener('click', () => {tone('wrong'); toast('The final surprise is locked until a later lesson!');}));
$('.back-btn').addEventListener('click', () => showScreen('academy'));
$('.clue-shortcut').addEventListener('click', () => showScreen('remember'));
$('.sound-toggle').addEventListener('click', event => {
  state.sound = !state.sound;
  event.currentTarget.setAttribute('aria-pressed', state.sound);
  event.currentTarget.innerHTML = `<span class="sound-icon">${state.sound ? '◖))' : '◖×'}</span> Sound ${state.sound ? 'On' : 'Off'}`;
  if (state.sound) tone();
});

function normalize(value) {
  return value.toLowerCase().replace(/[^a-z]/g, '');
}

function updateKeys() {
  $$('.key').forEach((key, index) => key.classList.toggle('lit', index < Math.floor(state.solved / 3)));
}

function currentWord() {
  return words[state.wordOrder[state.word]];
}

function shuffleWordOrder() {
  state.wordOrder = shuffle(words.map((_, index) => index));
}

function renderWord() {
  state.wordLocked = false;
  const [scramble] = currentWord();
  $('#word-number').textContent = `Word ${state.word + 1} of ${words.length}`;
  $('#word-score').textContent = `${state.solved} solved`;
  $('#scramble').textContent = scramble.toUpperCase().split('').join(' ');
  $('#word-answer').value = '';
  $('#word-feedback').className = 'feedback';
  $('#word-feedback').textContent = 'Take a careful look at the letters.';
  $('#creator-stage').hidden = true;
  $('#creator-answer').hidden = true;
  $('#next-word').hidden = true;
  $('#reveal-creator').hidden = false;
  $('.word-workbench').classList.remove('creator-mode');
  updateKeys();
  $('#word-answer').focus();
}

function beginCreatorGuess(answer, creator, wasCorrect) {
  state.wordLocked = true;
  if (wasCorrect) {
    state.solved = Math.min(words.length, state.solved + 1);
    $('#word-feedback').className = 'feedback success';
    $('#word-feedback').textContent = `Correct — ${answer}!`;
    tone('correct');
  } else {
    $('#word-answer').value = answer;
    $('#word-feedback').className = 'feedback';
    $('#word-feedback').textContent = `The secret word is ${answer}.`;
    tone('click');
  }
  $('#word-score').textContent = `${state.solved} solved`;
  updateKeys();
  $('#creator-stage').hidden = false;
  $('#creator-stage').dataset.creator = creator;
  $('.word-workbench').classList.add('creator-mode');
  $('#creator-stage').scrollIntoView({behavior: 'smooth', block: 'nearest'});
}

$('#check-word').addEventListener('click', () => {
  if (state.wordLocked) return;
  const [, answer, creator] = currentWord();
  if (normalize($('#word-answer').value) === normalize(answer)) {
    beginCreatorGuess(answer, creator, true);
  } else {
    $('#word-feedback').className = 'feedback error';
    $('#word-feedback').textContent = 'Not quite. Try moving the letters again!';
    tone('wrong');
  }
});
$('#word-answer').addEventListener('keydown', event => {if (event.key === 'Enter') $('#check-word').click();});
$('#reveal-word').addEventListener('click', () => {
  if (state.wordLocked) return;
  const [, answer, creator] = currentWord();
  beginCreatorGuess(answer, creator, false);
});
$('#reveal-creator').addEventListener('click', () => {
  $('#creator-answer').textContent = `Created by ${$('#creator-stage').dataset.creator}`;
  $('#creator-answer').hidden = false;
  $('#reveal-creator').hidden = true;
  $('#next-word').hidden = false;
  tone('open');
});
$('#next-word').addEventListener('click', () => {
  state.word = (state.word + 1) % words.length;
  if (state.word === 0) {
    shuffleWordOrder();
    toast('All secret words have been reshuffled!');
  }
  renderWord();
});

$('#box-grid').innerHTML = boxes.map((box, index) => `<button class="mystery-box" data-box="${index}"><span class="sprite"></span><h3>Box ${index + 1}</h3><p>${box.title}</p></button>`).join('');
$$('.mystery-box').forEach(button => button.addEventListener('click', () => openBox(+button.dataset.box)));

function openBox(index) {
  const box = boxes[index];
  const positions = [['0%', '0%'], ['50%', '0%'], ['100%', '0%'], ['0%', '100%'], ['50%', '100%']];
  state.boxMatch = {index, selected: null, matched: new Set()};
  $(`.mystery-box[data-box="${index}"]`).classList.add('opened');
  $('#modal-title').textContent = box.title;
  $('#modal-pictures').innerHTML = box.items.map((item, itemIndex) => `<button class="picture-card" data-item="${itemIndex}" aria-label="Mystery picture ${itemIndex + 1}" style="background-image:url('${box.asset}');background-position:${positions[itemIndex][0]} ${positions[itemIndex][1]}"></button>`).join('');
  $('#modal-items').className = 'item-list match-words';
  $('#modal-items').innerHTML = shuffle(box.items.map((item, itemIndex) => ({item, itemIndex}))).map(entry => `<button data-item="${entry.itemIndex}">${entry.item}</button>`).join('');
  $('#match-status').className = 'match-status';
  $('#match-status').textContent = `0 of ${box.items.length} pairs matched`;
  $('#modal-prompts').hidden = true;
  $('#modal-prompts').className = 'prompt-list';
  $('#modal-prompts').innerHTML = box.prompts.map(prompt => `<p>${prompt}</p>`).join('');
  $$('.picture-card', $('#modal-pictures')).forEach(card => card.addEventListener('click', () => selectPicture(card)));
  $$('#modal-items button').forEach(word => word.addEventListener('click', () => matchWord(word)));
  $('#box-modal').hidden = false;
  tone('open');
}

function selectPicture(card) {
  if (card.classList.contains('matched')) return;
  $$('.picture-card').forEach(item => item.classList.remove('selected'));
  card.classList.add('selected');
  state.boxMatch.selected = +card.dataset.item;
  $('#match-status').textContent = 'Picture selected. Now choose its word.';
  tone();
}

function matchWord(wordButton) {
  if (state.boxMatch.selected === null) {
    $('#match-status').textContent = 'Choose a picture first.';
    tone('wrong');
    return;
  }
  const wordIndex = +wordButton.dataset.item;
  if (wordIndex !== state.boxMatch.selected) {
    wordButton.classList.remove('wrong');
    void wordButton.offsetWidth;
    wordButton.classList.add('wrong');
    $('#match-status').textContent = 'That word belongs to a different picture. Try again!';
    tone('wrong');
    return;
  }
  const picture = $(`.picture-card[data-item="${wordIndex}"]`);
  picture.classList.remove('selected');
  picture.classList.add('matched');
  wordButton.classList.add('matched');
  state.boxMatch.matched.add(wordIndex);
  state.boxMatch.selected = null;
  const total = boxes[state.boxMatch.index].items.length;
  $('#match-status').textContent = `${state.boxMatch.matched.size} of ${total} pairs matched`;
  tone('correct');
  if (state.boxMatch.matched.size === total) {
    $('#match-status').className = 'match-status success';
    $('#match-status').textContent = 'Excellent matching! The speaking questions are unlocked.';
    $('#modal-prompts').hidden = false;
    $('#modal-prompts').classList.add('unlocked');
  }
}

function closeModal() {
  $('#box-modal').hidden = true;
  state.boxMatch = null;
  tone();
}
$('.modal-close').addEventListener('click', closeModal);
$('#box-modal').addEventListener('click', event => {if (event.target.id === 'box-modal') closeModal();});
document.addEventListener('keydown', event => {if (event.key === 'Escape' && !$('#box-modal').hidden) closeModal();});

function resetDeck() {
  state.deck = shuffle(challenges.map((_, index) => index));
  state.currentChallenge = null;
  state.answerRevealed = false;
}

function drawChallenge() {
  if (!state.deck.length) {
    resetDeck();
    toast('The fill-in-the-gap deck has been reshuffled!');
  }
  state.currentChallenge = state.deck.pop();
  state.answerRevealed = false;
  const challenge = challenges[state.currentChallenge];
  const sentence = challenge.sentence.replace('___', '<span class="gap-line">________</span>');
  const card = $('#challenge-card');
  card.classList.remove('deal');
  void card.offsetWidth;
  card.classList.add('deal', 'ready-to-reveal');
  card.innerHTML = `<span class="small">Fill in the gap</span><p class="gap-sentence">${sentence}</p><span class="reveal-tip">Teacher: click this card to reveal the answer</span>`;
  $('#deck-count').textContent = `${state.deck.length} card${state.deck.length === 1 ? '' : 's'} left in the deck`;
  tone('open');
}

function revealChallengeAnswer() {
  if (state.currentChallenge === null || state.answerRevealed) return;
  state.answerRevealed = true;
  $('#challenge-card').classList.remove('ready-to-reveal');
  $('#challenge-card').insertAdjacentHTML('beforeend', `<span class="answer-reveal">Answer: ${challenges[state.currentChallenge].answer}</span>`);
  $('.reveal-tip')?.remove();
  tone('correct');
}

$('#draw-card').addEventListener('click', drawChallenge);
$('#challenge-card').addEventListener('click', revealChallengeAnswer);
$('#challenge-card').addEventListener('keydown', event => {if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); revealChallengeAnswer();}});

function clueImage(clue) {
  return `<img src="${clue.image}" alt="${clue.label}">`;
}

function clueCard(clue) {
  return `<button class="clue-card" data-clue="${clue.id}">${clueImage(clue)}<span>${clue.label}</span></button>`;
}

function renderMemory() {
  state.memoryOrder = shuffle(clues);
  state.memoryRevealed = 0;
  state.memoryComplete = false;
  $('#memory-clues').innerHTML = state.memoryOrder.map((_, index) => `<div class="memory-slot" data-memory-slot="${index}" aria-label="Hidden clue ${index + 1}"></div>`).join('');
  $('#reveal-clues').hidden = false;
  $('#reveal-clues').textContent = 'Teacher: Reveal One Correct Clue';
  $('#go-to-chest').hidden = true;
}

$('#reveal-clues').addEventListener('click', () => {
  if (state.memoryRevealed >= clues.length) return;
  const slot = $(`[data-memory-slot="${state.memoryRevealed}"]`);
  const clue = state.memoryOrder[state.memoryRevealed];
  slot.innerHTML = `${clueImage(clue)}<span>${clue.label}</span>`;
  slot.classList.add('revealed');
  slot.setAttribute('aria-label', clue.label);
  state.memoryRevealed++;
  tone('correct');
  if (state.memoryRevealed === clues.length) {
    state.memoryComplete = true;
    $('#reveal-clues').hidden = true;
    $('#go-to-chest').hidden = false;
    toast('All four clues remembered — now put them in order!');
  } else {
    $('#reveal-clues').textContent = `Teacher: Reveal Clue ${state.memoryRevealed + 1}`;
  }
});
$('#go-to-chest').addEventListener('click', () => showScreen('chest'));

function renderChestClues() {
  $('#chest-clues').innerHTML = shuffle(clues).map(clueCard).join('');
  $$('.clue-card', $('#chest-clues')).forEach(card => card.addEventListener('click', () => {
    if (card.classList.contains('placed')) return;
    $$('.clue-card', $('#chest-clues')).forEach(item => item.classList.remove('selected'));
    card.classList.add('selected');
    state.selectedClue = card.dataset.clue;
    $('#chest-hint').textContent = `${card.textContent.trim()} selected. Now choose a slot.`;
    tone();
  }));
}

$$('#lock-slots button').forEach(slot => slot.addEventListener('click', () => {
  if (slot.dataset.filled) return;
  if (!state.selectedClue) {
    toast('Choose a clue first.');
    tone('wrong');
    return;
  }
  const expected = clues[+slot.dataset.slot].id;
  if (state.selectedClue !== expected) {
    slot.classList.remove('shake');
    void slot.offsetWidth;
    slot.classList.add('shake');
    $('#chest-hint').textContent = 'That clue does not belong in this slot. Try another!';
    tone('wrong');
    return;
  }
  const source = $(`.clue-card[data-clue="${state.selectedClue}"]`, $('#chest-clues'));
  slot.innerHTML = source.querySelector('img').outerHTML;
  slot.dataset.filled = 'true';
  source.classList.add('placed');
  source.classList.remove('selected');
  state.selectedClue = null;
  state.chestSolved++;
  $('#chest-hint').textContent = 'Correct! The lock is beginning to glow.';
  tone('correct');
  if (state.chestSolved === 4) setTimeout(unlockChest, 450);
}));

function unlockChest() {
  $('#big-chest').classList.add('unlocked');
  $('#big-chest').setAttribute('aria-label', 'Open wooden chest with a closed jewelry box inside');
  $('#unlock-reveal').hidden = false;
  $('#lock-slots').hidden = true;
  $('#chest-clues').hidden = true;
  $('#chest-hint').textContent = 'The chest is open — the small mystery box stays closed until next time.';
  tone('unlock');
}

function resetChest() {
  state.selectedClue = null;
  state.chestSolved = 0;
  $('#big-chest').classList.remove('unlocked');
  $('#big-chest').setAttribute('aria-label', 'Locked wooden chest');
  $('#unlock-reveal').hidden = true;
  $('#lock-slots').hidden = false;
  $('#chest-clues').hidden = false;
  $$('#lock-slots button').forEach((slot, index) => {
    slot.innerHTML = `<span>${index + 1}</span>`;
    delete slot.dataset.filled;
    slot.classList.remove('shake');
  });
  $('#chest-clues').innerHTML = '';
  $('#chest-hint').textContent = 'Choose one of the four clues.';
}

function resetAllProgress() {
  if (!window.confirm('Start every level again and clear all progress?')) return;
  state.word = 0;
  shuffleWordOrder();
  state.solved = 0;
  state.wordLocked = false;
  $$('.mystery-box').forEach(box => box.classList.remove('opened'));
  $('#box-modal').hidden = true;
  resetDeck();
  $('#challenge-card').className = 'challenge-card';
  $('#challenge-card').innerHTML = '<span class="small">Ready?</span><h3>Your next sentence is waiting…</h3><p>Tap the deck to begin.</p>';
  $('#deck-count').textContent = `${challenges.length} cards in the deck`;
  renderMemory();
  resetChest();
  renderWord();
  showScreen('academy');
  toast('All levels have been reset. Ready for a new adventure!');
}

$('.reset-all').addEventListener('click', resetAllProgress);

resetDeck();
shuffleWordOrder();
renderWord();
renderMemory();
$('#deck-count').textContent = `${challenges.length} cards in the deck`;

const previewScreen = new URLSearchParams(location.search).get('screen');
if (previewScreen && $(`#${previewScreen}.screen`)) {
  if (previewScreen === 'chest') {
    state.memoryComplete = true;
    renderChestClues();
  }
  $$('.screen').forEach(screen => screen.classList.toggle('active', screen.id === previewScreen));
  $('.back-btn').hidden = previewScreen === 'academy';
}
