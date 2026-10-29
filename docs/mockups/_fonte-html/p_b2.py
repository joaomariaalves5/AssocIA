"""B · Associação: novo evento, checklist, sócios, quotas, convocatórias, burocracias."""
from lib import *

PAGES = {}
D = DIRECAO_MENU

def tabs_socios(on):
    t = ''.join(f'<a class="{"on" if n == on else ""}">{n}</a>' for n in ['Sócios', 'Quotas', 'Convocatórias'])
    return f'<div class="tabs">{t}</div>'

SOC_ACT = '<span class="btn sec">Nova convocatória</span><span class="btn">Novo sócio</span>'

# ---------- B7 novo evento ----------
def b7():
    def cb(t, on=False):
        return f'<div class="row" style="gap:12px;font-size:15px"><span class="chk {"on" if on else ""}">{ic("check","s") if on else ""}</span>{t}</div>'
    def grp(t, itens):
        li = ''.join(f'<div class="row" style="gap:10px;margin:8px 0;font-size:14px"><span class="chk r" style="width:18px;height:18px"></span>{i}</div>' if not isinstance(i, tuple) else f'<div style="margin:8px 0 0 28px"><span class="pill cream">{i[0]}</span></div>' for i in itens)
        return f'<div class="ph-line" style="margin-top:16px;color:var(--g)">{t}</div>{li}'
    body = f'''<div style="color:var(--g);font-weight:600;margin-bottom:10px" class="row">{ic("chl","s")}Todos os eventos</div>{top("Novo evento","Diga-nos como vai ser o evento. A checklist de licenças é gerada a partir destes dados.")}
<div style="display:grid;grid-template-columns:1fr 430px;gap:24px;align-items:start"><div class="card" style="padding:28px">
<div class="field"><label>Nome do evento</label><div class="inp">Festa de Halloween com 3 DJs</div></div>
<div class="field"><label>Tipo de evento</label><div class="chips"><span class="chip sel">{ic("check","s")}Festa com música</span><span class="chip">Concerto</span><span class="chip">Arraial</span><span class="chip">Evento desportivo</span><span class="chip">Feira</span><span class="chip">Outro</span></div></div>
<div class="field"><label>Local</label><div class="inp"><span class="row" style="gap:10px">{ic("pin","s")}Mercado Municipal do Sardoal</span><span class="row" style="gap:10px"><span class="pill dark" style="background:var(--g)">espaço municipal</span>{ic("chd","s")}</span></div></div>
<div class="g4" style="gap:14px"><div class="field"><label>Data de início</label><div class="inp"><span class="row" style="gap:8px">{ic("cal","s")}31/10/2026</span></div></div><div class="field"><label>Hora de início</label><div class="inp"><span class="row" style="gap:8px">{ic("clock","s")}22h00</span></div></div><div class="field"><label>Data de fim</label><div class="inp"><span class="row" style="gap:8px">{ic("cal","s")}01/11/2026</span></div></div><div class="field"><label>Hora de fim</label><div class="inp"><span class="row" style="gap:8px">{ic("clock","s")}04h00</span></div></div></div>
<div class="field" style="width:260px"><label>Lotação prevista</label><div class="inp">300</div><div class="hint">Número máximo de pessoas ao mesmo tempo</div></div>
<div class="field"><label>O evento inclui</label><div class="col" style="gap:14px;margin-top:10px">{cb("Música ao vivo")}{cb("Música gravada (DJ)", True)}{cb("Venda de bebidas", True)}{cb("Venda de comida")}{cb("Palco ou estruturas montadas")}{cb("Ocupação da via pública")}</div></div>
<div class="hl"></div><div class="row" style="justify-content:flex-end"><span class="btn sec lg">Cancelar</span><span class="btn lg">Criar evento e gerar checklist</span></div></div>
<div class="card out" style="padding:26px"><div class="ph-line">Pré-visualização ao vivo</div><h2 style="font-size:22px;margin:8px 0 0">A checklist vai incluir</h2>
{grp("Câmara municipal", ["Cedência do espaço municipal", "Licença especial de ruído", "Licença de divertimento público", ("Depende do enquadramento",), "Comunicação da venda de bebidas"])}{grp("SPA", ["Licença de direitos de autor"])}{grp("PassMúsica", ["Licença de direitos conexos (música gravada)"])}{grp("Seguradora", ["Seguro de responsabilidade civil", "Seguro de acidentes pessoais"])}
<div class="mut xs" style="margin:16px 0">Os prazos são calculados a partir da data do evento e das regras do concelho do Sardoal.</div><div class="note">{ic("help")}Festa com DJs: o enquadramento (divertimento público ou espetáculo) confirma-se com a câmara.</div></div></div>'''
    return page(body, D, 'eventos')
