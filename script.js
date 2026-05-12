const PATH_COORDS = [
    [7,1], [7,2], [7,3], [7,4], [7,5], [7,6], // 0-5
    [6,7], [5,7], [4,7], [3,7], [2,7], [1,7], // 6-11
    [1,8], [1,9], // 12-13
    [2,9], [3,9], [4,9], [5,9], [6,9], // 14-18
    [7,10], [7,11], [7,12], [7,13], [7,14], [7,15], // 19-24
    [8,15], [9,15], // 25-26
    [9,14], [9,13], [9,12], [9,11], [9,10], // 27-31
    [10,9], [11,9], [12,9], [13,9], [14,9], [15,9], // 32-37
    [15,8], [15,7], // 38-39
    [14,7], [13,7], [12,7], [11,7], [10,7], // 40-44
    [9,6], [9,5], [9,4], [9,3], [9,2], [9,1], // 45-50
    [8,1] // 51
];

const SAFE_SPOTS = [1, 9, 14, 22, 27, 35, 40, 48];

const HOME_COORDS = {
    red: [[8,2], [8,3], [8,4], [8,5], [8,6], [8,7]],
    blue: [[2,8], [3,8], [4,8], [5,8], [6,8], [7,8]],
    green: [[8,14], [8,13], [8,12], [8,11], [8,10], [8,9]],
    yellow: [[14,8], [13,8], [12,8], [11,8], [10,8], [9,8]]
};

const START_INDEX = {
    red: 1,
    blue: 14,
    green: 27,
    yellow: 40
};

const END_INDEX = {
    red: 51,
    blue: 12,
    green: 25,
    yellow: 38
};

const TURN_ORDER = ['red', 'blue', 'green', 'yellow'];

let state = {
    turn: 'red',
    diceValue: 0,
    diceRolled: false,
    tokens: {},
    winners: []
};

window.onerror = function(msg, url, line) {
    alert("Error: " + msg + "\nLine: " + line);
};

// Initialize game
function init() {
    const board = document.getElementById('board');
    
    // Assign IDs and initial state to tokens
    const colors = ['red', 'blue', 'yellow', 'green']; // HTML order
    colors.forEach(color => {
        const tokenElements = document.querySelectorAll(`.${color}-token`);
        tokenElements.forEach((el, index) => {
            const id = `${color}-${index}`;
            el.id = id;
            
            // Store original parent to return to base
            const spot = el.parentElement;
            
            state.tokens[id] = {
                id: id,
                color: color,
                state: 'base', // 'base', 'path', 'home', 'won'
                position: -1, // -1 means in base. 0-51 for path. 0-5 for home
                element: el,
                baseSpot: spot
            };

            // Add click listener
            el.addEventListener('click', () => handleTokenClick(id));
        });
    });

    document.getElementById('roll-btn').addEventListener('click', rollDice);
    document.getElementById('dice').parentElement.addEventListener('click', rollDice); // Allow clicking the dice itself
    document.getElementById('dice').parentElement.style.cursor = 'pointer'; // Visual hint
    updateTurnUI();
}

function updateTurnUI() {
    const players = {
        red: 'iron-man',
        blue: 'captain-america',
        green: 'doctor-doom',
        yellow: 'thor'
    };

    const names = {
        red: 'Iron Man',
        blue: 'Captain America',
        green: 'Doctor Doom',
        yellow: 'Thor'
    };

    document.querySelectorAll('.player-card').forEach(card => card.classList.remove('active'));
    document.querySelector(`.${players[state.turn]}`).classList.add('active');
    
    const statusText = state.diceRolled ? `Rolled ${state.diceValue}. Select a token.` : `${names[state.turn]}'s Turn`;
    document.getElementById('game-status').innerText = statusText;
}

