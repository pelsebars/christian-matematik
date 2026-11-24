#!/usr/bin/env python3
"""Import answer sheets (not question text) from the eight Pensum folders.

Requires lxml and Microsoft's omml2mathml.xsl (supplied with Word).
Usage: python scripts/import-word-bank.py --xslt /path/to/omml2mathml.xsl
The checked-in output is sufficient for builds; production never needs Word.
"""
import argparse
import copy
import hashlib
import html
import json
from pathlib import Path
import re
from zipfile import ZipFile
from lxml import etree as E

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'webapp/tasks/word'
NS = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
      'm': 'http://schemas.openxmlformats.org/officeDocument/2006/math',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
      'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
      'v': 'urn:schemas-microsoft-com:vml'}
TOPICS = ['differentiation', 'planeGeometry', 'integration', 'differentialEquations',
          'normalDistribution', 'trigonometry', 'vectorFunctions', 'twoVariables']
MODULES = ['diff', 'geo', 'int', 'ode', 'norm', 'trig', 'vf', 'two']
# One source typo: the key for 8.3/u10 has "u10x=" without a closing parenthesis.
MARKER = re.compile(r'^\s*(u?\d+)(?:\s*[).]\s*|(?=x=))', re.I)
PART = re.compile(r'^\s*([a-z])\)\s*')


def text(node):
    return ''.join(node.xpath('.//w:t/text() | .//m:t/text()', namespaces=NS))


def without_marker(node):
    node = copy.deepcopy(node)
    match = MARKER.match(text(node))
    if match:
        remaining = match.end()
        for t in node.xpath('.//w:t | .//m:t', namespaces=NS):
            count = min(remaining, len(t.text or ''))
            t.text = (t.text or '')[count:]
            remaining -= count
            if not remaining:
                break
    return node


def clean_math(node):
    # Default MathML namespace, no XML prefixes in HTML.
    result = E.Element(E.QName(node).localname)
    for k, v in node.attrib.items():
        if not k.startswith('{'):
            result.set(k, v)
    result.text = node.text
    for c in node:
        result.append(clean_math(c))
        result[-1].tail = c.tail
    return result


