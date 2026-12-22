// Calcul Mental 6e · 1.1.0
const Calcul = (() => {
'use strict';

// Configuration des difficultés par opération
// Temps : Facile = 120s, Moyen = 90s, Difficile = 60s, Expert = 45s
const difficultyConfig = {
    addition: {
        easy: { min1: 1, max1: 20, min2: 1, max2: 20, time: 120, description: "1 à 20" },
        medium: { min1: 10, max1: 100, min2: 10, max2: 100, time: 90, description: "10 à 100" },
        hard: { min1: 100, max1: 500, min2: 100, max2: 500, time: 60, description: "100 à 500" },
        expert: { min1: 500, max1: 1000, min2: 500, max2: 1000, time: 45, description: "500 à 1000" }
    },
    subtraction: {
        easy: { min1: 5, max1: 20, min2: 1, max2: 10, time: 120, description: "5 à 20" },
        medium: { min1: 20, max1: 100, min2: 10, max2: 50, time: 90, description: "20 à 100" },
        hard: { min1: 100, max1: 500, min2: 50, max2: 200, time: 60, description: "100 à 500" },
        expert: { min1: 500, max1: 1000, min2: 100, max2: 500, time: 45, description: "500 à 1000" }
    },
    multiplication: {
        easy: { min1: 2, max1: 5, min2: 2, max2: 10, time: 120, description: "Tables 2 à 5" },
        medium: { min1: 2, max1: 10, min2: 2, max2: 10, time: 90, description: "Tables 2 à 10" },
        hard: { min1: 5, max1: 12, min2: 5, max2: 12, time: 60, description: "Tables 5 à 12" },
        expert: { min1: 10, max1: 15, min2: 10, max2: 15, time: 45, description: "Tables 10 à 15" }
    },
    division: {
        easy: { min1: 2, max1: 5, min2: 2, max2: 10, time: 120, description: "Diviseurs 2 à 5" },
        medium: { min1: 2, max1: 10, min2: 2, max2: 10, time: 90, description: "Diviseurs 2 à 10" },
        hard: { min1: 5, max1: 12, min2: 5, max2: 12, time: 60, description: "Diviseurs 5 à 12" },
        expert: { min1: 10, max1: 15, min2: 5, max2: 15, time: 45, description: "Diviseurs 10 à 15" }
    },
    mix: {
        easy: { time: 120, description: "Mélange facile" },
        medium: { time: 90, description: "Mélange moyen" },
        hard: { time: 60, description: "Mélange difficile" },
        expert: { time: 45, description: "Mélange expert" }
    }
};

// Noms des opérations
const operationNames = {
    addition: { name: 'Addition', icon: '➕' },
    subtraction: { name: 'Soustraction', icon: '➖' },
    multiplication: { name: 'Multiplication', icon: '✖️' },
    division: { name: 'Division', icon: '➗' },
    mix: { name: 'Mélange', icon: '🎲' },
    mystery: { name: 'Le nombre mystère', icon: '🔎' }
};

const symbols = {addition: '+', subtraction: '−', multiplication: '×', division: '÷'};
const operations = Object.keys(symbols);
const levels = Object.keys(difficultyConfig.mix);
const total = 10;

function readAnswer(text) {
    const value = String(text).trim();
    if (!/^[0-9]+$/.test(value)) return null;
    const number = Number(value);
    return Number.isSafeInteger(number) ? number : null;
}

function integer(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
        const j = integer(0, i);
        [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
}

function equation(op, a, b, hidden = 'result') {
    const sign = symbols[op];
    let result;
    switch (op) {
        case 'addition': result = a + b; break;
        case 'subtraction': result = a - b; break;
        case 'multiplication': result = a * b; break;
        case 'division': result = a / b; break;
    }
    const solution = a + ' ' + sign + ' ' + b + ' = ' + result;
    const left = hidden === 'left';
    let answer = result, method = '', skill = operationNames[op].name;
    if (hidden !== 'result') {
        answer = left ? a : b;
        const known = left ? b : a;
        switch (op) {
            case 'addition':
                method = result + ' − ' + known;
                skill = 'Terme de l’addition';
                break;
            case 'subtraction':
                method = left ? result + ' + ' + b : a + ' − ' + result;
                skill = left ? 'Nombre de départ' : 'Nombre soustrait';
                break;
            case 'multiplication':
                method = result + ' ÷ ' + known;
                skill = 'Facteur';
                break;
            case 'division':
                method = left ? result + ' × ' + b : a + ' ÷ ' + result;
                skill = left ? 'Dividende' : 'Diviseur';
                break;
        }
    }
    const prompt = (left ? '?' : a) + ' ' + sign + ' ' + (hidden === 'right' ? '?' : b)
        + ' = ' + (hidden === 'result' ? '?' : result);
    return {op, a, b, result, hidden, prompt, solution, skill, answer,
        explanation: method ? method + ' = ' + answer + '. On vérifie avec ' + solution + '.' : solution};
}

function draw(op, level, hidden) {
    const c = difficultyConfig[op][level];
    const x = integer(c.min1, c.max1);
    const y = integer(c.min2, op === 'subtraction' ? Math.min(x, c.max2) : c.max2);
    // Le diviseur et le quotient sont strictement positifs, même si on masque un terme.
    return op === 'division' ? equation(op, x * y, x, hidden) : equation(op, x, y, hidden);
}

function series(mode, level) {
    const mystery = mode === 'mystery';
    // Deux exemplaires de chaque opération, puis deux opérations différentes.
    const ops = mystery || mode === 'mix'
        ? shuffle([...operations, ...operations, ...shuffle([...operations]).slice(0,2)])
        : Array(total).fill(mode);
    const seen = new Set();
    const counts = {};
    return ops.map(op => {
        counts[op] = (counts[op] || 0) + 1;
        const hidden = mystery ? (counts[op] % 2 ? 'right' : 'left') : 'result';
        let q = draw(op, level, hidden);
        for (let tries = 0; tries < 25 && seen.has(q.solution); tries++) q = draw(op, level, hidden);
        seen.add(q.solution);
        return q;
    });
}

function summary(answers, length = total) {
    let correct = 0, streak = 0, bestStreak = 0;
    for (const entry of answers) {
        if (entry.correct) {
            correct++;
            streak++;
            bestStreak = Math.max(bestStreak, streak);
        } else streak = 0;
    }
    return {correct, wrong:answers.length - correct, missing:length - answers.length,
        percentage:Math.round(100 * correct / length),
        precision:answers.length ? Math.round(100 * correct / answers.length) : null,
        streak, bestStreak};
}

// Chaque champ est validé indépendamment, y compris si l'autre record dépasse 10.
function validRecord(n) {
    return Number.isInteger(n) && n >= 0 && n <= total;
}
function records(raw = {}) {
    return {
        bestScore:validRecord(raw?.bestScore) ? raw.bestScore : 0,
        bestStreak:validRecord(raw?.bestStreak) ? raw.bestStreak : 0
    };
}
function merge(a,b) {
    const x = records(a), y = records(b);
    return {bestScore:Math.max(x.bestScore,y.bestScore), bestStreak:Math.max(x.bestStreak,y.bestStreak)};
}
function readStats(text) {
    const data = text === null ? {} : JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Format inconnu');
    return {...data, ...records(data), mystery:records(data.mystery)};
}
function combine(current, incoming) {
    return {...current, ...merge(current,incoming), mystery:merge(current.mystery,incoming.mystery)};
}
return {total, difficultyConfig, operationNames, levels, readAnswer, equation, series, summary,
    validRecord, records, merge, readStats, combine};
})();
if (typeof module !== 'undefined') module.exports = Calcul;
