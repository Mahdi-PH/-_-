"""Build assets/qmerged/questions_en.json from the English translations (Dec 2026).

assets/qmerged/en/<cat>.en.txt holds one line per Arabic question of that category, in the same order as the game's bank
(the hand-written BANK in src/js/01-questions.js, then assets/qmerged/questions.json), as
    question | right answer | wrong 1 | wrong 2 | wrong 3
A line that is just "-" leaves that question out of the English bank. assets/qmerged/en/extra.en.txt holds questions written
for English players only, one per line as  category | difficulty | question | right | wrong 1 | wrong 2 | wrong 3 ;
they go to questions_en.json under the key "__extra__". The output maps each Arabic question text to its
English row, so the game keeps each question's category and difficulty, and a later change to the Arabic bank never
attaches a translation to the wrong question (a question whose text changed simply has no English row until translated).
Run:  python3 tools/make_en_bank.py
"""
import json, os, re, subprocess, sys
R = lambda *p: os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', *p)
src = open(R('src', 'js', '01-questions.js'), encoding='utf-8').read()
i = src.index('const BANK='); j = src.index('];', i)
bank = json.loads(subprocess.run(['node', '-e', 'process.stdout.write(JSON.stringify(' + src[i + 11:j + 1] + '))'], capture_output=True, text=True, check=True).stdout)
bank += json.load(open(R('assets', 'qmerged', 'questions.json'), encoding='utf-8'))
out, bad = {}, []
for f in sorted(os.listdir(R('assets', 'qmerged', 'en'))):
    m = re.match(r'([a-z]+)\.en\.txt$', f)
    if not m or m.group(1) == 'extra': continue
    cat = m.group(1); rows = [q for q in bank if q[0] == cat]
    lines = [l.rstrip('\n') for l in open(R('assets', 'qmerged', 'en', f), encoding='utf-8') if l.strip()]
    if len(lines) != len(rows): bad.append('%s: %d lines for %d questions' % (f, len(lines), len(rows))); continue
    for k, (ar, line) in enumerate(zip(rows, lines)):
        if line.strip() == '-': continue
        p = [x.strip() for x in line.split(' | ')]
        if len(p) != 5 or not all(p): bad.append('%s line %d: needs 5 parts' % (f, k + 1)); continue
        if len(set(x.lower() for x in p[1:])) != 4: bad.append('%s line %d: options repeat' % (f, k + 1)); continue
        out[ar[2]] = p
    print(cat, sum(1 for q in rows if q[2] in out), '/', len(rows))
extra = []
for k, line in enumerate(l for l in open(R('assets', 'qmerged', 'en', 'extra.en.txt'), encoding='utf-8') if l.strip()):
    p = [x.strip() for x in line.split(' | ')]
    if len(p) != 7 or p[1] not in ('1', '2', '3') or not all(p): bad.append('extra line %d: needs 7 parts' % (k + 1)); continue
    if len(set(x.lower() for x in p[3:])) != 4: bad.append('extra line %d: options repeat' % (k + 1)); continue
    extra.append([p[0], int(p[1])] + p[2:])
print('extra', len(extra))
qs = [x[2].lower() for x in extra]
for q in set(qs):
    if qs.count(q) > 1: bad.append('extra question repeats: ' + q)
out['__extra__'] = extra
if bad: print('\n'.join(bad)); sys.exit(1)
json.dump(out, open(R('assets', 'qmerged', 'questions_en.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('wrote', len(out) - 1 + len(extra), 'English questions')
