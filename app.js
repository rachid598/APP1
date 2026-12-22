// Calcul Mental 6ᵉ · 1.1.0
(() => {
'use strict';

const $ = id => document.getElementById(id);
const {operationNames, difficultyConfig, levels} = Calcul;
const levelNames = {easy:'Facile', medium:'Moyen', hard:'Difficile', expert:'Expert'};
const input = $('answer-input');
const submit = $('submit-btn');
const storageKey = 'calculMentalStats';
let stats = Calcul.readStats(null);
let operation = 'addition';
let difficulty = 'easy';
let round = null;

// Le bilan et la navigation restent utilisables même si le navigateur bloque le stockage.
function storageWarning(message) {
    $('storage-warning').textContent = message;
    $('storage-warning').hidden = !message;
}
function renderStats() {
    $('best-score').textContent = stats.bestScore;
    $('current-streak').textContent = stats.bestStreak;
    $('mystery-score').textContent = stats.mystery.bestScore;
    $('mystery-streak').textContent = stats.mystery.bestStreak;
}
function loadStats() {
    try {
        stats = Calcul.readStats(localStorage.getItem(storageKey));
    } catch {
        storageWarning('Records inaccessibles. Tu peux jouer, les données existantes restent intactes.');
    }
    renderStats();
}
function saveStats(incoming) {
    stats = Calcul.combine(stats,incoming);
    try {
        // Relire pour conserver aussi un éventuel meilleur score venu d’un autre onglet.
        const existing = Calcul.readStats(localStorage.getItem(storageKey));
        stats = Calcul.combine(existing,stats);
        localStorage.setItem(storageKey,JSON.stringify(stats));
        storageWarning('');
        return true;
    } catch {
        storageWarning('Records non enregistrés. Ils restent dans cet onglet. Tu peux les exporter depuis l’accueil.');
        return false;
    } finally {
        renderStats();
    }
}
function exportStats() {
    const clean = {...Calcul.records(stats), mystery:Calcul.records(stats.mystery)};
    const file = new Blob([JSON.stringify(clean,null,2)],{type:'application/json'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'calcul-mental-records.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),1000);
}
async function importStats(file) {
    if (!file) return;
    $('file').value = '';
    try {
        if (file.size > 100000) throw Error();
        const raw = JSON.parse(await file.text());
        let data = raw?.calculMentalStats ?? raw;
        if (typeof data === 'string') data = JSON.parse(data);
        if (![data?.bestScore,data?.bestStreak,data?.mystery?.bestScore,data?.mystery?.bestStreak]
            .some(Calcul.validRecord)) throw Error();
        $('backup-status').textContent = saveStats(data)
            ? 'Import terminé. Les meilleurs records valides ont été conservés.'
            : 'Records repris dans cet onglet uniquement. Le stockage est indisponible.';
    } catch {
        $('backup-status').textContent = 'Aucun record valide. Choisis une sauvegarde JSON de Calcul Mental.';
    }
}

function showScreen(name) {
    for (const screen of document.querySelectorAll('.screen')) {
        screen.classList.toggle('active',screen.id === name+'-screen');
    }
    window.scrollTo(0,0);
}

function showLevels(mode) {
    stopRound();
    operation = mode;
    const mystery = operation === 'mystery';
    $('selected-op-icon').textContent = operationNames[operation].icon;
    $('selected-op-name').textContent = operationNames[operation].name;
    $('level-note').textContent = mystery
        ? 'Trouve le nombre caché dans 10 égalités. Tu as tout ton temps pour lire chaque explication.'
        : 'Le chrono s’arrête pendant les corrections.';
    for (const level of levels) {
        const card = document.querySelector('[data-difficulty="'+level+'"]');
        const config = difficultyConfig[mystery ? 'mix' : mode][level];
        card.querySelector('.info-item:first-child .info-icon').textContent = mystery ? '💡' : '⏱️';
        card.querySelector('.info-item:first-child .info-text').textContent = mystery ? 'Sans chrono' : config.time+' secondes';
        $(level+'-numbers').textContent = mystery ? '4 opérations' : config.description;
    }
    showScreen('difficulty');
}

// Une session possède ses propres rappels. Une session quittée ne peut plus changer l’écran.
function stopRound() {
    if (!round) return;
    clearTimeout(round.next);
    clearInterval(round.clock);
    round = null;
}

function start(level, retryQuestions = null) {
    stopRound();
    difficulty = level;
    const mystery = operation === 'mystery';
    const limit = mystery ? null : difficultyConfig[operation][level].time * 1000;
    round = {
        mystery, limit, review:retryQuestions !== null, phase:'preparing',
        questions:retryQuestions || Calcul.series(operation,level),
        answers:[], elapsed:0, since:0, clock:null, next:null
    };
    $('game-screen').classList.toggle('mystery',mystery);
    $('clock').hidden = mystery;
    $('untimed').hidden = !mystery;
    $('total').textContent = round.questions.length;
    $('round-name').textContent = round.review ? 'Reprise' : mystery ? 'Égalité' : 'Question';
    input.placeholder = mystery ? 'Nombre mystère' : 'Ta réponse';
    showScreen('game');
    present(round);
}

function counters(s) {
    const counts = Calcul.summary(s.answers,s.questions.length);
    $('correct-count').textContent = counts.correct;
    $('wrong-count').textContent = counts.wrong;
    $('game-streak').textContent = counts.streak;
    document.querySelector('.streak-display').classList.toggle('hot',counts.streak >= 3);
    $('progress').style.width = 100*s.answers.length/s.questions.length+'%';
}

function present(s) {
    if (round !== s) return;
    clearTimeout(s.next);
    if (s.answers.length === s.questions.length) return finish(s);
    s.phase = 'answering';
    const q = s.questions[s.answers.length];
    $('question-num').textContent = s.answers.length + 1;
    const question = $('question');
    const [before,after] = q.prompt.split('?');
    const hole = document.createElement('span');
    hole.textContent = '?';
    if (s.mystery) hole.className = 'missing-number';
    question.replaceChildren(before,hole,after);
    question.setAttribute('aria-label',q.prompt.replace('?',s.mystery ? 'nombre mystère' : 'combien'));
    $('feedback').textContent = '';
    $('feedback').className = 'feedback';
    $('explanation').hidden = true;
    $('answer-form').hidden = false;
    input.value = '';
    input.className = 'answer-input';
    input.readOnly = false;
    submit.disabled = false;
    input.removeAttribute('aria-invalid');
    counters(s);
    input.focus({preventScroll:true});
    s.since = performance.now();
    if (s.limit !== null) {
        s.clock = setInterval(() => tick(s),100);
        tick(s);
    }
}

// Le budget est consommé uniquement quand la saisie est ouverte.
// Contrôler aussi l’échéance lors de la validation, même après un onglet en arrière-plan.
function tick(s,now = performance.now()) {
    if (round !== s || s.phase !== 'answering') return false;
    if (s.limit === null) return true;
    const ms = s.limit - s.elapsed - (now - s.since);
    const seconds = Math.max(0,Math.ceil(ms/1000));
    $('timer').textContent = seconds;
    $('clock').classList.toggle('warning',seconds > 10 && seconds <= 20);
    $('clock').classList.toggle('danger',seconds <= 10);
    if (ms > 0) return true;
    s.elapsed = s.limit;
    finish(s);
    return false;
}

function feedback(message,kind) {
    $('feedback').textContent = message;
    $('feedback').className = 'feedback show '+kind;
}

function checkAnswer(event) {
    event.preventDefault();
    const s = round;
    const now = performance.now();
    if (!s || !tick(s,now)) return;
    const value = Calcul.readAnswer(input.value);
    if (value === null) {
        input.setAttribute('aria-invalid','true');
        feedback('Écris un nombre entier, uniquement avec des chiffres.','wrong');
        input.focus();
        input.select();
        return;
    }

    // Verrouiller avant toute mise à jour des compteurs ou animation.
    s.phase = 'feedback';
    clearInterval(s.clock);
    s.elapsed += now - s.since;
    input.readOnly = true;
    input.removeAttribute('aria-invalid');
    submit.disabled = true;
    const q = s.questions[s.answers.length];
    const correct = value === q.answer;
    s.answers.push({q,value,correct});
    counters(s);
    input.classList.add(correct ? 'correct' : 'wrong');
    feedback(correct ? 'Bravo !' : 'La réponse était '+q.answer+'.',correct ? 'correct' : 'wrong');

    if (s.mystery) {
        $('answer-form').hidden = true;
        $('explanation').hidden = false;
        $('method').textContent = q.explanation;
        $('next-btn').textContent = s.answers.length === s.questions.length ? 'Voir mon bilan' : 'Continuer';
        $('next-btn').focus({preventScroll:true});
    } else {
        s.next = setTimeout(() => present(s),correct ? 800 : 1500);
    }
}

function corrections(s) {
    $('corrections').open = false;
    const list = $('details-list');
    list.replaceChildren();
    const skills = new Map();
    for (const {q,value,correct} of s.answers) {
        const item = document.createElement('li');
        const line = document.createElement('strong');
        line.textContent = (correct ? '✓ ' : 'À revoir · ')+q.prompt;
        item.className = correct ? 'hit' : 'miss';
        const text = document.createElement('p');
        text.textContent = (correct ? '' : 'Ta réponse était '+value+'. ')+q.explanation;
        item.append(line,text);
        list.append(item);
        if (!correct) skills.set(q.skill,(skills.get(q.skill) || 0)+1);
    }
    $('corrections').hidden = !s.answers.length;
    $('skills').hidden = !s.mystery || !skills.size;
    $('skills').textContent = 'À revoir · '+[...skills].map(([label,n]) => label+' ('+n+')').join(' · ');
}

function finish(s) {
    if (round !== s || s.phase === 'done') return;
    s.phase = 'done';
    clearInterval(s.clock);
    clearTimeout(s.next);
    const total = s.questions.length;
    const result = Calcul.summary(s.answers,total);
    const {correct,wrong,missing,percentage,precision,bestStreak} = result;
    const title = missing ? 'Temps écoulé' : percentage >= 90 ? 'Excellent !' :
        percentage >= 70 ? 'Très bien !' : percentage >= 50 ? 'Bien joué !' : 'Continue !';
    $('result-emoji').textContent = missing ? '⏱️' : percentage >= 90 ? '🏆' : percentage >= 70 ? '🎉' : '💪';
    $('result-title').textContent = title;
    $('result-message').textContent = s.review ? 'Reprise des erreurs · Hors records' :
        operationNames[operation].name+' · '+levelNames[difficulty];
    $('fraction-score').textContent = correct+'/'+total;
    $('final-percentage').textContent = percentage+'%';
    $('final-correct').textContent = correct;
    $('final-wrong').textContent = wrong;
    $('final-missing').textContent = missing;
    $('precision').textContent = precision === null ? '—' : precision+'%';
    $('duration').hidden = s.mystery;
    $('time-used').textContent = (s.elapsed/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' s';
    $('best-streak').textContent = bestStreak;
    $('review-btn').hidden = !s.mystery || !wrong;
    $('review-btn').textContent = wrong === 1 ? 'Reprendre mon erreur' : 'Reprendre mes '+wrong+' erreurs';
    $('retry-btn').textContent = s.review ? 'Nouvelle série' : 'Rejouer';
    corrections(s);
    input.blur();
    showScreen('result');
    if (!s.review) {
        const records = {bestScore:correct,bestStreak};
        saveStats(s.mystery ? {mystery:records} : records);
    }
}

for (const button of document.querySelectorAll('[data-operation]')) {
    button.addEventListener('click',() => showLevels(button.dataset.operation));
}
for (const card of document.querySelectorAll('[data-difficulty]')) {
    card.addEventListener('click',() => start(card.dataset.difficulty));
}
$('back-to-home-btn').onclick = $('home-btn').onclick = () => {
    stopRound();
    showScreen('home');
};
$('back-btn').onclick = () => showLevels(operation);
$('answer-form').addEventListener('submit',checkAnswer);
document.addEventListener('keydown',e => {
    if (e.key === 'Enter' && e.repeat) e.preventDefault();
});
$('next-btn').onclick = () => {
    if (round?.mystery && round.phase === 'feedback') present(round);
};
$('retry-btn').onclick = () => start(difficulty);
$('review-btn').onclick = () => {
    if (round?.phase !== 'done' || !round.mystery) return;
    const missed = round.answers.filter(entry => !entry.correct).map(entry => entry.q);
    if (missed.length) start(difficulty,missed);
};
$('backup-btn').onclick = () => $('backup').showModal();
$('close-backup').onclick = () => $('backup').close();
$('export').onclick = exportStats;
$('import').onclick = () => $('file').click();
$('file').onchange = () => importStats($('file').files[0]);

loadStats();
const shortcut = new URLSearchParams(location.search).get('op');
if (Object.hasOwn(operationNames,shortcut)) showLevels(shortcut);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(() => {
        $('offline-warning').hidden = false;
    });
}
})();