def write_changed(path, data):
    if not path.exists() or path.read_bytes() != data:
        path.write_bytes(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--xslt', required=True)
    args = parser.parse_args()
    transform = E.XSLT(E.parse(args.xslt))
    (OUT / 'assets').mkdir(parents=True, exist_ok=True)
    raw_assets = ROOT / 'tmp/word-import/media'
    raw_assets.mkdir(parents=True, exist_ok=True)
    tasks, sources, issues, audit = [], [], [], []
    for path in sorted((ROOT / 'Pensum').glob('[1-8].*/*.docx')):
        if path.name.startswith('~$'):
            continue
        topic_no, doc_no = int(path.parent.name[0]), int(path.name.split('.')[0])
        doc_id = f'word-{topic_no}-{doc_no}'
        title = re.sub(r'^\d+\.\s*', '', path.stem)
        source = {'id': doc_id, 'topic': TOPICS[topic_no - 1], 'title': title,
                  'file': str(path.relative_to(ROOT)), 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
        sources.append(source)
        with ZipFile(path) as archive:
            document = E.fromstring(archive.read('word/document.xml'))
            # Symbol-font decimal digits/punctuation in the geometry key use PUA
            # codepoints. Decode only these known glyphs, not arbitrary symbols.
            for run_text in document.xpath('.//w:t | .//m:t', namespaces=NS):
                run_text.text = ''.join(chr(ord(c)-0xf000) if 0xf020 <= ord(c) <= 0xf03f else '°' if c == '\uf0b0' else c for c in run_text.text or '')
            relationships = {r.get('Id'): r.get('Target') for r in E.fromstring(archive.read('word/_rels/document.xml.rels'))}

            def render(node):
                tag = E.QName(node).localname
                if tag in ('pPr', 'rPr', 'sectPr', 'oMathParaPr', 'del'):
                    return ''
                if tag == 'AlternateContent':
                    # Office supplies equivalent Choice/Fallback drawings.
                    return render(node[0]) if len(node) else ''
                if tag == 'oMath':
                    math = clean_math(transform(node).getroot())
                    math.set('xmlns', 'http://www.w3.org/1998/Math/MathML')
                    return E.tostring(math, encoding='unicode', method='xml')
                if tag == 't':
                    return html.escape(node.text or '').replace('\uf0b0', '°')
                if tag == 'tab':
                    return ' '
                if tag == 'br':
                    return '<br>'
                if tag in ('blip', 'imagedata'):
                    ref = node.get('{'+NS['r']+'}embed') or node.get('{'+NS['r']+'}id')
                    if not ref:
                        return ''
                    target = relationships[ref]
                    data = archive.read('word/' + target)
                    name = hashlib.sha256(data).hexdigest()[:20] + Path(target).suffix.lower()
                    if Path(name).suffix not in ('.png', '.jpg', '.jpeg', '.gif', '.svg'):
                        write_changed(raw_assets / name, data)
                        converted = OUT / 'assets' / (Path(name).stem + '.svg')
                        if not converted.exists():
                            issues.append({'source': doc_id, 'asset': name, 'issue': 'convert-vector'})
                        name = converted.name
                    else:
                        write_changed(OUT / 'assets' / name, data)
                    formula_class = ' class="word-formula-image"' if Path(target).suffix.lower() == '.wmf' else ''
                    return f'<img{formula_class} src="./tasks/word/assets/{name}" alt="Figur eller formel fra facitlisten" loading="lazy">'
                inner = ''.join(render(c) for c in node)
                if tag == 'p':
                    return '<p>' + inner + '</p>' if inner.strip() else ''
                if tag == 'r':
                    position = node.find('w:rPr/w:vertAlign', NS)
                    if position is not None:
                        alignment = position.get('{'+NS['w']+'}val')
                        if alignment in ('superscript', 'subscript'):
                            t = 'sup' if alignment == 'superscript' else 'sub'
                            return f'<{t}>{inner}</{t}>'
                return inner

            groups, keys = {}, {}
            mode, current = None, None
            for paragraph in document.xpath('.//w:body//w:p[not(ancestor::w:txbxContent)]', namespaces=NS):
                value = text(paragraph).strip()
                if value.startswith('Opgaver uden hjælpemidler'):
                    mode, current = 'no', None
                    continue
                if value.startswith('Opgaver med hjælpemidler'):
                    mode, current = 'yes', None
                    continue
                if value.startswith('Facitliste'):
                    mode, current = 'key', None
                    continue
                if mode is None:
                    continue
                match = MARKER.match(value)
                if match:
                    current = match[1].lower()
                    dest = keys if mode == 'key' else groups
                    if current in dest:
                        raise ValueError(f'Duplicate marker: {path} {mode} {current}')
                    dest[current] = {'nodes': [], 'aids': mode == 'yes'}
                if current:
                    (keys if mode == 'key' else groups)[current]['nodes'].append(paragraph)

            for number, group in groups.items():
                task_id = doc_id + '-' + number
                questions = [text(without_marker(n) if i == 0 else n).strip() for i, n in enumerate(group['nodes'])]
                parts, part_questions = [], []
                for question in questions:
                    match = PART.match(question)
                    if match:
                        # Difficulty and time are initial estimates, reviewed in the audit.
                        complex_part = bool(re.search(r'undersøg|gør rede|forklar|begrund|vis,|størst|mindst|maksim|minimum|optimer', question, re.I))
                        advanced = bool(re.search(r'størst|mindst|maksim|minimum|optimer', question, re.I))
                        difficulty = 3 if advanced else 2 if complex_part or len(question) > 160 else 1
                        points = 5 * difficulty
                        parts.append({'id': match[1], 'points': points, 'type': 'text', 'difficulty': difficulty})
                        part_questions.append(question)
                if not parts:
                    issues.append({'task': task_id, 'issue': 'no-parts', 'question': '\n'.join(questions)})
                    continue
                if len({p['id'] for p in parts}) != len(parts):
                    raise ValueError(f'Duplicate subquestions: {task_id}')
                key = keys.get(number)
                if not key:
                    issues.append({'task': task_id, 'issue': 'missing-key'})
                key_nodes = [without_marker(n) if i == 0 else n for i, n in enumerate(key['nodes'])] if key else []
                solution = ''.join(render(n) for n in key_nodes)
                if not solution.strip():
                    issues.append({'task': task_id, 'issue': 'empty-key'})
                # Infer scalar answers only when the key has exactly one nonempty
                # paragraph per subquestion, or one paragraph for the only part.
                # Proofs, graphs, structured expressions and ambiguous groupings
                # remain manual. The full original key is always kept together.
                key_text = ' '.join(text(n).strip() for n in key_nodes).strip()
                nonempty = [n for n in key_nodes if render(n).strip()]
                if len(nonempty) == len(parts):
                    for part, question, answer_node in zip(parts, part_questions, nonempty):
                        answer_text = text(answer_node).strip()
                        structured = answer_node.xpath('.//m:f | .//m:sSup | .//m:sSub | .//m:rad | .//m:m | .//m:eqArr | .//m:acc | .//m:d | .//w:vertAlign | .//w:drawing | .//w:pict | .//w:object', namespaces=NS)
                        numeric = re.fullmatch(r'(?:[a-zA-Z]\s*=\s*)?([−-]?\d+(?:[,.]\d+)?)(?:\s*(?:cm|mm|m|km|meter|sekund(?:er)?|minut(?:ter)?|timer?|år|gram|kg|liter|uger|døgn|°|%))?', answer_text)
                        if not numeric or structured or re.search(r'tegn|skits|forklar|fortolk|tolkning|gør rede|vis,|undersøg|og bestem|og beregn', question, re.I):
                            continue
                        value = numeric[1].replace('−', '-').replace(',', '.')
                        decimals = len(value.split('.')[1]) if '.' in value else 0
                        part.update(type='number', answer=float(value), tolerance=0.5*10**(-decimals)+1e-9 if decimals else 1e-9)
                        if answer_text.endswith('%'):
                            part['percent'] = True
                total = sum(p['points'] for p in parts)
                tasks.append({'id': task_id, 'version': 1, 'sourceKind': 'word', 'sourceId': doc_id,
                              'topic': source['topic'], 'module': f'{MODULES[topic_no-1]}.{doc_no}',
                              'title': title, 'sourceNumber': number, 'aids': group['aids'],
                              'difficulty': max(p['difficulty'] for p in parts),
                              'minutes': total * 1.2, 'parts': parts, 'solution': solution})
                audit.append({'id': task_id, 'questions': questions, 'keyText': key_text, 'parts': parts})
            extras = set(keys) - set(groups)
            if extras:
                issues.append({'source': doc_id, 'issue': 'unmatched-keys', 'numbers': sorted(extras)})
    payload = '// Generated by scripts/import-word-bank.py. No question text.\n'
    payload += 'export const wordSources = ' + json.dumps(sources, ensure_ascii=False, indent=2) + ';\n'
    payload += 'export const wordTasks = ' + json.dumps(tasks, ensure_ascii=False, indent=2) + ';\n'
    write_changed(OUT / 'catalog.js', payload.encode())
    (ROOT / 'tmp/word-import/audit.json').write_text(json.dumps(audit, ensure_ascii=False, indent=2))
    (ROOT / 'tmp/word-import/issues.json').write_text(json.dumps(issues, ensure_ascii=False, indent=2))
    print(json.dumps({'documents': len(sources), 'tasks': len(tasks), 'parts': sum(len(t['parts']) for t in tasks), 'issues': issues}, ensure_ascii=False, indent=2))
    if issues:
        raise SystemExit('Resolve import issues before publishing the generated catalog.')


if __name__ == '__main__':
    main()