PAGES['B7-novo-evento'] = b7()

# ---------- B8 evento e checklist ----------
def b8():
    def tarefa(t, sub, fonte, quem, estado, ini, cls, extra=''):
        chk = f'<span class="chk on">{ic("check","s")}</span>' if estado == 'Tratada' else '<span class="chk"></span>'
        pr = f'<div style="text-align:right"><div style="font-size:13px;font-weight:600;color:{"var(--g2)" if estado=="Tratada" else ("var(--red)" if estado.startswith("até 9") else "var(--ink)")}">{estado}</div><div class="row" style="justify-content:flex-end;margin-top:4px;gap:6px"><span class="av s {cls}">{ini}</span><span class="xs">{quem}</span></div></div>'
        return f'<div class="li" style="align-items:flex-start;padding:16px 0">{chk}<div style="flex:1"><div style="font-weight:500;font-size:15px">{t}</div><div class="mut sm" style="margin:2px 0 8px">{sub}</div><span class="src">{ic("shield","s")}{fonte}</span> {extra}</div>{pr}</div>'
    fc = 'Fonte: regra do concelho · verificada a 12 set 2026'
    fb = 'Fonte: base verificada AssocIA · 2 set 2026'
    def grp(t, s): return f'<div style="margin-top:20px"><div class="ph-line" style="color:var(--g)">{t}</div><div class="mut xs">{s}</div></div>'
    chk = f'''<div class="card" style="padding:26px 30px"><div class="row between"><h2 style="margin:0">Checklist de licenças</h2><span style="color:var(--g2);font-weight:600">4 de 10 tratadas</span></div><div class="prog" style="margin-top:12px"><i style="width:40%"></i></div>
{grp("Câmara Municipal do Sardoal","Espaço, ruído, divertimento e bebidas")}
{tarefa("Pedido de cedência do Mercado Municipal","Pedido entregue a 21 set",fc,"Tiago · Direção","Tratada","TL","d")}
{tarefa("Licença especial de ruído","Pedir no balcão único da câmara, 15 dias úteis antes do evento",fc,"Inês · Direção","até 9 out","IM","")}
{tarefa("Licença de divertimento público em recinto improvisado","Necessária se a festa for tratada como divertimento público",fc,"Inês · Direção","até 9 out","IM","",'<span class="pill cream">Depende do enquadramento · confirmar</span>')}
{tarefa("Comunicação da venda de bebidas","Comunicada a 22 set",fc,"Tiago · Direção","Tratada","TL","d")}
{tarefa("Confirmar se é exigida a presença de bombeiros ou GNR","A câmara respondeu que não é exigida para 300 pessoas",fc,"Tiago · Direção","Tratada","TL","d")}
{grp("IGAC","Inspeção-Geral das Atividades Culturais")}
{tarefa("Registo de promotor ocasional","Só é preciso se o evento for um espetáculo artístico",fb,"Inês · Direção","a confirmar","IM","",'<span class="pill cream">Só se for espetáculo artístico</span>')}
{grp("SPA","Sociedade Portuguesa de Autores")}
{tarefa("Licença de direitos de autor","Mínimo de 81,50 € por dia em 2026",fb,"Ana · Direção","até 23 out","AC","l")}
{grp("PassMúsica","Direitos conexos de artistas e produtores")}
{tarefa("Licença de direitos conexos (música gravada)","Para a música passada pelos DJs",fb,"Ana · Direção","até 23 out","AC","l")}
{grp("Seguradora","Seguros obrigatórios e recomendados")}
{tarefa("Seguro de responsabilidade civil (obrigatório)","Pedir apólice para 300 pessoas",fb,"Marta · Colaborador","até 16 out","MS","y")}
{tarefa("Seguro de acidentes pessoais","Apólice anual da associação",fb,"Tiago · Direção","Tratada","TL","d")}</div>'''
    lado = f'''<div class="col" style="gap:20px"><div class="card out" style="border-color:var(--red)"><div class="ph-line" style="color:var(--red)">Prazo mais próximo</div><div style="font-size:34px;font-weight:700;color:var(--red);margin:6px 0">9 out</div><div style="font-weight:600;margin-bottom:6px">Licença especial de ruído</div><div class="mut sm">15 dias úteis antes do evento. O evento é num sábado à noite e entra num domingo feriado: a câmara pode reduzir o horário pedido.</div></div>
<div class="card"><h2>Quem trata de quê</h2>''' + ''.join(f'<div class="row between" style="padding:8px 0"><div class="row"><span class="av s {c}">{i}</span><div><div style="font-weight:500">{n}</div><div class="xs mut">{p}</div></div></div><span class="mut sm">{t}</span></div>' for i, c, n, p, t in [('IM','','Inês Martins','Direção','3 tarefas'),('TL','d','Tiago Lopes','Direção','4 tarefas'),('AC','l','Ana Costa','Direção','2 tarefas'),('MS','y','Marta Sousa','Colaborador','1 tarefa')]) + '</div></div>'
    cab = f'''<div style="color:var(--g);font-weight:600;margin-bottom:10px" class="row">{ic("chl","s")}Todos os eventos</div>{top("Festa de Halloween com 3 DJs","", '<span class="btn sec">Editar evento</span>')}
<div class="row wrap" style="gap:10px;margin:-8px 0 20px"><span class="pill gray">31 out, 22h00 – 1 nov, 4h00</span><span class="pill gray">Mercado Municipal do Sardoal</span><span class="pill gray">Lotação: 300 pessoas</span><span class="pill gray">Música gravada (DJs)</span><span class="pill gray">Venda de bebidas</span></div>
<div class="note" style="margin-bottom:20px;padding:18px 22px">{ic("help")}<div><b style="font-weight:600">Enquadramento a confirmar com a câmara.</b> Uma festa com DJs para dançar costuma ser tratada como <b style="font-weight:600">divertimento público</b>, que precisa de licença da câmara, e não como <b style="font-weight:600">espetáculo artístico</b>, que só precisa de comunicação prévia. A AssocIA não escolhe o regime pela associação.<div style="margin-top:6px"><b style="font-weight:600">Quem perguntar:</b> Câmara Municipal do Sardoal, serviço de licenciamento</div></div></div>'''
    return page(cab + f'<div style="display:grid;grid-template-columns:1fr 360px;gap:24px;align-items:start">{chk}{lado}</div>', D, 'eventos')
