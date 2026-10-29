"""Componentes comuns dos mockups AssocIA (HTML -> PNG).

Estilo copiado dos mockups originais: Plus Jakarta Sans, fundo bege, cartões brancos
arredondados, verde escuro como cor principal, botões pretos em pílula.
"""

FONT = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"

CSS = """
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#EAE8E2;--card:#fff;--ink:#1F1F23;--mut:#6B6B6B;--mut2:#8A8A86;--line:#E3E0D8;
--g:#46695A;--g2:#2F5A3A;--gl:#E4EEE6;--gm:#A8C9B0;--red:#A3170F;--redl:#F4DEDC;--cream:#F5EDD8;--creamt:#6B5420;
--lil:#B8BCD9;--lilt:#4A4F7A;--blue:#5A5F86}
html,body{background:var(--bg);width:1440px}
body{font-family:'Plus Jakarta Sans',sans-serif;color:var(--ink);font-size:15px;line-height:1.35;-webkit-font-smoothing:antialiased}
svg{flex:none}
.ic{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ic.s{width:16px;height:16px}.ic.l{width:24px;height:24px}
/* estrutura da app */
.app{position:relative;min-height:900px;padding:32px 32px 56px 248px}
.logo-m{position:absolute;left:96px;top:30px;width:58px}
.side{position:absolute;left:96px;top:96px;width:56px;background:#fff;border-radius:28px;padding:6px 0;display:flex;flex-direction:column;align-items:center;gap:4px}
.side .it{width:44px;height:44px;border-radius:22px;display:flex;align-items:center;justify-content:center;color:var(--ink);position:relative}
.side .it.on{background:var(--ink);color:#fff}
.side .it .dot{position:absolute;top:6px;right:6px;min-width:15px;height:15px;border-radius:8px;background:var(--red);color:#fff;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center}
.side .it .soon{position:absolute;bottom:2px;right:-2px;font-size:8px;font-weight:700;background:var(--cream);color:var(--creamt);border-radius:6px;padding:1px 4px;letter-spacing:.2px}
.me{position:absolute;left:100px;bottom:28px;width:46px;height:46px;border-radius:23px;background:var(--gm);color:#1d3a2a;font-weight:600;display:flex;align-items:center;justify-content:center;font-size:14px}
.top{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;margin-bottom:24px;min-height:62px}
.top h1{font-size:28px;font-weight:600;letter-spacing:-.3px}
.top .sub{color:var(--mut);margin-top:4px;font-size:15px}
.tools{display:flex;align-items:center;gap:12px}
.search{width:270px;height:48px;background:#fff;border-radius:24px;display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 18px;color:var(--mut2);font-size:13px}
.search i{width:36px;height:36px;border-radius:18px;background:var(--ink);color:#fff;display:flex;align-items:center;justify-content:center}
.bell{width:48px;height:48px;border-radius:24px;background:#fff;display:flex;align-items:center;justify-content:center;position:relative}
.nb{width:36px;height:36px;border-radius:18px;background:#EAE8E2;display:flex;align-items:center;justify-content:center}
.bell:after{content:'';position:absolute;top:11px;right:12px;width:8px;height:8px;border-radius:4px;background:var(--red)}
/* blocos */
.card{background:#fff;border-radius:22px;padding:24px}
.card.out{border:1.5px solid var(--g)}
.card h2{font-size:18px;font-weight:600;margin-bottom:14px}
.card h3{font-size:16px;font-weight:600}
.mut{color:var(--mut)}.sm{font-size:13px}.xs{font-size:12px}
.row{display:flex;align-items:center;gap:12px}.col{display:flex;flex-direction:column}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:20px}.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
.between{justify-content:space-between}.wrap{flex-wrap:wrap}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 24px;border-radius:22px;background:var(--ink);color:#fff;font-weight:600;font-size:14px;font-family:inherit;border:0;white-space:nowrap}
.btn.sec{background:#fff;color:var(--ink);border:1.5px solid #D8D5CC}
.btn.gr{background:var(--g)}
.btn.dg{background:#fff;color:var(--red);border:1.5px solid var(--red)}
.btn.sm{height:36px;padding:0 16px;font-size:13px}
.btn.lg{height:52px;padding:0 32px;font-size:15px}
.pill{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:12px;font-size:12px;font-weight:600;white-space:nowrap;background:var(--gl);color:var(--g2)}
.pill.red{background:var(--redl);color:var(--red)}.pill.cream{background:var(--cream);color:var(--creamt)}
.pill.gray{background:#E9E7E1;color:#5A5A56}.pill.dark{background:var(--ink);color:#fff}.pill.lil{background:#E3E5F2;color:var(--lilt)}
.pill.out{background:#fff;border:1.2px solid var(--blue);color:var(--blue);font-weight:500}
.ia{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 11px;border-radius:13px;border:1.2px solid var(--blue);color:var(--blue);font-size:12px;font-weight:500;background:#fff;white-space:nowrap}
.src{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 11px;border-radius:13px;background:var(--gl);color:var(--g2);font-size:12px;font-weight:600;white-space:nowrap}
.alert{display:flex;align-items:center;justify-content:space-between;gap:20px;background:var(--redl);color:var(--red);border-radius:18px;padding:18px 24px;margin-bottom:20px}
.alert b{font-weight:600;font-size:16px}.alert .sm{margin-top:2px}
.note{display:flex;gap:12px;align-items:flex-start;border-radius:16px;padding:16px 20px;background:var(--cream);color:var(--creamt);font-size:14px}
.note.gr{background:var(--gl);color:var(--g2)}.note.gy{background:#E4E1DA;color:#5A5A56}
.field{margin-bottom:18px}.field label{display:block;font-size:13px;font-weight:600;margin-bottom:6px}
.inp{height:46px;border:1.2px solid #D8D5CC;border-radius:23px;padding:0 18px;display:flex;align-items:center;gap:10px;font-size:14px;background:#fff;color:var(--ink);justify-content:space-between}
.inp.dis{background:#EAE8E2}.inp .ph{color:var(--mut2)}
.hint{font-size:12px;color:var(--mut2);margin-top:6px}
.chk{width:20px;height:20px;border-radius:6px;border:1.5px solid #BDBAB0;display:inline-flex;align-items:center;justify-content:center;background:#fff;color:#fff}
.chk.on{background:var(--g);border-color:var(--g)}
.chk.r{border-radius:50%}
.tog{width:44px;height:26px;border-radius:13px;background:#CFCCC3;position:relative}
.tog:after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:10px;background:#fff}
.tog.on{background:var(--g)}.tog.on:after{left:21px}
.tabs{display:flex;gap:28px;border-bottom:1px solid #D8D5CC;margin-bottom:22px}
.tabs a{padding:8px 0 12px;font-size:14px;color:var(--mut);font-weight:500}
.tabs a.on{color:var(--g);font-weight:600;border-bottom:2px solid var(--g)}
.chips{display:flex;gap:10px;flex-wrap:wrap}
.chip{height:40px;padding:0 20px;border-radius:20px;background:#fff;border:1.2px solid #D8D5CC;display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:500}
.chip.on{background:var(--g);color:#fff;border-color:var(--g)}.chip.sel{background:var(--gl);border-color:var(--g);color:var(--g2)}
.av{width:36px;height:36px;border-radius:18px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;background:var(--gm);color:#1d3a2a;flex:none}
.av.d{background:var(--g);color:#fff}.av.l{background:var(--lil);color:#2d3159}.av.c{background:#DCE8DE;color:#2F5A3A}.av.y{background:var(--cream);color:var(--creamt)}
.av.s{width:28px;height:28px;font-size:10px}
table{width:100%;border-collapse:collapse}
th{font-size:11px;font-weight:600;letter-spacing:.8px;text-transform:uppercase;color:var(--mut2);text-align:left;padding:14px 20px}
td{padding:16px 20px;font-size:14px;border-top:1px solid #EEECE6;vertical-align:middle}
.tbl{background:#fff;border-radius:22px;overflow:hidden}
.stat{background:#fff;border-radius:22px;padding:20px 22px}
.stat .l{display:flex;align-items:center;gap:12px;color:var(--mut);font-size:14px}
.stat .l i{width:38px;height:38px;border-radius:19px;background:var(--gl);display:flex;align-items:center;justify-content:center;color:var(--g)}
.stat .l i.y{background:var(--cream);color:var(--creamt)}.stat .l i.p{background:#E3E5F2;color:var(--lilt)}
.stat .n{font-size:32px;font-weight:600;margin-top:10px;letter-spacing:-.5px}.stat .n.red{color:var(--red)}
.stat .d{font-size:13px;color:var(--mut);margin-top:2px}
.date{width:56px;height:50px;border-radius:14px;background:#EFEDE7;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;font-size:20px;line-height:1}
.date small{font-size:10px;font-weight:600;color:var(--mut);margin-top:3px;letter-spacing:.5px}.date.red{color:var(--red)}
.li{display:flex;align-items:center;gap:16px;padding:14px 0;border-top:1px solid #EEECE6}.li:first-of-type{border-top:0}
.prog{height:5px;border-radius:3px;background:#E2E8E3;overflow:hidden;width:100%}.prog i{display:block;height:100%;background:var(--g)}
.hl{height:1px;background:#EEECE6;margin:18px 0}
.ph-line{font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:var(--mut2)}
.hero{font-size:44px;font-weight:700;line-height:1.1;letter-spacing:-1px}
"""