function rollDice() {
    if (state.diceRolled) return;

    const dice = document.getElementById('dice');
    state.diceValue = Math.floor(Math.random() * 6) + 1;
    
    // Animate dice
    const rotations = [
        { x: 0, y: 0 },       // 1
        { x: -90, y: 0 },     // 2
        { x: 0, y: -90 },     // 3
        { x: 0, y: 90 },      // 4
        { x: 90, y: 0 },      // 5
        { x: 180, y: 0 }      // 6
    ];

    // Add random spins
    const spinX = (Math.floor(Math.random() * 4) + 2) * 360;
    const spinY = (Math.floor(Math.random() * 4) + 2) * 360;

    const targetRot = rotations[state.diceValue - 1];
    
    dice.style.transition = 'transform 1s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    dice.style.transform = `rotateX(${targetRot.x + spinX}deg) rotateY(${targetRot.y + spinY}deg)`;

    state.diceRolled = true;

    setTimeout(() => {
        // Remove extra spins for clean future rolls
        dice.style.transition = 'none';
        dice.style.transform = `rotateX(${targetRot.x}deg) rotateY(${targetRot.y}deg)`;
        
        checkPlayableMoves();
    }, 1000);
}

function checkPlayableMoves() {
    const myTokens = Object.values(state.tokens).filter(t => t.color === state.turn);
    let hasMove = false;

    for (let t of myTokens) {
        if (canMove(t.id)) {
            hasMove = true;
            t.element.style.boxShadow = '0 0 15px white, inset 0 0 10px white';
            t.element.style.transform = 'scale(1.2)';
        } else {
            t.element.style.boxShadow = '';
            t.element.style.transform = '';
        }
    }

    if (!hasMove) {
        document.getElementById('game-status').innerText = `Rolled ${state.diceValue}. No moves available...`;
        setTimeout(nextTurn, 1500);
    } else {
        updateTurnUI();
    }
}

function canMove(id) {
    const t = state.tokens[id];
    if (t.state === 'won') return false;
    
    if (t.state === 'base') {
        return state.diceValue === 6 || state.diceValue === 1; // Allow 1 or 6 to exit base
    }
    
    if (t.state === 'path') {
        let remainingToHome = getDistanceToHome(id);
        if (state.diceValue <= remainingToHome) return true;
        return false;
    }
    
    if (t.state === 'home') {
        return t.position + state.diceValue <= 5;
    }

    return false;
}

function getDistanceToHome(id) {
    const t = state.tokens[id];
    const end = END_INDEX[t.color];
    let pos = t.position;
    
    if (pos <= end && (t.color === 'red' || pos > START_INDEX[t.color] || end < START_INDEX[t.color] && pos < START_INDEX[t.color])) {
        // Logic simplification: Just count steps.
    }
    
    // Easy way: count steps from start
    let dist = 0;
    let curr = pos;
    while (curr !== end && dist < 60) {
        curr = (curr + 1) % 52;
        dist++;
    }
    return dist;
}

function handleTokenClick(id) {
    if (!state.diceRolled || state.tokens[id].color !== state.turn) return;
    
    if (canMove(id)) {
        moveToken(id);
    }
}

function moveToken(id) {
    const t = state.tokens[id];
    let extraTurn = false;

    if (t.state === 'base') {
        t.state = 'path';
        t.position = START_INDEX[t.color];
    } else if (t.state === 'path') {
        let dist = getDistanceToHome(id);
        if (state.diceValue > dist) {
            // Move into home
            t.state = 'home';
            t.position = state.diceValue - dist - 1; 
        } else {
            t.position = (t.position + state.diceValue) % 52;
        }
    } else if (t.state === 'home') {
        t.position += state.diceValue;
    }

    if (t.state === 'home' && t.position === 5) {
        t.state = 'won';
        extraTurn = true;
    }

    renderToken(id);
    
    // Capture logic
    if (t.state === 'path' && !SAFE_SPOTS.includes(t.position)) {
        const captured = checkCapture(id);
        if (captured) extraTurn = true;
    }

    // Reset visual hints
    Object.values(state.tokens).forEach(tok => {
        tok.element.style.boxShadow = '';
        tok.element.style.transform = '';
    });

    if (state.diceValue === 6 || state.diceValue === 1 || extraTurn) {
        state.diceRolled = false;
        updateTurnUI();
    } else {
        nextTurn();
    }
    
    checkWinCondition();
}

