"""Day 11 tests: parse the participant's index.html and check its structure and accessibility.

No browser: the standard library's html.parser builds a small tree, and each test reads it.
"""
import sys
from html.parser import HTMLParser
from pathlib import Path

VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
FIELDS = {'input', 'select', 'textarea'}
NOT_FIELDS = {'hidden', 'submit', 'button', 'reset', 'image'}
VAGUE_LINKS = {'ici', 'clique ici', 'cliquez ici', 'cliquer ici', 'lien', 'ce lien', 'en savoir plus', 'plus', 'voir', 'là'}


class Node:
    def __init__(self, tag, attrs, line, parent=None):
        self.tag = tag
        self.attrs = attrs
        self.line = line
        self.parent = parent
        self.children = []
        self.text = []

    def get(self, name):
        return self.attrs.get(name)

    def walk(self):
        for child in self.children:
            yield child
            yield from child.walk()

    def find_all(self, *tags):
        return [n for n in self.walk() if n.tag in tags]

    def inner_text(self):
        parts = list(self.text)
        for child in self.children:
            parts.append(child.inner_text())
            if child.tag == 'img' and child.get('alt'):
                parts.append(child.get('alt'))
        return ' '.join(' '.join(parts).split())

    def ancestors(self):
        n = self.parent
        while n is not None:
            yield n
            n = n.parent

    def __str__(self):
        attrs = ''.join(f' {k}="{v}"' if v is not None else f' {k}' for k, v in self.attrs.items())
        return f'<{self.tag}{attrs}> (ligne {self.line})'


class Parser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node('#document', {}, 0)
        self.current = self.root
        self.doctype = None
        self.nesting = []  # problems with closing tags

    def handle_decl(self, decl):
        if self.doctype is None:
            self.doctype = decl

    def handle_starttag(self, tag, attrs):
        node = Node(tag, {k: v for k, v in attrs}, self.getpos()[0], self.current)
        self.current.children.append(node)
        if tag not in VOID:
            self.current = node

    def handle_startendtag(self, tag, attrs):
        node = Node(tag, {k: v for k, v in attrs}, self.getpos()[0], self.current)
        self.current.children.append(node)
        if tag not in VOID:
            self.nesting.append(f'<{tag} /> ligne {self.getpos()[0]} : seuls les éléments vides (img, input, meta…) peuvent s\'écrire ainsi')

    def handle_endtag(self, tag):
        line = self.getpos()[0]
        if tag in VOID:
            return
        if self.current.tag == tag:
            self.current = self.current.parent
            return
        open_tags = [n.tag for n in [self.current, *self.current.ancestors()]]
        if tag in open_tags:
            self.nesting.append(f'</{tag}> ligne {line} : la balise <{self.current.tag}> ouverte ligne {self.current.line} n\'est pas fermée avant')
            while self.current.tag != tag:
                self.current = self.current.parent
            self.current = self.current.parent
        else:
            self.nesting.append(f'</{tag}> ligne {line} : aucune balise <{tag}> ouverte à fermer')

    def handle_data(self, data):
        self.current.text.append(data)

    def close(self):
        super().close()
        n = self.current
        while n is not self.root and n is not None:
            self.nesting.append(f'<{n.tag}> ouverte ligne {n.line} n\'est jamais fermée')
            n = n.parent


# ---------- tests ----------

def t_head(doc, parser):
    problems = []
    if not parser.doctype or parser.doctype.strip().lower() != 'doctype html':
        problems.append('la première ligne doit être `<!DOCTYPE html>`')
    html = doc.find_all('html')
    if not html or not (html[0].get('lang') or '').lower().startswith('fr'):
        problems.append('`<html lang="fr">` : la langue de la page, pour les lecteurs d\'écran et les traducteurs')
    head = doc.find_all('head')
    metas = head[0].find_all('meta') if head else []
    if not any((m.get('charset') or '').lower() == 'utf-8' for m in metas):
        problems.append('`<meta charset="utf-8">` dans le <head>')
    if not any((m.get('name') or '').lower() == 'viewport' and 'width=device-width' in (m.get('content') or '').replace(' ', '')
               for m in metas):
        problems.append('`<meta name="viewport" content="width=device-width, initial-scale=1">` dans le <head>, pour les téléphones')
    titles = head[0].find_all('title') if head else []
    if not titles or not titles[0].inner_text():
        problems.append('un `<title>` non vide dans le <head> : c\'est le nom de l\'onglet')
    if problems:
        raise AssertionError('Il manque :\n' + '\n'.join(f'- {p}' for p in problems))