PAGES['B8-evento-checklist'] = b8()

# ---------- B9 sócios ----------
def b9():
    linhas = [('001','Beatriz Santos','Em dia','Sim'),('014','Diogo Pereira','Em atraso','Não'),('022','Carolina Rodrigues','Em dia','Sim'),('031','Miguel Ferreira','Em dia','Sim'),('038','Leonor Gonçalves','Em atraso','Não'),('045','João Pedro Silva','Em dia','Sim'),('052','Matilde Carvalho','Em atraso','Não'),('060','Rafael Almeida','Em dia','Sim')]
    tr = ''.join(f'<tr><td class="mut">{n}</td><td style="font-weight:500">{nome}</td><td>Sócio efetivo</td><td><span class="pill {"red" if q=="Em atraso" else ""}">{q}</span></td><td><span class="pill {"" if v=="Sim" else "gray"}">{v}</span></td></tr>' for n, nome, q, v in linhas)
    stats = '<div class="g4" style="margin-bottom:22px">' + ''.join(f'<div class="stat"><div class="l"><i class="{c}">{ic(i)}</i>{l}</div><div class="n {r}">{n}</div><div class="d">{d}</div></div>' for i, l, n, d, c, r in [('users','Sócios ativos','84','Inscritos e ativos','',''),('wallet','Quotas de 2026 em dia','72','86% dos sócios','y',''),('wallet','Quotas em atraso','12','Para lembrar','','red'),('check','Com direito a voto','72','Quota de 2026 em dia','p','')]) + '</div>'
    body = f'''{top("Sócios e quotas","Fichas, quotas e convocatórias da associação", SOC_ACT)}{tabs_socios("Sócios")}{stats}
<div class="row between" style="margin-bottom:18px"><div class="chips"><span class="chip on">Todos</span><span class="chip">Quotas em atraso</span><span class="chip">Com direito a voto</span></div><div class="inp" style="width:300px;color:var(--mut2);justify-content:flex-start">{ic("search","s")}Pesquisar por nome ou n.º</div></div>
<div class="tbl"><table><tr><th>N.º</th><th>Nome</th><th>Categoria</th><th>Quota 2026</th><th>Direito a voto</th></tr>{tr}</table></div>
<div class="row between" style="margin-top:18px"><span class="mut sm">A mostrar 8 de 84 sócios</span><div class="row" style="gap:8px"><span class="nb" style="background:#fff">{ic("chl","s")}</span><span class="nb" style="background:var(--g);color:#fff">1</span><span class="nb" style="background:#fff">2</span><span class="nb" style="background:#fff">{ic("chr","s")}</span></div></div>'''
    return page(body, D, 'socios')
