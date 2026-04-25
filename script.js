import { words as INITIAL_WORDS } from './data.js';

const $time = document.querySelector('#timer');
const $paragraph = document.querySelector('#text');
const $input = document.querySelector('input');
const $gameArea = document.querySelector('#game-area');
const $results = document.querySelector('#results');
const $wpm = document.querySelector('#results-wpm');
const $accuracy = document.querySelector('#results-accuracy');
const $resultsTime = document.querySelector('#results-time');
const $reloadBtn = document.querySelector('#reloadBtn');
const $themeToggle = document.querySelector('#theme-toggle');
const $themeText = document.querySelector('#theme-text');
const $historyList = document.querySelector('#history-list');
const $noHistory = document.querySelector('#no-history');
const $toggleChartBtn = document.querySelector('#toggleChartBtn');
const $clearHistoryBtn = document.querySelector('#clearHistoryBtn');
const $historyChart = document.querySelector('#history-chart');
const $chartSvg = document.querySelector('#chart-svg');
const $chartTooltip = document.querySelector('#chart-tooltip');
const $modeBtns = document.querySelectorAll('[data-mode]');
const $timeModeBtns = document.querySelectorAll('[data-time-mode]');

const INITIAL_TIME = 30;
const HISTORY_KEY = 'typing_history';
const THEME_KEY = 'typing_theme';
const CHARS_PER_WORD = 5;

let words = [];
let currentTime = INITIAL_TIME;
let timerInterval = null;
let startTime = null;
let elapsedTime = 0;
let gameStarted = false;
let gameEnded = false;
let correctChars = 0;
let totalChars = 0;

let settings = {
    practiceMode: 'words',
    timeMode: 'countdown',
    theme: 'light'
};

loadSettings();
initGame();
initEvents();
renderHistory();

function loadSettings() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme) {
        settings.theme = savedTheme;
    }
    applyTheme(settings.theme);
    updateThemeButton();
}

function saveSettings() {
    localStorage.setItem(THEME_KEY, settings.theme);
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    settings.theme = theme;
    saveSettings();
}

function toggleTheme() {
    const newTheme = settings.theme === 'light' ? 'dark' : 'light';
    applyTheme(newTheme);
    updateThemeButton();
}

function updateThemeButton() {
    if (settings.theme === 'light') {
        $themeToggle.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
            <span id="theme-text">Dark</span>
        `;
    } else {
        $themeToggle.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
            <span id="theme-text">Light</span>
        `;
    }
}

function getPracticeWords(mode) {
    switch (mode) {
        case 'word':
            const singleWord = INITIAL_WORDS[Math.floor(Math.random() * INITIAL_WORDS.length)];
            return [singleWord];
        case 'sentence':
            return generateSentence();
        case 'words':
        default:
            return INITIAL_WORDS.toSorted(() => Math.random() - 0.5).slice(0, 40);
    }
}

function generateSentence() {
    const sentenceTemplates = [
        ['The', 'quick', 'brown', 'fox', 'jumps', 'over', 'the', 'lazy', 'dog'],
        ['I', 'love', 'to', 'learn', 'new', 'things', 'every', 'day'],
        ['Practice', 'makes', 'perfect', 'in', 'typing'],
        ['Coding', 'is', 'fun', 'and', 'challenging'],
        ['Technology', 'changes', 'the', 'world', 'around', 'us'],
        ['Reading', 'books', 'expands', 'your', 'mind'],
        ['Exercise', 'keeps', 'your', 'body', 'healthy'],
        ['Music', 'brings', 'joy', 'to', 'everyone'],
        ['Nature', 'provides', 'beauty', 'and', 'peace'],
        ['Friends', 'make', 'life', 'more', 'colorful']
    ];
    
    const template = sentenceTemplates[Math.floor(Math.random() * sentenceTemplates.length)];
    return template.slice();
}