def t_nesting(doc, parser):
    if parser.nesting:
        raise AssertionError('Des balises mal fermées ou mal imbriquées :\n' + '\n'.join(f'- {p}' for p in parser.nesting[:8]))


def t_structure(doc, parser):
    problems = []
    body = doc.find_all('body')
    if not body:
        raise AssertionError('pas de <body>.')
    body = body[0]
    for tag, what in (('header', 'l\'en-tête de la page'), ('main', 'le contenu principal'), ('footer', 'le pied de page')):
        if not body.find_all(tag):
            problems.append(f'pas de <{tag}> pour {what}')
    if len(body.find_all('main')) > 1:
        problems.append('un seul <main> par page')
    h1 = body.find_all('h1')
    if len(h1) != 1:
        problems.append(f'exactement un <h1>, le titre de la page : il y en a {len(h1)}')
    previous = 0
    for h in body.find_all('h1', 'h2', 'h3', 'h4', 'h5', 'h6'):
        level = int(h.tag[1])
        if level > previous + 1:
            problems.append(f'<{h.tag}> « {h.inner_text()} » ligne {h.line} vient après ' +
                            (f'un <h{previous}>' if previous else 'aucun titre') + ' : on ne saute pas de niveau')
            break
        previous = level
    forms = body.find_all('form')
    if forms and not any(a.tag == 'main' for a in forms[0].ancestors()):
        problems.append('le <form> doit être dans le <main>')
    if problems:
        raise AssertionError('La structure :\n' + '\n'.join(f'- {p}' for p in problems))


def t_images(doc, parser):
    imgs = doc.find_all('img')
    if not imgs:
        raise AssertionError('la page doit garder l\'image du sapin.')
    missing = [str(i) for i in imgs if i.get('alt') is None]
    if missing:
        raise AssertionError('Chaque <img> a un attribut alt (vide si l\'image est décorative) :\n' + '\n'.join(f'- {m}' for m in missing))
    if not any((i.get('alt') or '').strip() for i in imgs):
        raise AssertionError('Le sapin n\'est pas décoratif ici : décris-le dans son alt.')


def field(form, name):
    found = [n for n in form.walk() if n.tag in FIELDS and n.get('name') == name]
    return found[0] if found else None


def t_form(doc, parser):
    forms = doc.find_all('form')
    if len(forms) != 1:
        raise AssertionError(f'Il faut un <form> (un seul) autour des champs : il y en a {len(forms)}.')
    form = forms[0]
    problems = []

    def need(name, check, what):
        f = field(form, name)
        if f is None:
            problems.append(f'pas de champ name="{name}" dans le <form>')
        elif not check(f):
            problems.append(f'{f} : {what}')

    type_of = lambda f: (f.get('type') or 'text').lower() if f.tag == 'input' else f.tag
    need('prenom', lambda f: f.tag == 'input' and type_of(f) == 'text' and 'required' in f.attrs,
         'un <input type="text"> obligatoire (required)')
    need('age', lambda f: f.tag == 'input' and type_of(f) == 'number' and f.get('min') == '1' and f.get('max') == '12',
         'un <input type="number"> avec min="1" et max="12"')
    need('email', lambda f: f.tag == 'input' and type_of(f) == 'email' and 'required' in f.attrs,
         'un <input type="email"> obligatoire (required) : le téléphone affiche alors le clavier avec @')
    need('cadeau', lambda f: f.tag == 'select' and 'required' in f.attrs
         and sum(1 for o in f.find_all('option') if (o.get('value') or '').strip() and o.inner_text()) >= 4,
         'un <select> obligatoire (required) avec au moins 4 <option> (une par cadeau, chacune avec une value)')
    need('sage', lambda f: f.tag == 'input' and type_of(f) == 'checkbox', 'un <input type="checkbox">')
    if problems:
        raise AssertionError('Le formulaire :\n' + '\n'.join(f'- {p}' for p in problems))


def label_of(doc, f):
    if (f.get('aria-label') or '').strip():
        return f.get('aria-label')
    for a in f.ancestors():
        if a.tag == 'label' and a.inner_text():
            return a.inner_text()
    fid = f.get('id')
    if fid:
        for label in doc.find_all('label'):
            if label.get('for') == fid and label.inner_text():
                return label.inner_text()
    return None