ICONS = {
 'grid':'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 'cal':'<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/>',
 'doc':'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
 'ticket':'<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M13 6v12" stroke-dasharray="2 2.5"/>',
 'users':'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.4c2 .7 3.5 2.5 3.5 5.6"/>',
 'wallet':'<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M16 13.5h.01"/>',
 'clip':'<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1M9 11h.01M9 15h.01M12.5 11H16M12.5 15H16"/>',
 'ucheck':'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6 1.5 0 2.8.4 3.9 1.1"/><path d="m15 18 2 2 4-4.5"/>',
 'chat':'<path d="M21 12a8.5 8.5 0 0 1-12.5 7.5L3 21l1.6-5A8.5 8.5 0 1 1 21 12z"/>',
 'sliders':'<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
 'search':'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 'bell':'<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
 'check':'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 'shield':'<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
 'spark':'<path d="M12 3c.6 4.7 2.3 6.4 7 7-4.7.6-6.4 2.3-7 7-.6-4.7-2.3-6.4-7-7 4.7-.6 6.4-2.3 7-7z"/><path d="M19 17v4M17 19h4"/>',
 'mail':'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 8 8 6 8-6"/>',
 'lock':'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 'bld':'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h.01M13 7h.01M9 11h.01M13 11h.01M9 15h.01M13 15h.01M10 21v-3h4v3"/>',
 'pin':'<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
 'clock':'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 'up':'<path d="M12 16V4M7 9l5-5 5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
 'chl':'<path d="m15 5-7 7 7 7"/>','chr':'<path d="m9 5 7 7-7 7"/>','chd':'<path d="m5 9 7 7 7-7"/>',
 'x':'<path d="M6 6l12 12M18 6 6 18"/>','plus':'<path d="M12 5v14M5 12h14"/>',
 'phone':'<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
 'flag':'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 'warn':'<path d="M12 3 2 20h20z"/><path d="M12 10v4.500M12 17.500h.01"/>',
 'info':'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
 'help':'<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 .9-1 1.700M12 17h.01"/>',
 'card':'<rect x="2.500" y="5" width="19" height="14" rx="3"/><path d="M2.500 10h19M6 15h4"/>',
 'pen':'<path d="M4 20l1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L8 19z"/>',
 'hist':'<path d="M3.500 12a8.500 8.500 0 1 0 2.500-6M3 4v4h4"/><path d="M12 8v4l3 2"/>',
 'book':'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
 'trash':'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
 'grip':'<path d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01"/>',
 'link':'<path d="M10 14a4 4 0 0 0 5.500 0l3-3a4 4 0 0 0-5.600-5.600l-1 1M14 10a4 4 0 0 0-5.500 0l-3 3A4 4 0 0 0 11 18.600l1-1"/>',
 'map':'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
 'dl':'<path d="M12 4v12M7 11l5 5 5-5M4 19h16"/>',
 'send':'<path d="M21 3 3 10.500l7 3 3 7z"/><path d="m10 13.500 11-10.500"/>',
 'key':'<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>',
 'dots':'<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
 'bar':'<path d="M5 20V10M12 20V4M19 20v-7"/>',
 'home':'<path d="M3 11 12 3l9 8M5 9.500V21h14V9.500"/>',
}