PAGES['B9-socios'] = b9()

# ---------- B10 ficha de sócio ----------
def b10():
    def kv(k, v): return f'<div><div class="mut xs" style="margin-bottom:2px">{k}</div><div style="font-size:15px">{v}</div></div>'
    body = f'''<div style="color:var(--g);font-weight:600;margin-bottom:12px" class="row">{ic("chl","s")}Sócios</div>
<div class="card" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px"><div class="row" style="gap:20px"><span class="av" style="width:80px;height:80px;border-radius:40px;font-size:28px;font-weight:500">BS</span><div><h1 style="font-size:28px;font-weight:600">Beatriz Santos</h1><div class="mut" style="margin:2px 0 8px">Sócia n.º 001 · admitida a 10 fev 2024</div><div class="row"><span class="pill">Quota 2026 em dia</span><span class="pill">Com direito a voto</span></div></div></div><div class="row"><span class="btn gr">Registar pagamento</span><span class="btn sec">Editar</span><span class="btn dg">Desativar sócio</span></div></div>
<div style="display:grid;grid-template-columns:1fr 440px;gap:20px;align-items:start"><div class="col" style="gap:20px"><div class="card" style="padding:28px"><h2 style="margin-bottom:20px">Dados pessoais</h2><div class="g2" style="gap:24px">{kv("Email","beatriz.s@exemplo.pt")}{kv("Contacto","912 000 111")}{kv("Morada","Rua da Escola, 2230 Sardoal")}{kv("Categoria","Sócia efetiva")}{kv("Data de admissão","10 fev 2024")}{kv("Número de sócio","001")}</div></div></div>
<div class="col" style="gap:20px"><div class="card"><h2>Histórico de quotas</h2><div class="li"><b style="font-weight:600;width:60px">2026</b><span class="pill" style="flex:1;justify-content:flex-start;background:transparent;padding:0"><span class="pill">Paga a 12 mar 2026</span></span><span>10,00 €</span></div><div class="li"><b style="font-weight:600;width:60px">2025</b><span style="flex:1"><span class="pill">Paga a 12 mar 2025</span></span><span>10,00 €</span></div><div class="li"><b style="font-weight:600;width:60px">2024</b><span style="flex:1"><span class="pill">Paga a 10 fev 2024</span></span><span>10,00 €</span></div></div>
<div class="card"><h2>Notas</h2><div style="background:#EAE8E2;border-radius:14px;padding:16px;font-size:14px">Participa no grupo de teatro. Prefere ser contactada por email.</div><div class="mut xs" style="margin-top:10px">Última edição por Ana Costa · 12 set 2026</div></div></div></div>'''
    return page(body, D, 'socios')