function initGame() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    $gameArea.style.display = 'flex';
    $results.style.display = 'none';
    $results.classList.remove('show');
    $input.value = "";
    
    gameStarted = false;
    gameEnded = false;
    startTime = null;
    elapsedTime = 0;
    correctChars = 0;
    totalChars = 0;
    
    words = getPracticeWords(settings.practiceMode);
    
    if (settings.timeMode === 'countdown') {
        currentTime = INITIAL_TIME;
        $time.textContent = currentTime;
    } else {
        currentTime = 0;
        $time.textContent = formatTime(currentTime);
    }
    
    $paragraph.innerHTML = words
        .map((word, index) => {
            const letters = word.split('');
            return ` <m-word>
        ${letters.map((letter) => `<m-letter>${letter}</m-letter>`).join('')}
        </m-word>
        `;
        })
        .join('');

    const $firstWord = $paragraph.querySelector('m-word');
    if ($firstWord) {
        $firstWord.classList.add('active');
        const $firstLetter = $firstWord.querySelector('m-letter');
        if ($firstLetter) {
            $firstLetter.classList.add('active');
        }
    }
}

function formatTime(seconds) {
    if (seconds < 60) {
        return `${seconds}`;
    }
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function startTimer() {
    gameStarted = true;
    startTime = Date.now();
    
    if (settings.timeMode === 'countdown') {
        timerInterval = setInterval(() => {
            currentTime--;
            $time.textContent = currentTime;
            
            if (currentTime <= 0) {
                currentTime = 0;
                $time.textContent = currentTime;
                stopTimer();
                gameOver();
            }
        }, 1000);
    } else {
        timerInterval = setInterval(() => {
            elapsedTime = Math.floor((Date.now() - startTime) / 1000);
            $time.textContent = formatTime(elapsedTime);
        }, 1000);
    }
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    if (settings.timeMode === 'stopwatch' && startTime) {
        elapsedTime = Math.floor((Date.now() - startTime) / 1000);
    }
}

function initEvents() {
    document.addEventListener('keydown', () => {
        if (!gameEnded) {
            $input.focus();
        }
    });
    
    $input.addEventListener('keydown', onKeyDown);
    $input.addEventListener('input', onInput);
    $reloadBtn.addEventListener('click', initGame);
    
    $themeToggle.addEventListener('click', toggleTheme);
    
    $modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            $modeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            settings.practiceMode = btn.dataset.mode;
            initGame();
        });
    });
    
    $timeModeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            $timeModeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            settings.timeMode = btn.dataset.timeMode;
            initGame();
        });
    });
    
    $toggleChartBtn.addEventListener('click', toggleChart);
    $clearHistoryBtn.addEventListener('click', clearHistory);
}

function moveToNextWord($currentWord) {
    const $nextWord = $currentWord.nextElementSibling;
    
    $currentWord.classList.remove('active', 'marked');
    
    const hasMissedLetters =
        $currentWord.querySelectorAll('m-letter:not(.correct)').length > 0;
    
    if (hasMissedLetters) {
        $currentWord.classList.add('marked');
    } else {
        $currentWord.classList.add('correct');
    }
    
    if ($nextWord) {
        $nextWord.classList.add('active');
        const $nextLetter = $nextWord.querySelector('m-letter');
        if ($nextLetter) {
            $nextLetter.classList.add('active');
        }
        $input.value = '';
    } else {
        if (settings.timeMode === 'stopwatch') {
            stopTimer();
            gameOver();
        }
    }
}

function onKeyDown(event) {
    if (gameEnded) return;
    
    const $currentWord = $paragraph.querySelector('m-word.active');
    if (!$currentWord) return;
    
    const $currentLetter = $currentWord.querySelector('m-letter.active');
    const { key } = event;
    
    if (key === ' ') {
        event.preventDefault();
        moveToNextWord($currentWord);
        return;
    }
    
    if (key === 'Backspace') {
        const $previousWord = $currentWord.previousElementSibling;
        const $previousLetter = $currentLetter.previousElementSibling;
        
        if (!$previousWord && !$previousLetter) {
            event.preventDefault();
            return;
        }
        
        const $wordMarked = $paragraph.querySelector('m-word.marked');
        
        if ($wordMarked && !$previousLetter) {
            event.preventDefault();
            $previousWord.classList.remove('marked');
            $previousWord.classList.add('active');
            
            const $letterToGo = $previousWord.querySelector('m-letter:last-child');
            
            $currentLetter.classList.remove('active');
            if ($letterToGo) {
                $letterToGo.classList.add('active');
            }
            
            $input.value = [
                ...$previousWord.querySelectorAll(
                    'm-letter.correct, m-letter.incorrect'
                ),
            ]
                .map(($el) => {
                    return $el.classList.contains('correct') ? $el.innerText : '*';
                })
                .join('');
        }
    }
}

