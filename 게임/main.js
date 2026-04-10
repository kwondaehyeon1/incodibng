const COLS = 17;
const ROWS = 10;
const GAME_TIME = 120;

let grid = [];
let score = 0;
let timeLeft = GAME_TIME;
let timerInterval = null;
let isDragging = false;
let startX = 0;
let startY = 0;
let isProcessingGravity = false; // To prevent dragging during gravity

const boardContainer = document.querySelector('.board-container');
const gameBoard = document.getElementById('game-board');
const selectionBox = document.getElementById('selection-box');
const scoreDisplay = document.getElementById('score-display');
const timerDisplay = document.getElementById('timer-display');
const gameOverModal = document.getElementById('game-over-modal');
const finalScoreDisplay = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');
const reviveBtn = document.getElementById('revive-btn'); // For revive

function initGame() {
    score = 0;
    timeLeft = GAME_TIME;
    scoreDisplay.innerText = score;
    timerDisplay.innerText = timeLeft;
    timerDisplay.classList.remove('warning');
    gameOverModal.classList.add('hidden');
    gameBoard.innerHTML = '';
    grid = [];
    isProcessingGravity = false;
    
    if(reviveBtn) reviveBtn.style.display = 'block'; // Reset revive button

    // Create DOM elements and logical grid
    for (let r = 0; r < ROWS; r++) {
        let rowArray = [];
        for (let c = 0; c < COLS; c++) {
            const num = Math.floor(Math.random() * 9) + 1; // 1 ~ 9
            const cell = document.createElement('div');
            cell.classList.add('apple');
            cell.innerHTML = `<span>${num}</span>`;
            cell.dataset.row = r;
            cell.dataset.col = c;
            cell.dataset.val = num;
            gameBoard.appendChild(cell);
            rowArray.push(cell);
        }
        grid.push(rowArray);
    }
    
    clearInterval(timerInterval);
    timerInterval = setInterval(updateTimer, 1000);
}

function updateTimer() {
    timeLeft--;
    timerDisplay.innerText = timeLeft;
    if (timeLeft <= 10) {
        timerDisplay.classList.add('warning');
    } else {
        timerDisplay.classList.remove('warning');
    }
    
    if (timeLeft <= 0) {
        endGame();
    }
}

function endGame() {
    clearInterval(timerInterval);
    finalScoreDisplay.innerText = score;
    gameOverModal.classList.remove('hidden');
}

if (reviveBtn) {
    reviveBtn.addEventListener('click', () => {
        gameOverModal.classList.add('hidden');
        timeLeft += 30; // 30 seconds revive
        timerDisplay.innerText = timeLeft;
        timerDisplay.classList.remove('warning');
        timerInterval = setInterval(updateTimer, 1000);
        reviveBtn.style.display = 'none';
        
        // Show revive effect
        showFloatingText(boardContainer.offsetWidth / 2, boardContainer.offsetHeight / 2, '+30 SEC REVIVE!');
    });
}

function showFloatingText(x, y, text) {
    const el = document.createElement('div');
    el.className = 'floating-text';
    el.innerText = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    boardContainer.appendChild(el);
    setTimeout(() => el.remove(), 1000);
}

// Coordinate calculation relative to the board container
function getRelativePos(e) {
    const rect = boardContainer.getBoundingClientRect();
    // support touch and mouse
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
        x: clientX - rect.left,
        y: clientY - rect.top
    };
}

// AABB Collision Detection
function isIntersecting(boxRect, element) {
    const elRect = element.getBoundingClientRect();
    const boardRect = boardContainer.getBoundingClientRect();
    
    // Convert element's global rect to relative rect
    const elRel = {
        left: elRect.left - boardRect.left,
        top: elRect.top - boardRect.top,
        right: elRect.right - boardRect.left,
        bottom: elRect.bottom - boardRect.top
    };

    return !(boxRect.right < elRel.left || 
             boxRect.left > elRel.right || 
             boxRect.bottom < elRel.top || 
             boxRect.top > elRel.bottom);
}

function handleDragStart(e) {
    if (timeLeft <= 0 || isProcessingGravity) return;
    if (e.target.closest('#game-over-modal')) return;

    isDragging = true;
    const pos = getRelativePos(e);
    startX = pos.x;
    startY = pos.y;
    
    selectionBox.style.display = 'block';
    selectionBox.style.left = startX + 'px';
    selectionBox.style.top = startY + 'px';
    selectionBox.style.width = '0px';
    selectionBox.style.height = '0px';
    selectionBox.className = '';
}

