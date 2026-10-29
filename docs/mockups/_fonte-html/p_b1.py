"""B · Associação: painéis, calendário, documentos, eventos."""
from lib import *

PAGES = {}
D = DIRECAO_MENU

def stat(ico, label, n, d, cls='', ic_cls=''):
    return f'<div class="stat"><div class="l"><i class="{ic_cls}">{ic(ico)}</i>{label}</div><div class="n {cls}">{n}</div><div class="d">{d}</div></div>'

def prazo(dia, mes, tit, sub, pill, red=False):
    return f'<div class="li"><div class="date {"red" if red else ""}">{dia}<small>{mes}</small></div><div style="flex:1"><div style="font-weight:600">{tit}</div><div class="mut sm">{sub}</div></div><span class="pill {"red" if red else ""}">{pill}</span></div>'

# ---------- B1 painel da Direção ----------
def b1():
    body = f'''<div class="top"><div><h1>Bom dia, Inês</h1><div class="sub">Segunda-feira, 28 de setembro de 2026</div></div><div class="tools"><div class="search">Pesquisar…<i>{ic("search","s")}</i></div><div class="bell">{ic("bell")}</div></div></div>
<div class="alert"><div class="row" style="gap:14px">{ic("warn","l")}<div><b>A candidatura ao apoio pontual do IPDJ fecha daqui a 4 dias (2 de outubro)</b><div class="sm">Perfil responsável: Direção · Faltam 2 documentos: orçamento do projeto e declaração de não dívida</div></div></div><span class="btn sec sm" style="color:var(--red);border-color:var(--red)">Ver tarefa</span></div>
<div class="g4" style="margin-bottom:20px">{stat("cal","Prazos nos próximos 30 dias","6","2 com menos de 15 dias")}{stat("ticket","Licenças por tratar","6 de 10","Festa de Halloween · 31 out","", "y")}{stat("wallet","Quotas em atraso","12 sócios","de 84 sócios ativos","red","")}{stat("flag","Fim do mandato","15 mar 2027","Eleições a convocar em fevereiro")}</div>
<div style="display:grid;grid-template-columns:1fr 380px;gap:20px;align-items:start"><div class="card" style="padding:26px 28px"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">Próximos prazos</h2><span style="color:var(--g);font-weight:600;font-size:14px">Ver calendário</span></div>
{prazo(2,"OUT","Candidatura ao apoio pontual (PAJ)","IPDJ · Direção","4 dias",True)}{prazo(9,"OUT","Licença especial de ruído","Câmara Municipal do Sardoal · Direção","11 dias",True)}{prazo(16,"OUT","Seguro de responsabilidade civil","Seguradora · Direção e Colaborador","18 dias")}{prazo(30,"OUT","Enviar a convocatória da AG de 7 nov","Associação · Mesa da AG e Direção · da ata n.º 12","32 dias")}{prazo(31,"DEZ","Confirmação anual do RCBE","Portal do RCBE · Direção","94 dias")}</div>
<div class="col" style="gap:20px"><div class="card out"><span class="ia">{ic("spark","s")}Gerado por IA</span><h2 style="margin:12px 0 8px">Propostas da IA por confirmar</h2><p class="mut sm" style="margin-bottom:16px">A IA leu a ata n.º 12 (Assembleia Geral de 20 set) e encontrou 3 prazos. Nada entra no calendário sem a confirmação da direção.</p><div class="btn" style="width:100%">Rever 3 propostas</div></div>
<div class="card"><div class="ph-line">Próximo evento</div><h2 style="margin:8px 0 6px">Festa de Halloween com 3 DJs</h2><div class="row mut sm" style="gap:6px;margin-bottom:12px">{ic("pin","s")}31 out · Mercado Municipal do Sardoal</div><div class="row between xs" style="margin-bottom:6px"><span></span><span style="color:var(--g2);font-weight:600">4 de 10 tratadas</span></div><div class="prog"><i style="width:40%"></i></div><div style="color:var(--g);font-weight:600;margin-top:14px">Abrir checklist</div></div>
<div class="card"><h2>Atividade recente</h2><div class="li" style="border:0;padding:6px 0;align-items:flex-start"><span style="width:8px;height:8px;border-radius:4px;background:var(--gm);margin-top:6px"></span><div class="sm">A Câmara Municipal do Sardoal atualizou a regra da licença especial de ruído<div class="xs mut">Hoje, 9h12</div></div></div><div class="li" style="border:0;padding:6px 0;align-items:flex-start"><span style="width:8px;height:8px;border-radius:4px;background:var(--gm);margin-top:6px"></span><div class="sm">Inês Martins carregou a ata n.º 12<div class="xs mut">Ontem, 18h40</div></div></div><div class="li" style="border:0;padding:6px 0;align-items:flex-start"><span style="width:8px;height:8px;border-radius:4px;background:var(--gm);margin-top:6px"></span><div class="sm">Tiago Lopes (Direção) marcou o pedido de cedência do Mercado Municipal como tratado<div class="xs mut">Sexta-feira</div></div></div></div></div></div>'''
    return page(body, D, 'painel')