PAGES['B10-ficha-socio'] = b10()

# ---------- B11 quotas ----------
def b11():
    pess = [('DP','Diogo Pereira','N.º 014','912 000 114','2025 · pago a 3 abr 2025'),('LG','Leonor Gonçalves','N.º 038','913 000 552','2025 · pago a 12 mar 2025'),('MC','Matilde Carvalho','N.º 052','936 000 252','2025 · pago a 20 jan 2025'),('HL','Henrique Lopes','N.º 067','917 000 667','2024 · pago a 2 fev 2024'),('SM','Sara Mendes','N.º 071','962 000 071','Ainda não pagou nenhuma quota')]
    li = ''.join(f'<div class="li" style="padding:16px 0"><span class="av c" style="width:44px;height:44px">{i}</span><div style="width:200px"><div style="font-weight:600">{n}</div><div class="mut xs">{num}</div></div><div style="width:200px"><div class="mut xs">Contacto</div><div class="sm">{c}</div></div><div style="flex:1"><div class="mut xs">Último pagamento</div><div class="sm">{u}</div></div><span class="btn gr sm">Registar pagamento</span><span class="btn sec sm">Lembrar</span></div>' for i, n, num, c, u in pess)
    body = f'''{top("Sócios e quotas","Fichas, quotas e convocatórias da associação", SOC_ACT)}{tabs_socios("Quotas")}
<div class="row between" style="margin-bottom:20px"><div class="row"><div class="inp" style="width:170px;justify-content:flex-start">{ic("cal","s")}Ano: 2026</div><span class="pill">Quota anual: 10,00 €</span></div><span class="btn">Enviar lembrete a todos (12)</span></div>
<div class="g3" style="margin-bottom:22px"><div class="stat"><div class="l"><i>{ic("wallet")}</i>Recebido</div><div class="n">720 €</div><div class="d">72 sócios com a quota de 2026 paga</div></div><div class="stat"><div class="l"><i class="y">{ic("wallet")}</i>Em falta</div><div class="n red">120 €</div><div class="d">12 sócios com a quota em atraso</div></div><div class="stat"><div class="l">Quotas de 2026 recebidas</div><div class="n">86%</div><div class="prog" style="margin-top:14px"><i style="width:86%"></i></div></div></div>
<div class="card" style="padding:26px 28px"><div class="row between"><h2 style="margin:0">Quotas em atraso</h2><span class="mut sm">A mostrar 5 de 12</span></div>{li}</div>
<div class="note gy" style="margin-top:20px;background:transparent;border:1px dashed #BDBAB0">{ic("wallet")}<div><b style="font-weight:600;color:var(--ink)">Pagamento por MB Way e Multibanco: fase seguinte</b><div class="sm">Por agora, a direção regista à mão os pagamentos recebidos.</div></div></div>'''
    return page(body, D, 'socios')
PAGES['B11-quotas'] = b11()

