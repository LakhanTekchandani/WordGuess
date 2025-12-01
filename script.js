/* Word Guessing Game — Animated Gradient + Loading + Login + Game
   - Loading screen shows for 3s with progress
   - Then shows sign-in overlay (or auto-login)
   - After login, main app shows with gradient blurred behind cards
*/

(() => {
  // ---------- Elements ----------
  const bgGradient = document.getElementById('bgGradient');
  const loadingScreen = document.getElementById('loadingScreen');
  const loginOverlay = document.getElementById('loginOverlay');
  const loginForm = document.getElementById('loginForm');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const loginError = document.getElementById('loginError');
  const guestBtn = document.getElementById('guestBtn');

  const app = document.getElementById('app');
  const userInfo = document.getElementById('userInfo');
  const greeting = document.getElementById('greeting');
  const logoutBtn = document.getElementById('logoutBtn');

  const attemptsLeftEl = document.getElementById('attemptsLeft');
  const wrongCountEl = document.getElementById('wrongCount');
  const progressPercentEl = document.getElementById('progressPercent');
  const progressBar = document.getElementById('progressBar');

  const wrongLettersEl = document.getElementById('wrongLetters');
  const wordDisplay = document.getElementById('wordDisplay');
  const message = document.getElementById('message');

  const hintBtn = document.getElementById('hintBtn');
  const newGameBtn = document.getElementById('newGameBtn');
  const keyboardEl = document.getElementById('keyboard');

  const resultModal = document.getElementById('resultModal');
  const resultText = document.getElementById('resultText');
  const playAgainBtn = document.getElementById('playAgainBtn');
  const closeResultBtn = document.getElementById('closeResultBtn');

  const uppercaseToggle = document.getElementById('uppercaseToggle');
  const showKeyboardToggle = document.getElementById('showKeyboardToggle');

  // ---------- Game Data ----------
  const WORDS = [
    'cricket', 'batting', 'innings', 'bowling', 'boundary',
    'fitness', 'stamina', 'rhythm', 'technique', 'practice',
    'strategy', 'momentum', 'focus', 'motivation', 'discipline',
    'selection', 'condition', 'reaction', 'timing', 'footwork',
    'delivery', 'concentration', 'fielding', 'captain', 'partnership'
  ];
  const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');

  // ---------- State ----------
  let attemptsLeft = 8;
  let wrongLetters = [];
  let correctSet = new Set();
  let currentWord = '';
  let revealed = [];
  let username = '';
  let isUppercase = false;

  // ---------- Utilities ----------
  function sanitizeName(name){
    return String(name || '').trim().slice(0,20);
  }

  function chooseRandomWord(){
    const idx = Math.floor(Math.random() * WORDS.length);
    return WORDS[idx];
  }

  // ---------- Loading flow ----------
  function showLoadingThenInit(){
    // show loading (already visible). Run 3s then reveal login or app
    // progress animation driven by CSS; we still wait 3s then fade
    setTimeout(() => {
      // fade out loading nicely
      loadingScreen.style.transition = 'opacity 450ms ease';
      loadingScreen.style.opacity = '0';
      setTimeout(() => {
        loadingScreen.classList.add('hidden');
        loadingScreen.style.opacity = '';
        // after loading, try auto-login
        if (!tryAutoLogin()) {
          showLogin();
        } else {
          // auto-logged in: show app
          showApp();
        }
      }, 480);
    }, 3000); // 3 seconds as requested
  }

  // ---------- Login ----------
  function tryAutoLogin(){
    const saved = localStorage.getItem('wgg_user');
    if (saved){
      try {
        const obj = JSON.parse(saved);
        if (obj && obj.username){
          username = sanitizeName(obj.username);
          return true;
        }
      } catch(e){}
    }
    return false;
  }

  function showLogin(){
    loginOverlay.classList.remove('hidden');
    loginOverlay.style.opacity = '0';
    loginOverlay.style.transition = 'opacity 350ms ease';
    requestAnimationFrame(()=> loginOverlay.style.opacity = '1');
    userInfo.style.display = 'none';
    app.classList.add('hidden');
  }

  function finishLogin(){
    loginOverlay.style.opacity = '0';
    setTimeout(()=> loginOverlay.classList.add('hidden'), 360);
    greeting.textContent = `Hi, ${username || 'Player'}`;
    userInfo.style.display = 'flex';
    showApp();
  }

  loginForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    loginError.textContent = '';
    const u = sanitizeName(usernameInput.value);
    const p = String(passwordInput.value || '').trim();
    if (!u) { loginError.textContent = 'Please enter a username.'; usernameInput.focus(); return; }
    if (p.length < 4) { loginError.textContent = 'Password must be 4+ chars.'; passwordInput.focus(); return; }
    username = u;
    localStorage.setItem('wgg_user', JSON.stringify({ username }));
    finishLogin();
  });

  guestBtn.addEventListener('click', () => {
    username = 'Guest';
    localStorage.setItem('wgg_user', JSON.stringify({ username }));
    finishLogin();
  });

  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('wgg_user');
    username = '';
    app.classList.add('hidden');
    // show login overlay again
    showLogin();
  });

  // ---------- Show App ----------
  function showApp(){
    app.classList.remove('hidden');
    app.style.opacity = '0';
    app.style.transform = 'translateY(6px)';
    app.style.transition = 'opacity 380ms ease, transform 380ms ease';
    requestAnimationFrame(()=> { app.style.opacity = '1'; app.style.transform = 'translateY(0)'; });
    // start the game
    startNewWord();
  }

  // ---------- Keyboard rendering ----------
  function renderKeyboard(){
    keyboardEl.innerHTML = '';
    if (!showKeyboardToggle.checked) {
      keyboardEl.setAttribute('aria-hidden', 'true');
      return;
    }
    keyboardEl.setAttribute('aria-hidden', 'false');
    ALPHABET.forEach(letter => {
      const btn = document.createElement('button');
      btn.className = 'key';
      btn.textContent = isUppercase ? letter.toUpperCase() : letter;
      btn.dataset.letter = letter;
      btn.type = 'button';
      btn.addEventListener('click', () => handleGuess(letter));
      keyboardEl.appendChild(btn);
    });
    updateKeyStates();
  }

  function updateKeyStates(){
    const keys = keyboardEl.querySelectorAll('.key');
    keys.forEach(k => {
      const letter = k.dataset.letter;
      if (wrongLetters.includes(letter) || correctSet.has(letter)) {
        k.classList.add('disabled');
      } else {
        k.classList.remove('disabled');
      }
    });
  }

  // ---------- Game logic ----------
  function startNewWord(){
    attemptsLeft = 8;
    wrongLetters = [];
    correctSet.clear();
    currentWord = chooseRandomWord().toLowerCase();
    revealed = Array.from(currentWord).map(ch => ch === ' ' ? true : false);
    attemptsLeftEl.textContent = attemptsLeft;
    wrongCountEl.textContent = wrongLetters.length;
    progressPercentEl.textContent = '0%';
    progressBar.style.width = '0%';
    message.textContent = '';
    renderWordDisplay();
    renderKeyboard();
  }

  function renderWordDisplay(){
    wordDisplay.innerHTML = '';
    for (let i = 0; i < currentWord.length; i++){
      const ch = currentWord[i];
      const span = document.createElement('div');
      span.className = 'letter';
      if (!revealed[i]){
        span.classList.add('hidden');
        span.textContent = isUppercase ? ch.toUpperCase() : ch;
        span.setAttribute('aria-hidden', 'true');
      } else {
        span.classList.remove('hidden');
        span.textContent = (ch === ' ') ? ' ' : (isUppercase ? ch.toUpperCase() : ch);
      }
      wordDisplay.appendChild(span);
    }
    updateProgress();
  }

  function updateProgress(){
    const total = currentWord.replace(/\s/g, '').length;
    const revealedCount = revealed.reduce((s, v, idx) => {
      if (v && currentWord[idx] !== ' ') return s+1;
      return s;
    }, 0);
    const percent = total === 0 ? 0 : Math.round((revealedCount/total)*100);
    progressPercentEl.textContent = `${percent}%`;
    progressBar.style.width = `${percent}%`;
  }

  function handleGuess(letter){
    if (!letter || typeof letter !== 'string') return;
    letter = letter.toLowerCase();
    if (wrongLetters.includes(letter) || correctSet.has(letter)) {
      message.textContent = `You've already tried "${ letter }".`;
      setTimeout(()=> message.textContent = '', 1200);
      updateKeyStates();
      return;
    }

    let found = false;
    for (let i = 0; i < currentWord.length; i++){
      if (currentWord[i] === letter){
        revealed[i] = true;
        found = true;
        correctSet.add(letter);
      }
    }

    if (!found){
      wrongLetters.push(letter);
      attemptsLeft--;
    }

    attemptsLeftEl.textContent = attemptsLeft;
    wrongCountEl.textContent = wrongLetters.length;
    wrongLettersEl.innerHTML = '';
    wrongLetters.forEach(l => {
      const chip = document.createElement('div');
      chip.className = 'chip';
      chip.textContent = isUppercase ? l.toUpperCase() : l;
      wrongLettersEl.appendChild(chip);
    });

    renderWordDisplay();
    updateKeyStates();
    checkGameState();
  }

  function checkGameState(){
    const allRevealed = revealed.every((v, idx) => v || currentWord[idx] === ' ');
    if (allRevealed){
      showResult(true);
      return;
    }
    if (attemptsLeft <= 0){
      showResult(false);
      return;
    }
  }

  // ---------- Hint ----------
  hintBtn.addEventListener('click', () => {
    if (attemptsLeft <= 1){
      message.textContent = 'Not enough attempts to use hint.';
      setTimeout(()=> message.textContent = '', 1400);
      return;
    }
    const candidates = [];
    for (let i = 0; i < revealed.length; i++){
      if (!revealed[i] && currentWord[i] !== ' ') candidates.push(i);
    }
    if (candidates.length === 0) return;
    const idx = candidates[Math.floor(Math.random() * candidates.length)];
    const letter = currentWord[idx];
    for (let i = 0; i < currentWord.length; i++){
      if (currentWord[i] === letter) revealed[i] = true;
    }
    attemptsLeft--;
    correctSet.add(letter);
    attemptsLeftEl.textContent = attemptsLeft;
    message.textContent = `Hint revealed "${ isUppercase ? letter.toUpperCase() : letter }" (1 attempt lost)`;
    setTimeout(()=> message.textContent = '', 1600);
    renderWordDisplay();
    updateKeyStates();
    checkGameState();
  });

  // ---------- New Game ----------
  newGameBtn.addEventListener('click', () => startNewWord());

  // ---------- Result modal ----------
  function showResult(won){
    resultModal.classList.remove('hidden');
    const revealWord = isUppercase ? currentWord.toUpperCase() : currentWord;
    if (won){
      resultText.textContent = `You won! The word was "${revealWord}". Great job, ${username || 'Player'}!`;
    } else {
      resultText.textContent = `You lost. The word was "${revealWord}". Try another one.`;
    }
  }
  playAgainBtn.addEventListener('click', () => {
    resultModal.classList.add('hidden');
    startNewWord();
  });
  closeResultBtn.addEventListener('click', () => {
    resultModal.classList.add('hidden');
  });

  // ---------- Physical keyboard support ----------
  window.addEventListener('keydown', (e) => {
    if (!app.classList.contains('hidden')) {
      if (/^[a-zA-Z]$/.test(e.key)){
        handleGuess(e.key.toLowerCase());
      } else if (e.key === 'Enter' && resultModal.classList.contains('hidden') === false){
        // when modal visible, Enter = play again
        playAgainBtn.click();
      }
    }
  });

  // ---------- Toggles ----------
  uppercaseToggle.addEventListener('change', (e) => {
    isUppercase = !!e.target.checked;
    renderWordDisplay();
    renderKeyboard();
  });
  showKeyboardToggle.addEventListener('change', (e) => renderKeyboard());

  // ---------- Init ----------
  (function init(){
    // hide app and login initially; loading will run
    app.classList.add('hidden');
    loginOverlay.classList.add('hidden');
    // start loading then show login/app
    showLoadingThenInit();
  })();

})();