PAGES['B1-painel-direcao'] = b1()

# ---------- B2 painel Mesa da AG ----------
def b2():
    body = f'''<div class="top"><div><h1>Bom dia, Rui</h1><div class="sub">Segunda-feira, 28 de setembro de 2026 · Perfil Mesa da AG</div></div><div class="tools"><span class="btn sec">Carregar ata da AG</span><span class="btn">Nova convocatória</span><div class="bell">{ic("bell")}</div></div></div>
<div class="g4" style="margin-bottom:20px">{stat("home","Próxima AG","7 nov","21h00 · sede da associação")}{stat("mail","Convocatória a enviar até","30 out","Faltam 32 dias","", "y")}{stat("users","Sócios com direito a voto","72","Quota de 2026 em dia")}{stat("spark","Propostas da IA por confirmar","3","Dos documentos que carregou","", "p")}</div>
<div style="display:grid;grid-template-columns:1fr 380px;gap:20px;align-items:start"><div class="card" style="padding:26px 28px"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">Prazos da AG e dos documentos</h2><span style="color:var(--g);font-weight:600;font-size:14px">Ver calendário</span></div>
{prazo(30,"OUT","Enviar a convocatória da AG de 7 nov","Mesa da AG e Direção · da ata n.º 12","32 dias")}{prazo(7,"NOV","Assembleia Geral","Sede da associação · 21h00","40 dias")}{prazo(31,"JAN","Entregar o relatório do apoio municipal","Só leitura · tratado pela Direção","95 dias")}</div>
<div class="col" style="gap:20px"><div class="card out"><span class="ia">{ic("spark","s")}Gerado por IA</span><h2 style="margin:12px 0 8px">Propostas da IA por confirmar</h2><p class="mut sm" style="margin-bottom:16px">A IA leu a ata n.º 12 e propôs 3 prazos. Só pode confirmar as propostas dos documentos que carregou.</p><div class="btn" style="width:100%">Rever as minhas propostas</div></div>
<div class="note gy">{ic("lock")}<div>Burocracias e sócios: <b style="font-weight:600">só leitura</b> para a Mesa da AG.</div></div></div></div>'''
    return page(body, MESA_MENU, 'painel', 'RF')
PAGES['B2-painel-mesa-ag'] = b2()

# ---------- B3 painel do Colaborador ----------
def b3():
    body = f'''<div class="top"><div><h1>Bom dia, Marta</h1><div class="sub">Segunda-feira, 28 de setembro de 2026 · Perfil Colaborador</div></div><div class="tools"><div class="search">Pesquisar…<i>{ic("search","s")}</i></div><div class="bell">{ic("bell")}</div></div></div>
<div class="g3" style="margin-bottom:20px">{stat("clip","Tarefas por tratar","6","Em 3 eventos")}{stat("ticket","Próximo evento","31 out","Festa de Halloween com 3 DJs","", "y")}{stat("cal","Prazos dos eventos","4","Nos próximos 30 dias")}</div>
<div style="display:grid;grid-template-columns:1fr 380px;gap:20px;align-items:start"><div class="card" style="padding:26px 28px"><h2>Prazos dos eventos</h2>
{prazo(9,"OUT","Licença especial de ruído","Festa de Halloween · Câmara Municipal","11 dias",True)}{prazo(16,"OUT","Seguro de responsabilidade civil","Festa de Halloween · Seguradora","18 dias")}{prazo(23,"OUT","Licença de direitos de autor","Festa de Halloween · SPA","25 dias")}{prazo(14,"NOV","Magusto na sede","Evento · 16h00","47 dias")}</div>
<div class="col" style="gap:20px"><div class="card"><div class="ph-line">Próximo evento</div><h2 style="margin:8px 0 6px">Festa de Halloween com 3 DJs</h2><div class="row between xs" style="margin-bottom:6px"><span class="mut">Checklist de licenças</span><span style="color:var(--g2);font-weight:600">4 de 10 tratadas</span></div><div class="prog"><i style="width:40%"></i></div><span class="btn gr sm" style="margin-top:16px">Abrir checklist</span></div>
<div class="card"><h3>Torneio de futsal juvenil</h3><div class="mut sm" style="margin:4px 0 12px">12 dez · Pavilhão Municipal</div><div class="prog"><i style="width:0%"></i></div><div class="xs mut" style="margin-top:6px">0 de 5 tratadas</div></div>
<div class="note gr">{ic("info")}<div>Pode editar todos os eventos e tratar as tarefas das checklists. Sócios: só leitura.</div></div></div></div>'''
    return page(body, COLAB_MENU, 'painel', 'MS')