function onInput() {
    if (gameEnded) return;
    
    if (!gameStarted) {
        startTimer();
    }
    
    const $currentWord = $paragraph.querySelector('m-word.active');
    if (!$currentWord) return;
    
    const currentWord = $currentWord.innerText.trim();
    
    $input.maxLength = currentWord.length;
    
    const $allLetters = $currentWord.querySelectorAll('m-letter');
    
    $allLetters.forEach(($letter) =>
        $letter.classList.remove('correct', 'incorrect')
    );
    
    const inputValue = $input.value;
    
    inputValue.split('').forEach((char, index) => {
        const $letter = $allLetters[index];
        if (!$letter) return;
        
        const letterToCheck = currentWord[index];
        const isCorrect = char === letterToCheck;
        const letterClass = isCorrect ? 'correct' : 'incorrect';
        $letter.classList.add(letterClass);
    });
    
    const $currentLetter = $currentWord.querySelector('m-letter.active');
    if ($currentLetter) {
        $currentLetter.classList.remove('active', 'is-last');
    }
    
    const inputLength = inputValue.length;
    const $nextActiveLetter = $allLetters[inputLength];
    
    if ($nextActiveLetter) {
        $nextActiveLetter.classList.add('active');
    } else {
        const $lastLetter = $allLetters[$allLetters.length - 1];
        if ($lastLetter) {
            $lastLetter.classList.add('active', 'is-last');
        }
        
        const allCorrect = inputValue === currentWord;
        if (allCorrect) {
            moveToNextWord($currentWord);
        }
    }
}

function calculateWPM(correctCharacters, timeInSeconds) {
    if (timeInSeconds <= 0) return 0;
    const wordsTyped = correctCharacters / CHARS_PER_WORD;
    const timeInMinutes = timeInSeconds / 60;
    return wordsTyped / timeInMinutes;
}

function gameOver() {
    gameEnded = true;
    stopTimer();
    
    $gameArea.style.display = 'none';
    $results.style.display = 'flex';
    $results.classList.add('show');
    
    const correctWords = $paragraph.querySelectorAll('m-word.correct').length;
    const correctLetter = $paragraph.querySelectorAll('m-letter.correct').length;
    const incorrectLetter =
        $paragraph.querySelectorAll('m-letter.incorrect').length;
    
    const totalLetters = correctLetter + incorrectLetter;
    const accuracy = totalLetters > 0 ? (correctLetter / totalLetters) * 100 : 0;
    
    let wpm, actualTime;
    
    if (settings.timeMode === 'countdown') {
        actualTime = INITIAL_TIME;
        correctChars = correctLetter;
        totalChars = totalLetters + (correctWords > 0 ? correctWords - 1 : 0);
        wpm = calculateWPM(correctLetter + (correctWords > 0 ? correctWords - 1 : 0), actualTime);
    } else {
        actualTime = elapsedTime > 0 ? elapsedTime : 1;
        correctChars = correctLetter;
        totalChars = totalLetters + (correctWords > 0 ? correctWords - 1 : 0);
        wpm = calculateWPM(correctLetter + (correctWords > 0 ? correctWords - 1 : 0), actualTime);
    }
    
    $wpm.textContent = Math.round(wpm);
    $accuracy.textContent = `${accuracy.toFixed(2)}%`;
    $resultsTime.textContent = formatTime(settings.timeMode === 'countdown' ? INITIAL_TIME : elapsedTime);
    
    saveHistory({
        wpm: Math.round(wpm),
        accuracy: accuracy,
        time: settings.timeMode === 'countdown' ? INITIAL_TIME : elapsedTime,
        practiceMode: settings.practiceMode,
        timeMode: settings.timeMode,
        words: words.join(' '),
        timestamp: Date.now()
    });
    
    renderHistory();
}