def ic(name, cls=''):
    return f'<svg class="ic {cls}" viewBox="0 0 24 24">{ICONS[name]}</svg>'

LOGO = 'assets/logo-completo.png'
MARK = 'assets/logo-marca.png'

DIRECAO_MENU = [('grid','painel'),('cal','calendario'),('doc','documentos'),('ticket','eventos'),('users','socios'),
                ('wallet','tesouraria'),('clip','burocracias'),('ucheck','utilizadores'),('chat','assistente'),('sliders','definicoes')]
MESA_MENU = [('grid','painel'),('cal','calendario'),('doc','documentos'),('home','ag'),('users','socios'),('clip','burocracias'),('sliders','definicoes')]
COLAB_MENU = [('grid','painel'),('cal','calendario'),('ticket','eventos'),('users','socios'),('sliders','definicoes')]
ADMIN_MENU = [('grid','painel'),('users','contas'),('map','concelhos'),('clip','regras'),('shield','base')]
CAMARA_MENU = [('grid','painel'),('book','regras')]

def side(menu, on, badge_doc=True):
    out = ''
    for icon, key in menu:
        cls = 'it on' if key == on else 'it'
        extra = ''
        if key == 'documentos' and badge_doc:
            extra = '<span class="dot">3</span>'
        if key in ('tesouraria', 'assistente'):
            extra = '<span class="soon">breve</span>'
        out += f'<div class="{cls}">{ic(icon, "")}{extra}</div>'
    return f'<img class="logo-m" src="{MARK}"><div class="side">{out}</div>'

