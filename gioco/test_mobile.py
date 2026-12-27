"""Eseguire con il server di prova avviato. Consultare README.md."""
import os
import sys
from playwright.sync_api import sync_playwright

cities = dict((pair[0][0], pair) for pair in [
    ('Ancona','Asti'), ('Bari','Bologna'), ('Como','Cagliari'),
    ('Dublino','Dubai'), ('Empoli','Enna'), ('Fano','Firenze'),
    ('Genova','Grosseto'), ('Helsinki','Hanoi'), ('Imola','Isernia'),
    ('Livorno','Lecce'), ('Milano','Modena'), ('Napoli','Novara'),
    ('Orvieto','Olbia'), ('Pesaro','Parma'), ('Quarto','Quarrata'),
    ('Roma','Rimini'), ('Siena','Savona'), ('Torino','Trento'),
    ('Urbino','Udine'), ('Venezia','Verona'), ('Zagabria','Zurigo')
])
url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    for silent in (False, True):
        pages = [browser.new_page(viewport={'width': w, 'height': 780},
                 is_mobile=True,has_touch=True) for w in (360,390)]
        a,b = pages
        for p,name in zip(pages,'AB'):
            p.set_default_timeout(8500)
            p.goto(url)
            p.fill('#name',name)
        a.tap('#new')
        a.fill('#rounds','2')
        a.fill('#categories','Città')
        a.tap('#create')
        code = a.inner_text('#game .row b').split()[-1]
        b.tap('#enter')
        b.fill('#code',code)
        b.tap('#join')
        a.locator('#game .panel').last.locator('.row').nth(1).wait_for()
        a.tap('[data-action=start]')
        letter = a.inner_text('.letter')
        words = cities[letter]
        for p,word in zip(pages,words):
            if silent:
                # Simula il valore presente nel campo senza evento input.
                p.eval_on_selector('#fields input','(el, word)=>el.value=word',word)
            else:
                p.locator('#fields input').press_sequentially(word)
            p.tap('#finish')
        a.wait_for_selector('[data-action=score]')
        print('Senza evento input' if silent else 'Digitazione normale',letter,words)
        print(a.inner_text('#game').split('Controllo risposte')[-1])
        a.tap('[data-action=score]')
        for p in pages:
            p.get_by_text('Classifica parziale',exact=True).wait_for()
            table = p.locator('#game .panel').first.inner_text()
            print(table)
            assert table.count('10 pt (+10)') == 2, table
            assert table.count('1. ')==2
            p.tap('#game details summary')
            assert p.inner_text('#game details').count('Unica') == 2
            p.close()
    browser.close()