def t_labels(doc, parser):
    problems = []
    ids = {}
    for n in doc.walk():
        if n.get('id'):
            if n.get('id') in ids:
                problems.append(f'l\'id « {n.get("id")} » est utilisé deux fois (lignes {ids[n.get("id")]} et {n.line})')
            ids[n.get('id')] = n.line
    for label in doc.find_all('label'):
        target = label.get('for')
        if target and target not in ids:
            problems.append(f'<label for="{target}"> ligne {label.line} : aucun élément n\'a l\'id « {target} »')
    for f in doc.find_all(*FIELDS):
        if f.tag == 'input' and (f.get('type') or 'text').lower() in NOT_FIELDS:
            continue
        if not label_of(doc, f):
            hint = ' (un placeholder n\'est pas une étiquette : il disparaît dès qu\'on écrit)' if f.get('placeholder') else ''
            problems.append(f'{f} n\'a pas d\'étiquette : <label for="…">{hint}')
    if problems:
        raise AssertionError('Les étiquettes :\n' + '\n'.join(f'- {p}' for p in problems))


def t_actions(doc, parser):
    problems = []
    forms = doc.find_all('form')
    buttons = [b for b in (forms[0].find_all('button') if forms else []) if (b.get('type') or '').lower() == 'submit']
    if not buttons or not buttons[0].inner_text():
        problems.append('le <form> a un <button type="submit"> avec un texte, qu\'on atteint au clavier')
    for n in doc.walk():
        if n.get('onclick') is not None and n.tag not in ('button', 'a'):
            problems.append(f'{n} : un <{n.tag}> cliquable ne marche ni au clavier ni avec un lecteur d\'écran, utilise un <button>')
    for a in doc.find_all('a'):
        href = (a.get('href') or '').strip()
        text = (a.inner_text() or (a.get('aria-label') or '')).strip()
        if not href or href == '#':
            problems.append(f'{a} : un lien a une destination (href)')
        if not text:
            problems.append(f'{a} : un lien a un texte')
        elif text.lower().strip(' .!') in VAGUE_LINKS:
            problems.append(f'{a} : « {text} » ne dit pas où mène le lien, hors de sa phrase')
    footers = doc.find_all('footer')
    if footers and not footers[0].find_all('a'):
        problems.append('le <footer> a un lien vers le repo de l\'Advent of Skills')
    if problems:
        raise AssertionError('Les boutons et les liens :\n' + '\n'.join(f'- {p}' for p in problems))


TESTS = [
    ('l\'en-tête du document : doctype, langue, encodage, viewport, titre', t_head),
    ('les balises sont fermées et bien imbriquées', t_nesting),
    ('la structure : header, main, footer, un seul h1, pas de niveau de titre sauté', t_structure),
    ('les images ont un texte alternatif', t_images),
    ('le formulaire : les champs demandés, avec le bon type', t_form),
    ('chaque champ a une étiquette', t_labels),
    ('un vrai bouton pour envoyer, et des liens qui disent où ils mènent', t_actions),
]
LOAD_TEST = 'index.html existe et se lit'


def main():
    solution = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if solution is None or not solution.is_dir():
        print('Usage: test_page.py <solution-dir>', file=sys.stderr)
        return 2
    passed = failed = skipped = 0

    def report(name, err):
        nonlocal passed, failed
        if err is None:
            passed += 1
            print(f'✔ {name}')
        else:
            failed += 1
            print(f'✖ {name}')
            for line in str(err).split('\n'):
                print(f'  {line}')

    doc = parser = None
    path = solution / 'index.html'
    try:
        if not path.is_file():
            raise AssertionError('fichier index.html introuvable.')
        try:
            text = path.read_text(encoding='utf-8')
        except UnicodeDecodeError:
            raise AssertionError('index.html n\'est pas en UTF-8.') from None
        parser = Parser()
        parser.feed(text)
        parser.close()
        doc = parser.root
        report(LOAD_TEST, None)
    except AssertionError as err:
        report(LOAD_TEST, err)

    for name, fn in TESTS:
        if doc is None:
            skipped += 1
            print(f'﹣ {name} # SKIP index.html ne se lit pas')
            continue
        try:
            fn(doc, parser)
        except AssertionError as err:
            report(name, err)
        else:
            report(name, None)

    print(f'ℹ tests {len(TESTS) + 1}')
    print(f'ℹ pass {passed}')
    print(f'ℹ fail {failed}')
    print(f'ℹ skipped {skipped}')
    return 1 if failed or skipped else 0


if __name__ == '__main__':
    sys.exit(main())