function handleDragMove(e) {
    if (!isDragging || isProcessingGravity) return;
    // prevent default scrolling on touch
    if (e.cancelable) {
        e.preventDefault();
    }

    const pos = getRelativePos(e);
    const currentX = pos.x;
    const currentY = pos.y;
    
    const left = Math.min(startX, currentX);
    const top = Math.min(startY, currentY);
    const width = Math.abs(currentX - startX);
    const height = Math.abs(currentY - startY);
    
    selectionBox.style.left = left + 'px';
    selectionBox.style.top = top + 'px';
    selectionBox.style.width = width + 'px';
    selectionBox.style.height = height + 'px';

    const boxRect = {
        left: left,
        top: top,
        right: left + width,
        bottom: top + height
    };

    let sum = 0;
    
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cell = grid[r][c];
            if (!cell.classList.contains('deleted')) {
                if (isIntersecting(boxRect, cell)) {
                    sum += parseInt(cell.dataset.val);
                }
            }
        }
    }

    if (sum === 10) {
        selectionBox.className = 'valid';
    } else {
        selectionBox.className = 'invalid';
    }
}

function applyGravity() {
    for (let c = 0; c < COLS; c++) {
        let validValues = [];
        
        // Collect surviving blocks from bottom to top
        for (let r = ROWS - 1; r >= 0; r--) {
            let cell = grid[r][c];
            if (!cell.classList.contains('deleted')) {
                validValues.push(cell.dataset.val);
            }
        }
        
        // Re-assign from bottom to top
        for (let r = ROWS - 1; r >= 0; r--) {
            let cell = grid[r][c];
            let isNewlyGenerated = false;
            
            // Clean up state
            let wasDeleted = cell.classList.contains('deleted');
            cell.classList.remove('deleted');
            cell.classList.remove('drop');
            // Force reflow to restart CSS animation
            void cell.offsetWidth;
            
            if (validValues.length > 0) {
                let val = validValues.shift();
                cell.dataset.val = val;
                cell.innerHTML = `<span>${val}</span>`;
                // Add drop animation to items that were "empty" before but now have content
                if (wasDeleted) {
                    cell.classList.add('drop');
                }
            } else {
                // Generate new blocks for the top rows
                let newVal = Math.floor(Math.random() * 9) + 1;
                cell.dataset.val = newVal;
                cell.innerHTML = `<span>${newVal}</span>`;
                cell.classList.add('drop');
            }
        }
    }
    
    isProcessingGravity = false;
}

function handleDragEnd(e) {
    if (!isDragging) return;
    isDragging = false;
    
    const boxLeft = parseInt(selectionBox.style.left);
    const boxTop = parseInt(selectionBox.style.top);
    const boxWidth = parseInt(selectionBox.style.width);
    const boxHeight = parseInt(selectionBox.style.height);

    const boxRect = {
        left: boxLeft,
        top: boxTop,
        right: boxLeft + boxWidth,
        bottom: boxTop + boxHeight
    };

    let sum = 0;
    const activeApples = [];

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cell = grid[r][c];
            if (!cell.classList.contains('deleted')) {
                if (isIntersecting(boxRect, cell)) {
                    sum += parseInt(cell.dataset.val);
                    activeApples.push(cell);
                }
            }
        }
    }

    if (sum === 10) {
        // Success
        isProcessingGravity = true; // Lock interactions

        activeApples.forEach(cell => {
            cell.classList.add('deleted');
        });
        
        score += activeApples.length * 10;
        scoreDisplay.innerText = score;
        
        timeLeft += 5; // Add 5 seconds bonus
        timerDisplay.innerText = timeLeft;
        timerDisplay.classList.remove('warning');
        
        const centerX = boxLeft + boxWidth / 2;
        const centerY = boxTop + boxHeight / 2;
        showFloatingText(centerX, centerY, '+5 SEC');

        // Apply gravity after leaving time for deleted items to "fade out"
        setTimeout(applyGravity, 300);
    }

    selectionBox.style.display = 'none';
    selectionBox.className = '';
}

// Mouse Events
boardContainer.addEventListener('mousedown', handleDragStart);
document.addEventListener('mousemove', handleDragMove);
document.addEventListener('mouseup', handleDragEnd);

// Touch Events for Mobile support
boardContainer.addEventListener('touchstart', handleDragStart, {passive: false});
document.addEventListener('touchmove', handleDragMove, {passive: false});
document.addEventListener('touchend', handleDragEnd);

restartBtn.addEventListener('click', initGame);

// Start game initially
initGame();