PAGES['B3-painel-colaborador'] = b3()

# ---------- B4 calendário ----------
def b4():
    ev = {2: [('Apoio do IPDJ', 'g')], 9: [('Licença de ruído', 'r'), ('Divertimento público', 'r')], 16: [('Seguro RC', 'r')], 23: [('SPA', 'r'), ('PassMúsica', 'r')], 30: [('Convocatória AG', 'a')], 31: [('Festa de Halloween', 'k')]}
    col = {'g': 'background:#46695A;color:#fff', 'r': 'background:#F4DEDC;color:#A3170F', 'a': 'background:#A8C9B0;color:#1d3a2a', 'k': 'background:#1F1F23;color:#fff'}
    cells = ''
    dias = [(28, 'p'), (29, 'p'), (30, 'p')] + [(d, 'm') for d in range(1, 32)] + [(1, 'n')]
    for d, k in dias:
        e = ''.join(f'<div style="{col[c]};font-size:10px;font-weight:600;padding:3px 6px;border-radius:5px;margin-top:3px">{t}</div>' for t, c in ev.get(d, [])) if k == 'm' else ''
        hoje = f'<span style="width:26px;height:26px;border-radius:13px;background:var(--g);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:600">{d}</span> <span class="xs" style="color:var(--g2)">hoje</span>' if (d == 28 and k == 'p') else f'{d}'
        bg = '#EAE8E2' if k in ('p', 'n') else '#fff'
        cells += f'<div style="background:{bg};border:1px solid #E7E4DC;border-radius:12px;min-height:108px;padding:8px;font-size:14px;color:{"var(--mut2)" if k!="m" else "var(--ink)"}">{hoje}{e}</div>'
    seg = ''.join(f'<div class="ph-line" style="padding:0 8px 8px;font-size:12px">{x}</div>' for x in ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'])
    leg = ''.join(f'<span class="row xs" style="gap:6px"><i style="width:12px;height:12px;border-radius:3px;background:{c};display:inline-block"></i>{t}</span>' for c, t in [('#46695A', 'Obrigação legal'), ('#F4DEDC', 'Licenças'), ('#A8C9B0', 'Associação'), ('#1F1F23', 'Evento')])
    filt = '<div class="row" style="background:#fff;border-radius:26px;padding:4px;gap:2px"><span class="btn gr sm">Tudo (Direção)</span><span class="btn sm" style="background:#fff;color:var(--mut)">Mesa da AG</span><span class="btn sm" style="background:#fff;color:var(--mut)">Colaborador</span></div>'
    body = f'''{top("Calendário de obrigações","Prazos legais, licenças e decisões das atas, num só calendário partilhado pela associação", filt)}
<div style="display:grid;grid-template-columns:1fr 340px;gap:20px;align-items:start"><div class="card" style="padding:26px"><div class="row between" style="margin-bottom:18px"><div class="row"><span class="nb">{ic("chl","s")}</span><h2 style="margin:0;font-size:24px">Outubro 2026</h2><span class="nb">{ic("chr","s")}</span></div><div class="row" style="gap:18px">{leg}</div></div>
<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">{seg}{cells}</div></div>
<div class="col" style="gap:20px"><div class="card" style="padding:22px 24px"><h2>Obrigações da associação</h2>
<div style="margin-bottom:16px"><b style="font-weight:600">Candidatura ao apoio pontual do IPDJ</b><div class="mut sm">2 out 2026 · Direção</div><span class="pill red" style="margin-top:6px">4 dias</span></div><div class="hl" style="margin:12px 0"></div>
<div style="margin-bottom:16px"><b style="font-weight:600">Confirmação anual do RCBE</b><div class="mut sm">31 dez 2026 · Direção</div><span class="pill" style="margin-top:6px">94 dias</span></div><div class="hl" style="margin:12px 0"></div>
<div style="margin-bottom:16px"><b style="font-weight:600">Relatório do apoio municipal</b><div class="mut sm">31 jan 2027 · Direção</div><span class="ia" style="margin-top:6px">{ic("spark","s")}Proposta da IA · por confirmar</span></div><div class="hl" style="margin:12px 0"></div>
<div><b style="font-weight:600">Fim do mandato da direção</b><div class="mut sm">15 mar 2027 · eleições em fevereiro</div><span class="pill" style="margin-top:6px">168 dias</span></div></div>
<div class="note gr">{ic("mail")}<div><b style="font-weight:600">Alertas por email</b><div class="sm" style="margin-top:2px">30, 15 e 7 dias antes de cada prazo, enviados aos utilizadores do perfil responsável.</div></div></div></div></div>'''
    return page(body, D, 'calendario')
PAGES['B4-calendario'] = b4()

# ---------- B5 documentos ----------
def b5():
    def doc(t, s, p, on=False, cls=''):
        b = 'background:#E4EEE6;border:2px solid var(--g)' if on else 'background:#fff;border:2px solid transparent'
        return f'<div style="{b};border-radius:20px;padding:16px 18px;margin-bottom:12px"><div class="row" style="align-items:flex-start;gap:12px"><span class="av c" style="border-radius:10px">{ic("doc","s")}</span><div><div style="font-weight:600">{t}</div><div class="mut xs" style="margin:2px 0 8px">{s}</div><span class="{p[0]}">{p[1]}</span></div></div></div>'
    def prop(tipo, ia_extra, data, tit, trecho, alert, nota, sel=''):
        return f'''<div class="card out" style="margin-bottom:18px;padding:22px 26px"><div class="row between" style="margin-bottom:12px"><div class="row" style="gap:8px"><span class="pill dark" style="background:var(--g)">{tipo}</span><span class="ia">{ic("spark","s")}Proposta da IA</span>{ia_extra}</div><b style="font-weight:600">{data}</b></div>
<div style="font-size:20px;font-weight:600;margin-bottom:12px">{tit}</div><div style="background:#EAE8E2;border-radius:14px;padding:14px 18px;margin-bottom:12px"><div class="ph-line" style="font-size:10px;margin-bottom:6px">Trecho da ata n.º 12</div><div class="sm">{trecho}</div></div>
<div class="sm" style="margin-bottom:6px">{alert}</div><div class="mut xs" style="margin-bottom:14px">{nota}</div><div class="row"><span class="btn gr">Confirmar</span><span class="btn sec">Editar</span><span class="btn dg">Rejeitar</span></div></div>'''
    lista = doc('Ata n.º 12', 'Assembleia Geral · 20 set 2026', ('ia', f'{ic("spark","s")}3 propostas por confirmar'), True) + doc('Plano de Atividades 2026', 'Carregado a 12 jan 2026', ('pill', '9 prazos confirmados')) + doc('Ata n.º 11', 'Assembleia Geral · 15 mar 2026', ('pill', '4 prazos confirmados')) + doc('Estatutos', 'Versão revista em 2024', ('pill gray', 'Sem prazos')) + f'<div style="border:1.5px dashed #BDBAB0;border-radius:20px;padding:26px;text-align:center;color:var(--mut)">{ic("up","l")}<div style="font-weight:600;color:var(--ink);margin-top:8px">Arraste para aqui um PDF ou Word</div><div class="xs">ou clique para escolher um ficheiro</div></div>'
    dir = f'''<div class="card" style="margin-bottom:18px;padding:20px 26px"><h2 style="font-size:20px;margin-bottom:10px">Ata n.º 12 · Assembleia Geral de 20 de setembro de 2026</h2><div class="row"><span class="pill">0 confirmadas</span><span class="pill red">3 por confirmar</span><span class="pill gray">0 rejeitadas</span></div><div class="ia" style="margin-top:12px">{ic("spark","s")}Propostas geradas por IA · confirme cada uma antes de gravar</div></div>''' + \
        prop('Prazo', '', 'até 30 out', 'Enviar a convocatória da AG de 7 nov', '(…) Mais ficou deliberado realizar nova Assembleia Geral no dia 7 de novembro, para aprovação do plano de atividades e orçamento para 2027 (…)', 'Alertas para: perfis Mesa da AG e Direção', 'Os estatutos exigem 8 dias de antecedência na convocatória, por isso o prazo é 30 out.') + \
        prop('Evento', '', '12 dez', 'Torneio de futsal juvenil', '(…) A direção propôs organizar um torneio de futsal no Pavilhão Municipal a 12 de dezembro, aberto aos jovens do concelho (…)', 'Alertas para: perfis Direção e Colaborador', 'Ao confirmar, o evento é criado e a checklist de licenças é gerada.') + \
        prop('Prazo', '<span class="pill cream">Data inferida · verifique</span>', 'até 31 jan 2027', 'Entregar o relatório do apoio municipal de 2026', '(…) O relatório de execução do apoio municipal deverá ser entregue até ao final de janeiro, acompanhado dos comprovativos de despesa (…)', 'Alertas para: perfil Direção', 'A ata não indica o dia exato: a IA assumiu o último dia de janeiro.')
    body = f'''{top("Documentos","Atas, planos e estatutos. A IA lê-os e propõe prazos e eventos.", '<span class="btn">Carregar documento</span>')}<div style="display:grid;grid-template-columns:340px 1fr;gap:24px;align-items:start"><div>{lista}</div><div>{dir}</div></div>'''
    return page(body, D, 'documentos')
PAGES['B5-documentos-propostas-ia'] = b5()

# ---------- B6 eventos ----------
def b6():
    def ev(t, d, l, lot, f, g, pill, ia=''):
        return f'<div class="card" style="padding:24px"><div class="row between" style="margin-bottom:14px"><span class="av c" style="border-radius:12px;width:40px;height:40px">{ic("ticket")}</span>{ia}</div><h2 style="font-size:20px;margin-bottom:12px">{t}</h2><div class="col mut sm" style="gap:8px;margin-bottom:16px"><span class="row" style="gap:8px">{ic("cal","s")}{d}</span><span class="row" style="gap:8px">{ic("pin","s")}{l}</span><span class="row" style="gap:8px">{ic("users","s")}Lotação: {lot}</span></div><div class="hl" style="margin:0 0 14px"></div><div class="row between xs" style="margin-bottom:6px"><span></span><span style="color:var(--g2);font-weight:600">{f} tratadas</span></div><div class="prog"><i style="width:{g}%"></i></div><div style="margin-top:14px">{pill}</div></div>'
    body = f'''{top("Eventos","Cada evento tem a sua checklist de licenças, com prazos calculados a partir da data", '<span class="btn">Novo evento</span>')}<div class="tabs"><a class="on">Próximos (3)</a><a>Passados</a></div>
<div class="g3" style="margin-bottom:28px">{ev("Festa de Halloween com 3 DJs","31 out · 22h00 – 1 nov, 4h00","Mercado Municipal do Sardoal","300 pessoas","4 de 10",40,'<span class="pill red">Próximo prazo: 9 out</span>')}{ev("Magusto na sede","14 nov · 16h00 – 20h00","Sede da associação","80 pessoas","2 de 6",33,'<span class="pill">4 tarefas por tratar</span>')}{ev("Torneio de futsal juvenil","12 dez · 9h00 – 18h00","Pavilhão Municipal","150 pessoas","0 de 5",0,'<span class="pill">5 tarefas por tratar</span>','<span class="ia">'+ic("spark","s")+'Criado a partir da ata n.º 12</span>')}</div>
<div class="ph-line" style="margin-bottom:14px;font-size:13px">Passados</div><div style="width:calc(33.3% - 14px);opacity:.75">{ev("Arraial de verão","15 ago 2026","Largo da Igreja","200 pessoas","7 de 7",100,'<span class="pill">Todas as tarefas tratadas</span>')}</div>'''
    return page(body, D, 'eventos')
PAGES['B6-eventos'] = b6()