function saveHistory(result) {
    let history = getHistory();
    history.push(result);
    
    if (history.length > 50) {
        history = history.slice(-50);
    }
    
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function getHistory() {
    const historyStr = localStorage.getItem(HISTORY_KEY);
    return historyStr ? JSON.parse(historyStr) : [];
}

function renderHistory() {
    const history = getHistory();
    
    if (history.length === 0) {
        $historyList.style.display = 'none';
        $noHistory.style.display = 'block';
        $toggleChartBtn.style.display = 'none';
        return;
    }
    
    $historyList.style.display = 'flex';
    $noHistory.style.display = 'none';
    $toggleChartBtn.style.display = 'inline-block';
    
    $historyList.innerHTML = '';
    
    const sortedHistory = [...history].reverse();
    
    sortedHistory.forEach((item, index) => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        
        const date = new Date(item.timestamp);
        const dateStr = date.toLocaleString();
        
        historyItem.innerHTML = `
            <div class="history-info">
                <div class="history-time">${dateStr}</div>
                <div class="history-stats">
                    <span class="history-stat"><strong>${item.wpm}</strong> WPM</span>
                    <span class="history-stat"><strong>${item.accuracy.toFixed(1)}%</strong></span>
                    <span class="history-stat">${formatTime(item.time)}</span>
                </div>
            </div>
            <div class="history-actions">
                <button class="history-btn" data-reuse="${sortedHistory.length - 1 - index}">Reuse</button>
                <button class="history-btn danger" data-delete="${sortedHistory.length - 1 - index}">Delete</button>
            </div>
        `;
        
        $historyList.appendChild(historyItem);
    });
    
    $historyList.querySelectorAll('[data-reuse]').forEach(btn => {
        btn.addEventListener('click', () => {
            const index = parseInt(btn.dataset.reuse);
            reuseHistoryItem(index);
        });
    });
    
    $historyList.querySelectorAll('[data-delete]').forEach(btn => {
        btn.addEventListener('click', () => {
            const index = parseInt(btn.dataset.delete);
            deleteHistoryItem(index);
        });
    });
}

function getModeLabel(mode) {
    switch (mode) {
        case 'word': return 'Single Word';
        case 'sentence': return 'Sentence';
        case 'words': return 'Words';
        default: return mode;
    }
}

function reuseHistoryItem(index) {
    const history = getHistory();
    const item = history[index];
    
    if (item && item.words) {
        words = item.words.split(' ');
        settings.practiceMode = item.practiceMode;
        settings.timeMode = item.timeMode;
        
        $modeBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === settings.practiceMode);
        });
        
        $timeModeBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.timeMode === settings.timeMode);
        });
        
        initGameWithCustomWords(words);
    }
}

function initGameWithCustomWords(customWords) {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    $gameArea.style.display = 'flex';
    $results.style.display = 'none';
    $results.classList.remove('show');
    $input.value = "";
    
    gameStarted = false;
    gameEnded = false;
    startTime = null;
    elapsedTime = 0;
    correctChars = 0;
    totalChars = 0;
    
    words = customWords;
    
    if (settings.timeMode === 'countdown') {
        currentTime = INITIAL_TIME;
        $time.textContent = currentTime;
    } else {
        currentTime = 0;
        $time.textContent = formatTime(currentTime);
    }
    
    $paragraph.innerHTML = words
        .map((word, index) => {
            const letters = word.split('');
            return ` <m-word>
        ${letters.map((letter) => `<m-letter>${letter}</m-letter>`).join('')}
        </m-word>
        `;
        })
        .join('');

    const $firstWord = $paragraph.querySelector('m-word');
    if ($firstWord) {
        $firstWord.classList.add('active');
        const $firstLetter = $firstWord.querySelector('m-letter');
        if ($firstLetter) {
            $firstLetter.classList.add('active');
        }
    }
}