# ---------- B12 AG e convocatórias ----------
def b12():
    ordem = ''.join(f'<div class="row" style="margin-bottom:10px">{ic("grip","s")}<span class="av s" style="background:var(--gl);color:var(--g2);border-radius:8px">{i}</span><div class="inp" style="flex:1;height:44px">{t}</div></div>' for i, t in [(1,'Aprovação da ata anterior'),(2,'Plano de atividades e orçamento para 2027'),(3,'Outros assuntos')])
    prev = f'''<div style="background:#fff;border-radius:6px;padding:36px 40px;font-size:13px;line-height:1.7;min-height:540px"><div style="text-align:center;font-weight:700;margin-bottom:6px">ASSOCIAÇÃO DE JOVENS DO SARDOAL</div><div style="text-align:center;font-weight:700;margin-bottom:22px">CONVOCATÓRIA</div>Nos termos dos estatutos, convoco os sócios da Associação de Jovens do Sardoal para a Assembleia Geral, a realizar no dia 7 de novembro de 2026, pelas 21h00, na sede da associação, com a seguinte ordem de trabalhos:<br><br>1. Aprovação da ata anterior;<br>2. Plano de atividades e orçamento para 2027;<br>3. Outros assuntos.<br><br>Se à hora marcada não estiver presente a maioria dos sócios, a Assembleia reúne meia hora depois com qualquer número de presenças.<br><br>Sardoal, 28 de setembro de 2026<br><br>O Presidente da Mesa da Assembleia Geral<br><br>_______________________</div>'''
    body = f'''{top("Sócios e quotas","Fichas, quotas e convocatórias da associação","")}{tabs_socios("Convocatórias")}
<div style="display:grid;grid-template-columns:1fr 480px;gap:24px;align-items:start"><div class="card" style="padding:28px"><h2 style="font-size:22px">Nova convocatória</h2>
<div class="field"><label>Órgão</label><div class="inp">Assembleia Geral{ic("chd","s")}</div></div><div class="g2"><div class="field"><label>Data</label><div class="inp"><span class="row" style="gap:8px">{ic("cal","s")}7 nov 2026</span></div></div><div class="field"><label>Hora</label><div class="inp"><span class="row" style="gap:8px">{ic("clock","s")}21h00</span></div></div></div>
<div class="field"><label>Local</label><div class="inp"><span class="row" style="gap:8px">{ic("pin","s")}Sede da associação</span></div></div><div class="field"><label>Ordem de trabalhos</label>{ordem}<div style="color:var(--g);font-weight:600;font-size:14px;margin-top:4px">+ Adicionar ponto</div></div>
<div class="note gr" style="margin-bottom:14px">{ic("users")}<div><b style="font-weight:600">72 sócios com direito a voto</b><div class="sm">Calculado automaticamente: sócios com a quota de 2026 em dia.</div></div></div>
<div class="card out" style="padding:16px 20px;margin-bottom:22px;box-shadow:none"><div class="row" style="gap:12px;align-items:flex-start">{ic("spark")}<div><b style="font-weight:600">Os estatutos exigem 8 dias de antecedência · enviar até 30 out</b><div class="sm mut">Prazo criado a partir da ata n.º 12 (proposta da IA confirmada por Inês Martins).</div></div></div></div>
<div class="hl" style="margin-top:0"></div><div class="row" style="justify-content:flex-end"><span class="btn sec">Guardar rascunho</span><span class="btn">Enviar por email</span></div></div>
<div><div class="ph-line" style="margin-bottom:12px">Pré-visualização</div><div style="background:#DCE8DF;border-radius:22px;padding:22px">{prev}</div></div></div>
<div class="card" style="margin-top:22px;padding:22px 28px"><h2>Convocatórias anteriores</h2><div class="row between"><div><b style="font-weight:600">AG de 20 set 2026</b><div class="mut xs">Enviada a 61 sócios · 12 set 2026</div></div><div class="row"><span class="pill">Enviada</span><span style="color:var(--g);font-weight:600">Ver</span></div></div></div>'''
    return page(body, D, 'socios')
PAGES['B12-ag-convocatorias'] = b12()