function checkCapture(id) {
    const t = state.tokens[id];
    let captured = false;
    
    Object.values(state.tokens).forEach(other => {
        if (other.id !== id && other.color !== t.color && other.state === 'path' && other.position === t.position) {
            // Captured!
            other.state = 'base';
            other.position = -1;
            renderToken(other.id);
            captured = true;
            
            // Visual effect
            other.element.parentElement.style.backgroundColor = 'white';
            setTimeout(() => {
                other.element.parentElement.style.backgroundColor = '';
            }, 300);
        }
    });
    return captured;
}

function renderToken(id) {
    const t = state.tokens[id];
    const board = document.getElementById('board');
    
    if (t.state === 'base') {
        t.baseSpot.appendChild(t.element);
        t.element.style.gridRow = '';
        t.element.style.gridColumn = '';
        t.element.style.position = 'relative';
        t.element.style.width = '70%';
        t.element.style.height = '70%';
    } else if (t.state === 'path') {
        const coord = PATH_COORDS[t.position];
        board.appendChild(t.element);
        t.element.style.gridRow = coord[0];
        t.element.style.gridColumn = coord[1];
        t.element.style.position = 'relative';
        t.element.style.width = '20px';
        t.element.style.height = '20px';
        t.element.style.alignSelf = 'center';
        t.element.style.justifySelf = 'center';
        t.element.style.zIndex = 10;
        
        adjustOverlappingTokens(coord[0], coord[1]);
    } else if (t.state === 'home' || t.state === 'won') {
        const coord = HOME_COORDS[t.color][Math.min(t.position, 5)];
        board.appendChild(t.element);
        t.element.style.gridRow = coord[0];
        t.element.style.gridColumn = coord[1];
        t.element.style.position = 'relative';
        t.element.style.width = '15px';
        t.element.style.height = '15px';
        t.element.style.alignSelf = 'center';
        t.element.style.justifySelf = 'center';
        t.element.style.zIndex = 10;
        
        if (t.state === 'won') {
            t.element.style.opacity = '0.5'; // Visually indicate it reached home
        }
        adjustOverlappingTokens(coord[0], coord[1]);
    }
}

function adjustOverlappingTokens(row, col) {
    // Find all tokens in this cell
    const cellTokens = Object.values(state.tokens).filter(t => 
        (t.state === 'path' && PATH_COORDS[t.position][0] === row && PATH_COORDS[t.position][1] === col) ||
        (t.state === 'home' && HOME_COORDS[t.color][t.position] && HOME_COORDS[t.color][t.position][0] === row && HOME_COORDS[t.color][t.position][1] === col)
    );
    
    if (cellTokens.length > 1) {
        cellTokens.forEach((t, i) => {
            const offset = (i - (cellTokens.length-1)/2) * 5;
            t.element.style.transform = `translate(${offset}px, ${offset}px) scale(0.8)`;
        });
    } else if (cellTokens.length === 1) {
        cellTokens[0].element.style.transform = 'scale(1)';
    }
}

function nextTurn() {
    state.diceRolled = false;
    let currIdx = TURN_ORDER.indexOf(state.turn);
    
    // Find next player who hasn't won
    do {
        currIdx = (currIdx + 1) % 4;
        state.turn = TURN_ORDER[currIdx];
    } while (state.winners.includes(state.turn));
    
    updateTurnUI();
}

function checkWinCondition() {
    const myTokens = Object.values(state.tokens).filter(t => t.color === state.turn);
    const allWon = myTokens.every(t => t.state === 'won');
    
    if (allWon && !state.winners.includes(state.turn)) {
        state.winners.push(state.turn);
        alert(`${state.turn.toUpperCase()} Faction has secured the portal!`);
    }
}

// Start
window.onload = init;
