"""Gera os PNG dos mockups a partir dos módulos p_*.py.

Uso:  python build.py            (todos)
      python build.py A4 B1      (só os indicados, pelo prefixo do nome)
Requer Microsoft Edge ou Google Chrome instalado e ligação à internet (tipo de letra).
Os HTML e os PNG ficam em ../ (PNG) e html/ (HTML).
"""
import importlib, subprocess, sys, shutil, pathlib, tempfile
from PIL import Image
import numpy as np

AQUI = pathlib.Path(__file__).parent
DESTINO = AQUI.parent
HTML = AQUI / 'html'
MODULOS = ['p_a', 'p_b1', 'p_b2', 'p_b3', 'p_cd']
NAVEGADORES = [
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
]
BG = (0xEA, 0xE8, 0xE2)


def navegador():
    for n in NAVEGADORES:
        if pathlib.Path(n).exists():
            return n
    raise SystemExit('Edge ou Chrome não encontrado')


def paginas():
    tudo = {}
    for m in MODULOS:
        try:
            tudo.update(importlib.import_module(m).PAGES)
        except ModuleNotFoundError as e:
            if e.name != m:
                raise
    return tudo


def render(nome, html, nav):
    HTML.mkdir(exist_ok=True)
    f = HTML / f'{nome}.html'
    f.write_text(html, encoding='utf-8')
    (HTML / 'assets').mkdir(exist_ok=True)
    for a in (AQUI / 'assets').glob('*.png'):
        shutil.copy(a, HTML / 'assets' / a.name)
    alt = 4200
    tmp = pathlib.Path(tempfile.mkdtemp()) / 'x.png'
    subprocess.run([nav, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                    f'--screenshot={tmp}', f'--window-size=1440,{alt}', '--virtual-time-budget=15000',
                    f.as_uri()], check=True, capture_output=True, timeout=120)
    im = Image.open(tmp).convert('RGB')
    a = np.asarray(im).astype(int)
    fundo = a[-1, 700]
    # altura = última linha que difere do fundo da página (+ margem)
    dif = (np.abs(a[:, 600:] - fundo).sum(axis=2) > 12).any(axis=1)
    ys = np.nonzero(dif)[0]
    fim = int(ys.max()) + 56 if len(ys) else 900
    fim = max(900, min(fim, alt)) if not nome.startswith(('B20', 'B21')) else max(1400, min(fim, alt))
    if nome.startswith(('B20', 'B21')):
        im.crop((440, 0, 1000, 1000)).save(DESTINO / f'{nome}.png'); return 1000
    im.crop((0, 0, 1440, fim)).save(DESTINO / f'{nome}.png')
    return fim


if __name__ == '__main__':
    nav = navegador()
    todas = paginas()
    alvo = sys.argv[1:]
    for nome, html in todas.items():
        if alvo and not any(nome.startswith(p) for p in alvo):
            continue
        print(nome, render(nome, html, nav), flush=True)