# ---------- B13 burocracias ----------
def b13():
    def head(i, t, s, p): return f'<div class="row between" style="align-items:flex-start;margin-bottom:14px"><div class="row" style="gap:14px"><span class="av c" style="width:44px;height:44px;border-radius:14px">{ic(i)}</span><div><div style="font-size:20px;font-weight:600">{t}</div><div class="mut sm">{s}</div></div></div>{p}</div>'
    def steps(l): return ''.join(f'<div class="row" style="gap:12px;margin:8px 0;font-size:14px"><span class="av s" style="background:var(--gl);color:var(--g2)">{i}</span>{t}</div>' for i, t in enumerate(l, 1))
    fonte = f'<span class="src">{ic("shield","s")}Fonte: base verificada AssocIA · verificada a 2 set 2026</span>'
    def meta(*kv): return '<div class="row" style="gap:36px;margin:0 0 14px">' + ''.join(f'<div><div class="mut xs">{k}</div><div style="font-weight:600">{v}</div></div>' for k, v in kv) + '</div>'
    chk = ''.join(f'<div class="row between" style="margin:8px 0;font-size:14px"><span class="row" style="gap:10px"><span class="chk {"on" if ok else ""}">{ic("check","s") if ok else ""}</span><span style="{"color:var(--red);font-weight:500" if not ok else ""}">{t}</span></span>{"" if ok else "<span class=\"pill red\">Falta</span>"}</div>' for t, ok in [('Formulário de candidatura',1),('Descrição do projeto',1),('Certidão de inscrição no RNAJ',1),('Ata de aprovação do projeto',1),('Orçamento do projeto',0),('Declaração de não dívida',0)])
    body = f'''{top("Burocracias","RCBE, IPDJ, mandato e apoio municipal: o que fazer, quem trata e até quando")}
<div class="g2" style="align-items:start"><div class="col" style="gap:20px"><div class="card" style="padding:28px">{head("shield","RCBE","Registo Central do Beneficiário Efetivo",'<span class="pill gray">Por fazer</span>')}{meta(("Prazo","31 dez 2026"),("Perfil responsável","Direção"),("Última confirmação","12 dez 2025"))}<b style="font-weight:600">Confirmação anual de 2026</b>{steps(["Reunir os dados da direção atual","Confirmar os dados no portal do RCBE","Guardar o comprovativo nos documentos"])}<div class="note gy" style="margin:14px 0">{ic("warn")}Também é preciso atualizar o RCBE sempre que a direção muda.</div><span class="btn sec">Abrir o portal do RCBE ↗</span><div style="margin-top:14px">{fonte}</div></div>
<div class="card" style="padding:28px">{head("flag","Mandato da direção","Mandato de 2 anos · 2025–2027",'<span class="pill gray">Termina em 168 dias</span>')}<div class="row between sm" style="margin-bottom:6px"><span>15 mar 2025</span><span style="color:var(--g2);font-weight:600">Hoje · 28 set 2026</span><span>15 mar 2027</span></div><div class="prog"><i style="width:58%"></i></div><div class="row between xs mut" style="margin:6px 0 14px"><span>Tomada de posse</span><span>Fim do mandato</span></div>{meta(("Perfil responsável","Direção"),("Eleições","fevereiro de 2027"))}{steps(["Convocar a AG eleitoral (até fevereiro)","Realizar as eleições","Tomada de posse da nova direção","Atualizar o RCBE depois da tomada de posse"])}<div style="margin-top:14px">{fonte}</div></div></div>
<div class="col" style="gap:20px"><div class="card" style="padding:28px">{head("flag","IPDJ","Instituto Português do Desporto e Juventude",'<span class="pill">Inscrição no RNAJ válida</span>')}<div class="row between" style="margin-bottom:12px"><b style="font-weight:600">Apoio pontual (PAJ) · candidaturas de 25 fev a 2 out 2026</b><span class="pill red">Em curso · 4 dias</span></div>{meta(("Prazo","2 out 2026"),("Perfil responsável","Direção"),("Documentos","4 de 6 entregues"))}<div class="prog" style="margin-bottom:14px"><i style="width:66%"></i></div>{chk}<div style="margin-top:14px">{fonte}</div></div>
<div class="card" style="padding:28px">{head("bld","Apoio municipal","Câmara Municipal do Sardoal",'<span class="ia">'+ic("spark","s")+'Proposta da IA por confirmar</span>')}<b style="font-weight:600">Relatório de execução do apoio de 2026 · até 31 jan 2027</b>{meta(("Prazo proposto","31 jan 2027"),("Perfil responsável","Direção"))}<div class="card out" style="padding:16px 20px;box-shadow:none;margin-bottom:14px"><div class="row" style="gap:12px;align-items:flex-start">{ic("spark")}<div class="sm">A data foi proposta pela IA a partir da ata n.º 12 (“deverá ser entregue até ao final de janeiro”). Confirme-a antes de entrar no calendário.</div></div></div><span class="btn dg">Rever proposta</span><div style="margin-top:14px"><span class="src">{ic("shield","s")}Fonte: ata n.º 12 · proposta da IA</span></div></div>
<div class="note gy">{ic("lock")}A Mesa da AG consulta as burocracias mas não as edita.</div></div></div>'''
    return page(body, D, 'burocracias')
PAGES['B13-burocracias'] = b13()