def top(title, sub='', actions='', search=True):
    s = ''
    if search:
        s = f'<div class="search">Pesquisar…<i>{ic("search","s")}</i></div><div class="bell">{ic("bell")}</div>'
    subh = f'<div class="sub">{sub}</div>' if sub else ''
    return f'<div class="top"><div><h1>{title}</h1>{subh}</div><div class="tools">{actions}{s}</div></div>'

def page(body, menu=None, on=None, initials='IM', height=None, extra_css='', pad_left=True, badge_doc=True):
    sidebar = side(menu, on, badge_doc) if menu else ''
    me = f'<div class="me">{initials}</div>' if menu else ''
    padl = '' if pad_left else '.app{padding-left:32px}'
    return f'''<!doctype html><html lang="pt-PT"><head><meta charset="utf-8">
<link rel="stylesheet" href="{FONT}"><style>{CSS}{padl}{extra_css}</style></head>
<body><div class="app">{sidebar}{body}{me}</div></body></html>'''

def split(title_html, bullets, form_html, width=480):
    """Ecrãs de acesso: painel bege à esquerda e formulário à direita."""
    li = ''.join(f'<div class="row" style="gap:14px;margin-bottom:16px;font-size:16px"><span class="chk on r" style="width:30px;height:30px">{ic("check","s")}</span>{b}</div>' for b in bullets)
    return f'''<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><link rel="stylesheet" href="{FONT}"><style>{CSS}
.sp{{display:flex;min-height:900px}}
.sp .lp{{width:576px;background:#EAE8E2;position:relative;padding:64px}}
.sp .lp img{{width:210px}}
.sp .lp .t{{position:absolute;left:64px;right:48px;top:350px}}
.sp .lp .t h1{{font-size:44px;font-weight:700;color:#46695A;line-height:1.12;letter-spacing:-1px;margin-bottom:34px}}
.sp .lp .t h1 em{{font-style:normal;color:#A8C9B0}}
.sp .lp .f{{position:absolute;left:64px;bottom:60px;font-size:13px;color:#BDBAB0}}
.sp .rp{{flex:1;background:#fff;padding:0 190px 0 192px;display:flex;flex-direction:column;justify-content:center}}
.sp .rp h2{{font-size:34px;font-weight:700;color:#46695A;letter-spacing:-.6px;margin-bottom:10px}}
.sp .rp .btn{{width:100%}}
body,html{{background:#fff}}
</style></head><body><div class="sp"><div class="lp"><img src="{LOGO}"><div class="t">{title_html}{li}</div><div class="f">Menos papelada, mais associação!</div></div><div class="rp">{form_html}</div></div></body></html>'''