function deleteHistoryItem(index) {
    let history = getHistory();
    history.splice(index, 1);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    renderHistory();
}

function clearHistory() {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
    $historyChart.style.display = 'none';
    $toggleChartBtn.textContent = 'Chart';
}

let chartVisible = false;

function toggleChart() {
    chartVisible = !chartVisible;
    
    if (chartVisible) {
        $historyChart.style.display = 'block';
        $toggleChartBtn.textContent = 'Hide';
        renderChart();
    } else {
        $historyChart.style.display = 'none';
        $toggleChartBtn.textContent = 'Chart';
    }
}

function renderChart() {
    const history = getHistory();
    
    if (history.length < 2) {
        $chartSvg.innerHTML = '<text x="50%" y="50%" text-anchor="middle" fill="var(--gray)" font-size="11">Need at least 2 sessions</text>';
        return;
    }
    
    const container = document.getElementById('chart-container');
    const width = container.clientWidth || 260;
    const height = 160;
    const padding = { top: 20, right: 20, bottom: 30, left: 40 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    
    const wpmValues = history.map(h => h.wpm);
    const maxWpm = Math.max(...wpmValues, 1);
    const minWpm = Math.min(...wpmValues);
    
    $chartSvg.setAttribute('width', width);
    $chartSvg.setAttribute('height', height);
    
    let svgContent = '';
    
    const gridLines = 4;
    for (let i = 0; i <= gridLines; i++) {
        const y = padding.top + (chartHeight / gridLines) * i;
        const value = maxWpm - (maxWpm - minWpm) * (i / gridLines);
        
        svgContent += `<line class="chart-grid" x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" />`;
        svgContent += `<text x="${padding.left - 8}" y="${y + 4}" text-anchor="end" fill="var(--gray)" font-size="9">${Math.round(value)}</text>`;
    }
    
    const points = history.map((item, index) => {
        const x = padding.left + (chartWidth / (history.length - 1)) * index;
        const y = padding.top + chartHeight - ((item.wpm - minWpm) / (maxWpm - minWpm || 1)) * chartHeight;
        return { x, y, wpm: item.wpm, index };
    });
    
    if (points.length > 1) {
        const areaPath = `M ${points[0].x} ${padding.top + chartHeight} ` +
            points.map(p => `L ${p.x} ${p.y}`).join(' ') +
            ` L ${points[points.length - 1].x} ${padding.top + chartHeight} Z`;
        svgContent += `<path class="chart-area" d="${areaPath}" />`;
        
        const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
        svgContent += `<path class="chart-line" d="${linePath}" />`;
    }
    
    points.forEach(point => {
        svgContent += `<circle class="chart-dot" cx="${point.x}" cy="${point.y}" r="4" data-index="${point.index}" />`;
    });
    
    $chartSvg.innerHTML = svgContent;
    
    $chartSvg.querySelectorAll('.chart-dot').forEach(dot => {
        dot.addEventListener('mouseenter', (e) => {
            const index = parseInt(e.target.dataset.index);
            const item = history[index];
            const date = new Date(item.timestamp);
            
            $chartTooltip.innerHTML = `
                <div><strong>WPM: ${item.wpm}</strong></div>
                <div>Accuracy: ${item.accuracy.toFixed(1)}%</div>
                <div>${date.toLocaleString()}</div>
            `;
            
            const rect = e.target.getBoundingClientRect();
            const containerRect = container.getBoundingClientRect();
            
            $chartTooltip.style.left = `${rect.left - containerRect.left + 10}px`;
            $chartTooltip.style.top = `${rect.top - containerRect.top - 50}px`;
            $chartTooltip.classList.add('show');
        });
        
        dot.addEventListener('mouseleave', () => {
            $chartTooltip.classList.remove('show');
        });
    });
}
