const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const C = require('../rules.js');
const read = file => fs.readFileSync(path.resolve(__dirname,'..',file));

test('valider la saisie complète, y compris zéro', () => {
    for (const text of ['','  ','7.5','7,5','7e1','7a','-7','1 2','Infinity','9007199254740992']) {
        assert.equal(C.readAnswer(text),null);
    }
    assert.equal(C.readAnswer(' 007 '),7);
    assert.equal(C.readAnswer('0'),0);
});

test('la précision et la note sur dix sont indépendantes', () => {
    assert.deepEqual(C.summary([{correct:true}]), {
        correct:1,wrong:0,missing:9,percentage:10,precision:100,streak:1,bestStreak:1
    });
    const empty = C.summary([]);
    assert.equal(empty.percentage,0);
    assert.equal(empty.precision,null);
    assert.equal(empty.missing,10);
});

test('une erreur interrompt la série sans effacer la meilleure série', () => {
    const answers = [true,true,true,false,true].map(correct => ({correct}));
    assert.deepEqual(C.summary(answers),{
        correct:4,wrong:1,missing:5,percentage:40,precision:80,streak:1,bestStreak:3
    });
    assert.equal(C.summary(answers,5).percentage,80);
});

test('les quatre opérations donnent des égalités exactes aux quatre niveaux', () => {
    for (const op of ['addition','subtraction','multiplication','division','mix']) {
        for (const level of C.levels) {
            const qs = C.series(op,level);
            assert.equal(qs.length,10);
            for (const q of qs) {
                if (op !== 'mix') assert.equal(q.op,op);
                assert.equal(q.answer,q.result);
                assert(Number.isInteger(q.answer) && q.answer >= 0);
                assert.equal(q.result,{
                    addition:q.a+q.b, subtraction:q.a-q.b, multiplication:q.a*q.b, division:q.a/q.b
                }[q.op]);
            }
        }
    }
});

test('le nombre mystère couvre les quatre opérations et chaque position', () => {
    for (const level of C.levels) {
        for (let i=0; i<50; i++) {
            const qs = C.series('mystery',level);
            assert.equal(qs.length,10);
            for (const op of ['addition','subtraction','multiplication','division']) {
                assert.deepEqual(new Set(qs.filter(q => q.op === op).map(q => q.hidden)),new Set(['left','right']));
            }
            for (const q of qs) {
                assert.equal(q.prompt.replace('?',q.answer),q.solution);
                assert.equal(q.explanation.split(' = ')[1].split('.')[0],String(q.answer));
                assert(q.explanation.endsWith(q.solution+'.'));
                assert(Number.isInteger(q.answer) && q.answer > 0);
            }
        }
    }
});

test('les opérations inverses expliquent les deux positions, même avec une différence nulle', () => {
    const cases = [
        ['addition',8,7,'15 − 7 = 8','15 − 8 = 7'],
        ['subtraction',16,7,'9 + 7 = 16','16 − 9 = 7'],
        ['subtraction',8,8,'0 + 8 = 8','8 − 0 = 8'],
        ['multiplication',6,7,'42 ÷ 7 = 6','42 ÷ 6 = 7'],
        ['division',48,6,'8 × 6 = 48','48 ÷ 8 = 6']
    ];
    for (const [op,a,b,left,right] of cases) {
        assert(C.equation(op,a,b,'left').explanation.startsWith(left+'.'));
        assert(C.equation(op,a,b,'right').explanation.startsWith(right+'.'));
    }
});

test('les anciens champs sont repris indépendamment, sans plafonner 11 à 10', () => {
    assert.equal(C.readStats('{"bestScore":11,"bestStreak":8}').bestScore,0);
    assert.equal(C.readStats('{"bestScore":11,"bestStreak":8}').bestStreak,8);
    assert.equal(C.readStats('{"bestScore":9,"bestStreak":11}').bestScore,9);
    assert.equal(C.readStats('{"bestScore":10}').bestScore,10);
    for (const n of [-1,11,0.5,'10',null,false]) assert(!C.validRecord(n));
});

test('un nouveau score ou un import ne peut pas abaisser les records existants', () => {
    const previous = C.readStats('{"bestScore":9,"bestStreak":6,"other":true}');
    const after = C.combine(previous,{bestScore:8,bestStreak:8,mystery:{bestScore:7,bestStreak:4}});
    assert.deepEqual(after,{bestScore:9,bestStreak:8,other:true,mystery:{bestScore:7,bestStreak:4}});
    assert.deepEqual(C.combine(after,{bestScore:11,mystery:{bestScore:3}}),after);
});

test('signaler une sauvegarde endommagée avant tout remplacement', () => {
    for (const value of ['{','[1]','null','false','7']) assert.throws(() => C.readStats(value));
    assert.deepEqual(C.readStats(null),{bestScore:0,bestStreak:0,mystery:{bestScore:0,bestStreak:0}});
});

for (const base of ['/', '/APP1/']) {
    test('installation et isolation du cache sous '+base, async () => {
        const scope = 'https://example.test'+base;
        const manifest = JSON.parse(read('manifest.json'));
        for (const route of [manifest.start_url,manifest.scope]) assert.equal(new URL(route,scope).href,scope);
        for (const shortcut of manifest.shortcuts) {
            const u = new URL(shortcut.url,scope);
            assert.equal(u.pathname,base);
            assert(Object.hasOwn(C.operationNames,u.searchParams.get('op')));
        }
        const listeners = {};
        const paths = [], deleted = [];
        const current = 'calcul-mental-'+base+'-'+manifest.version;
        const old = 'calcul-mental-'+base+'-1.0.0';
        const self = {registration:{scope},addEventListener:(type,fn)=>listeners[type]=fn,
            skipWaiting:async()=>{},clients:{claim:async()=>{}}};
        const caches = {
            open: async name => {
                assert.equal(name,current);
                return {addAll:async requests=>requests.forEach(req=>paths.push(req.url))};
            },
            keys:async()=>['another-site-v1','calcul-mental-v1',old,current,'calcul-mental-/other/-1.1.0'],
            delete:async k=>deleted.push(k)
        };
        vm.runInNewContext(read('sw.js').toString(),{self,caches,URL,Request});
        for (const type of ['install','activate']) {
            let done;
            listeners[type]({waitUntil(task){done=task}});
            await done;
        }
        assert.deepEqual(deleted,base==='/'?['calcul-mental-v1',old]:[old]);
        assert(paths.every(url=>url.startsWith(scope)));
        for (const url of paths) assert(read(new URL(url).pathname.slice(base.length)||'index.html').length);
        const files = read('index.html').toString().matchAll(/(?:href|src)="([^"]+)"/g);
        for (const [,file] of files) assert(paths.includes(new URL(file,scope).href));
        for (const icon of manifest.icons) {
            assert(paths.includes(new URL(icon.src,scope).href));
            if (icon.type === 'image/png') {
                const bytes=read(icon.src);
                assert.equal(bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20),icon.sizes);
            }
        }
    });
}
