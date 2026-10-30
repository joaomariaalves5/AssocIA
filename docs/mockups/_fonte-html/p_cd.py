"""A7 a A10 (acesso), C (câmara) e D (administração AssocIA)."""
from lib import *

PAGES = {}

# ---------- A7 entrar, A8 recuperar, A10 conta municipal ----------
def entrar():
    corpo = f'''<h2 style="font-size:34px">Entrar</h2><div style="height:22px"></div>
<div class="field"><label>Email</label><div class="inp"><span class="row" style="gap:10px">{ic("mail","s")}ines.martins@exemplo.pt</span></div></div>
<div class="field"><label>Password</label><div class="inp"><span class="row" style="gap:10px">{ic("lock","s")}••••••••••</span></div></div>
<div style="text-align:right;color:var(--g);font-weight:600;font-size:13px;margin:-6px 0 18px">Esqueceu-se da password?</div><div class="btn lg">Entrar</div>
<div class="mut sm" style="text-align:center;margin:16px 0">Ainda não tem conta? <b style="color:var(--g);font-weight:600">Criar conta</b></div>
<div class="note gy">{ic("info")}Foi convidado para uma associação? Use o link do email de convite.</div>'''
    return split('<h1>Menos papelada, mais <em>associação!</em></h1>', ['Prazos, licenças e sócios num só sítio', 'Cada pessoa com o perfil certo', 'A IA propõe, a pessoa decide'], corpo)
PAGES['A7-entrar'] = entrar()

def recuperar(enviado=False):
    if enviado:
        corpo = f'''<span style="width:72px;height:72px;border-radius:36px;background:var(--gl);display:flex;align-items:center;justify-content:center;color:var(--g);margin-bottom:20px">{ic("mail","l")}</span><h2>Link enviado</h2><p class="mut" style="margin-bottom:22px;line-height:1.55">Se existir uma conta com o email <b style="color:var(--ink);font-weight:600">ines.martins@exemplo.pt</b>, enviámos-lhe um link para definir uma nova password. O link tem validade limitada.</p><div class="btn lg sec" style="margin-bottom:18px">Reenviar link</div><div class="row" style="color:var(--g);font-weight:600;font-size:14px">{ic("chl","s")}Voltar a entrar</div>'''
    else:
        corpo = f'''<h2>Recuperar password</h2><p class="mut" style="margin-bottom:22px;line-height:1.55">Indique o email da sua conta. Enviamos um link para definir uma nova password.</p><div class="field"><label>Email</label><div class="inp"><span class="row" style="gap:10px">{ic("mail","s")}ines.martins@exemplo.pt</span></div></div><div class="btn lg">Enviar link</div><div class="row" style="color:var(--g);font-weight:600;font-size:14px;margin-top:18px">{ic("chl","s")}Voltar a entrar</div>'''
    return split('<h1>Menos papelada, mais <em>associação!</em></h1>', ['Prazos, licenças e sócios num só sítio', 'Cada pessoa com o perfil certo', 'A IA propõe, a pessoa decide'], corpo)
PAGES['A8-recuperar-password'] = recuperar()
PAGES['A8-recuperar-password-enviado'] = recuperar(True)

def nova_password():
    corpo = f'''<h2>Definir nova password</h2><p class="mut" style="margin-bottom:22px;line-height:1.55">Escolha uma password nova para a sua conta. Depois de guardar, entra automaticamente.</p>
<div class="field"><label>Nova password</label><div class="inp"><span class="row" style="gap:10px">{ic("lock","s")}••••••••••••</span></div><div class="hint">Pelo menos 10 caracteres</div></div>
<div class="field"><label>Confirmar nova password</label><div class="inp"><span class="row" style="gap:10px">{ic("lock","s")}••••••••••••</span></div></div>
<div class="btn lg" style="margin-top:6px">Guardar nova password</div>'''
    return split('<h1>Menos papelada, mais <em>associação!</em></h1>', ['Prazos, licenças e sócios num só sítio', 'Cada pessoa com o perfil certo', 'A IA propõe, a pessoa decide'], corpo)
PAGES['A8-definir-nova-password'] = nova_password()

def municipal(enviado=False):
    if enviado:
        corpo = f'''<span style="width:72px;height:72px;border-radius:36px;background:var(--gl);display:flex;align-items:center;justify-content:center;color:var(--g);margin-bottom:20px">{ic("check","l")}</span><h2>Pedido enviado</h2><p class="mut" style="margin-bottom:22px;line-height:1.55">Recebemos o pedido de conta municipal do Sardoal. A equipa AssocIA confirma-o junto da câmara e responde por email em 2 dias úteis.</p><div class="btn lg sec">Voltar à página inicial</div>'''
    else:
        corpo = f'''<h2 style="font-size:32px">Pedir conta municipal</h2><p class="mut" style="margin-bottom:18px">Para técnicos e serviços municipais. A conta é sempre gratuita.</p>
<div class="g2" style="gap:14px"><div class="field"><label>Município</label><div class="inp">Sardoal{ic("chd","s")}</div></div><div class="field"><label>Serviço</label><div class="inp">Serviço de licenciamento</div></div></div>
<div class="g2" style="gap:14px"><div class="field"><label>Nome do responsável</label><div class="inp">Paula Ribeiro</div></div><div class="field"><label>Cargo</label><div class="inp">Técnica municipal</div></div></div>
<div class="field"><label>Email institucional</label><div class="inp"><span class="row ph" style="gap:10px">{ic("mail","s")}nome@cm-sardoal.pt</span></div></div><div class="field"><label>Telefone do serviço</label><div class="inp"><span class="row ph" style="gap:10px">{ic("phone","s")}241 000 000</span></div></div>
<div class="row" style="margin-bottom:18px;font-size:13px"><span class="chk on">{ic("check","s")}</span>Confirmo que estou autorizado(a) pela câmara a pedir esta conta</div><div class="btn lg">Enviar pedido</div>'''
    return split('<h1>Conta municipal <em>gratuita</em></h1>', ['Publique as regras do concelho uma vez', 'As associações chegam com os pedidos completos', 'Cada atualização chega a todas as associações do concelho'], corpo)
PAGES['A10-pedido-conta-municipal'] = municipal()
PAGES['A10-pedido-conta-municipal-enviado'] = municipal(True)

# ---------- C1 regras do concelho (câmara) ----------
def c1(publicada=False):
    regras = [('Música gravada (DJ)', 'Festas com DJ', '15 dias úteis'), ('Música ao vivo', 'Concertos e festas com música ao vivo', '15 dias úteis'), ('Licença especial de ruído', 'Eventos com música amplificada', '15 dias úteis'), ('Divertimento público em recinto improvisado', 'Festas e bailes fora de recintos licenciados', '15 dias úteis'), ('Cedência de espaços municipais', 'Eventos em espaços municipais', '30 dias'), ('Venda de bebidas e comida', 'Eventos com venda de bebidas ou comida', '10 dias úteis'), ('Ocupação da via pública', 'Eventos na rua', '15 dias úteis'), ('Comunicação prévia de espetáculos', 'Espetáculos artísticos', '5 dias úteis')]
    tr = ''.join(f'<tr style="{"background:#E4EEE6" if i==2 else ""}"><td style="font-weight:600">{r}</td><td class="mut sm">{a}</td><td>{d}</td><td class="sm">12 set 2026</td></tr>' for i, (r, a, d) in enumerate(regras))
    tipos = ''.join(f'<span class="chip {"sel" if t in ("Festa com música","Concerto","Arraial") else ""}" style="height:36px;padding:0 14px;font-size:13px">{ic("check","s") if t in ("Festa com música","Concerto","Arraial") else ""}{t}</span>' for t in ['Festa com música', 'Concerto', 'Arraial', 'Evento desportivo', 'Feira'])
    topo = '<div class="note gr" style="margin-bottom:20px">' + ic("check") + '<div><b style="font-weight:600">Regra publicada.</b> 3 associações e 4 eventos foram notificados da alteração à licença especial de ruído.</div></div>' if publicada else ''
    lado = f'''<div class="card out" style="padding:26px"><div class="row" style="gap:8px;color:var(--g);margin-bottom:6px">{ic("pen","s")}<span class="ph-line" style="color:var(--g)">Editar regra</span></div><h2 style="font-size:22px">Licença especial de ruído</h2>
<div class="field"><label>Tipos de evento</label><div class="chips">{tipos}</div></div><div class="field"><label>Antecedência</label><div class="row"><div class="inp" style="width:90px">15</div><div class="inp" style="flex:1">dias úteis{ic("chd","s")}</div></div></div>
<div class="field"><label>Onde se pede</label><div class="inp">Balcão único · Câmara Municipal do Sardoal</div></div>
<div class="field"><label>Documentos necessários</label><div class="inp" style="margin-bottom:8px">Requerimento de licença{ic("x","s")}</div><div class="inp">Planta do recinto{ic("x","s")}</div><div style="color:var(--g);font-weight:600;font-size:13px;margin-top:8px">+ Adicionar documento</div></div>
<div class="g2" style="gap:14px"><div class="field"><label>Taxa</label><div class="inp ph">[valor] €</div></div><div class="field"><label>Fonte</label><div class="inp">Regulamento municipal</div></div></div>
<div class="field"><label>Nota para as associações</label><div class="inp" style="height:80px;align-items:flex-start;padding-top:14px;border-radius:18px">Em vésperas de feriado o horário pedido pode ser reduzido.</div></div>
<div class="field"><label>PDF (opcional)</label><div class="inp" style="border-style:dashed;color:var(--mut)"><span class="row" style="gap:8px">{ic("up","s")}Anexar PDF do regulamento</span></div></div>
<div style="background:{"#E4EEE6" if publicada else "#F4DEDC"};color:{"var(--g2)" if publicada else "var(--red)"};border-radius:16px;padding:16px 18px"><div class="row" style="gap:10px;align-items:flex-start;margin-bottom:12px">{ic("check" if publicada else "warn")}<div style="font-weight:600;font-size:14px">{"Publicada hoje, 9h12" if publicada else "Ao publicar, 3 associações com 4 eventos afetados veem a checklist atualizada e recebem um alerta."}</div></div><div class="btn" style="width:100%">{"Ver histórico" if publicada else "Publicar alteração"}</div></div></div>'''
    body = f'''{topo}{top("Regras de licenciamento do concelho","O que publicar aqui atualiza as checklists de todas as associações do Sardoal", '<span class="btn">Nova regra</span>')}
<div style="display:grid;grid-template-columns:1fr 440px;gap:24px;align-items:start"><div><div class="tbl"><table><tr><th>Regra</th><th>Aplica-se a</th><th>Antecedência</th><th>Verificada</th></tr>{tr}</table></div><div class="mut sm" style="margin-top:14px;padding:0 6px">Cada regra tem antecedência, onde se pede, documentos, taxa, fonte, nota para as associações e, se quiser, um PDF.</div></div>{lado}</div>'''
    return page(body, CAMARA_MENU, 'regras', 'PR', badge_doc=False)
PAGES['C1-regras-concelho'] = c1()
PAGES['C1-regras-concelho-publicada'] = c1(True)

# ---------- D administração ----------
ADM = dict(initials='JA', badge_doc=False)

def d1():
    def s(i, l, n, d, c='', r=''): return f'<div class="stat"><div class="l"><i class="{c}">{ic(i)}</i>{l}</div><div class="n {r}">{n}</div><div class="d">{d}</div></div>'
    body = f'''{top("Painel de administração","Contas, regras e pedidos da AssocIA")}
<div class="g4" style="margin-bottom:20px">{s("bld","Associações com subscrição ativa","14","4 Normal e 10 Premium, todas no Sardoal")}{s("clock","Em período experimental","3","Terminam nos próximos 30 dias","y")}{s("bld","Câmaras com conta","1","Câmara Municipal do Sardoal")}
<div class="stat"><div class="l"><i>{ic("wallet")}</i>Receita anual recorrente <span class="pill cream" style="margin-left:auto">modo de teste</span></div><div class="n">3.800 €</div><div class="d">Normal 4 × 200 € · Premium 10 × 300 €</div></div></div>
<div class="g2" style="margin-bottom:20px">{s("doc","Documentos lidos pela IA este mês","27","Atas, planos e estatutos","y")}{s("mail","Alertas enviados este mês","312","Emails 30, 15 e 7 dias antes","y")}</div>
<div class="g3" style="align-items:start"><div class="card"><h2>Regras a rever</h2><div class="mut sm" style="margin-bottom:12px">Verificadas há mais de 6 meses</div><div class="row between"><div><b style="font-weight:600">IGAC · Registo de promotor ocasional</b><div class="mut xs">Verificada há 7 meses</div></div><div class="row"><span class="pill red">Rever</span><span style="color:var(--g);font-weight:600">Abrir</span></div></div></div>
<div class="card"><h2>Pedidos pendentes</h2><b style="font-weight:600">Pedido de conta municipal · Abrantes</b><div class="mut xs" style="margin:2px 0 16px">Recebido a 26 set 2026 · serviço de licenciamento</div><div class="row"><span class="btn gr">Validar</span><span class="btn dg">Recusar</span></div></div>
<div class="card"><h2>Lista de espera por concelho</h2><div class="row between" style="margin-bottom:12px"><b style="font-weight:600;width:100px">Abrantes</b><div class="prog" style="flex:1"><i style="width:100%"></i></div><span class="mut sm">2 associações</span></div><div class="row between"><b style="font-weight:600;width:100px">Constância</b><div class="prog" style="flex:1"><i style="width:50%"></i></div><span class="mut sm">1 associação</span></div></div></div>'''
    return page(body, ADMIN_MENU, 'painel', **ADM)
PAGES['D1-painel-admin'] = d1()

def d2():
    linhas = [('Associação de Jovens do Sardoal', 'Associação', 'Premium', 'Sardoal', ('', 'Ativa'), 5, 'Hoje'), ('Associação Cultural Vila Viva', 'Associação', 'Normal', 'Sardoal', ('cream', 'Experimental até 20 out'), 3, 'Ontem'), ('Clube Desportivo Ribeira Alta', 'Associação', 'Premium', 'Sardoal', ('', 'Ativa'), 4, '25 set'), ('Grupo de Teatro O Palco', 'Associação', 'Normal', 'Sardoal', ('red', 'Pagamento falhado'), 2, '18 set'), ('Câmara Municipal do Sardoal', 'Câmara', '—', 'Sardoal', ('', 'Ativa'), 2, 'Hoje')]
    tr = ''.join(f'<tr><td style="font-weight:600">{n}</td><td>{t}</td><td>{p}</td><td>{c}</td><td><span class="pill {e[0]}">{e[1]}</span></td><td>{m}</td><td class="mut">{u}</td><td style="color:var(--g);font-weight:600">Ver</td></tr>' for n, t, p, c, e, m, u in linhas)
    tr += '<tr><td style="font-weight:600">Pedido de conta municipal</td><td>Câmara</td><td>—</td><td>Abrantes</td><td><span class="pill gray">Pedido pendente</span></td><td>—</td><td>—</td><td><div class="row"><span class="btn gr sm">Validar</span><span class="btn dg sm">Recusar</span></div></td></tr>'
    body = f'''{top("Contas","Associações e câmaras registadas na AssocIA")}<div class="row between" style="margin-bottom:18px"><div class="chips"><span class="chip on">Todas</span><span class="chip">Associações</span><span class="chip">Câmaras</span><span class="chip">Experimental</span><span class="chip">Pagamento falhado</span></div><div class="inp" style="width:280px;color:var(--mut2);justify-content:flex-start">{ic("search","s")}Pesquisar conta</div></div>
<div class="tbl"><table><tr><th>Nome</th><th>Tipo</th><th>Plano</th><th>Concelho</th><th>Estado</th><th>Membros</th><th>Último acesso</th><th>Ações</th></tr>{tr}</table></div>'''
    return page(body, ADMIN_MENU, 'contas', **ADM)
PAGES['D2-contas'] = d2()

def d3():
    body = f'''{top("Concelhos","Quem mantém as regras de cada concelho")}<div class="tbl"><table><tr><th>Concelho</th><th>Estado</th><th>Regras</th><th>Última verificação</th><th>Associações</th><th>Ações</th></tr>
<tr><td style="font-weight:600">Sardoal</td><td><span class="pill">Conta municipal</span></td><td>8 regras</td><td>12 set 2026</td><td>14 associações</td><td style="color:var(--g);font-weight:600">Ver regras</td></tr>
<tr><td style="font-weight:600">Abrantes</td><td><span class="pill cream">Mantido pela equipa AssocIA</span></td><td>3 regras em preparação</td><td>20 set 2026</td><td>Lista de espera: 2</td><td><span class="btn sec sm">Convidar câmara</span></td></tr>
<tr><td style="font-weight:600">Constância</td><td><span class="pill gray">Sem regras</span></td><td>—</td><td>—</td><td>Lista de espera: 1</td><td style="color:var(--g);font-weight:600">Criar regras</td></tr></table></div>
<div class="note gy" style="margin-top:20px;background:transparent;border:1px dashed #BDBAB0">{ic("help")}Quando a câmara adere, as regras passam a ser geridas por ela.</div>'''
    return page(body, ADMIN_MENU, 'concelhos', **ADM)
PAGES['D3-concelhos'] = d3()

def d4():
    body = f'''<div class="top" style="margin-bottom:14px"><div><h1>Regras de concelhos sem conta municipal</h1><div class="sub">Mantidas pela equipa AssocIA até a câmara aderir</div></div><div class="tools"><div class="search">Pesquisar…<i>{ic("search","s")}</i></div><div class="bell">{ic("bell")}</div></div></div>
<div class="row" style="margin-bottom:20px"><div class="inp" style="width:240px;justify-content:flex-start">{ic("pin","s")}Concelho: Abrantes</div><span class="btn sec">Pedir validação à câmara</span><span class="btn">Nova regra</span></div>
<div class="note" style="margin-bottom:20px">{ic("warn")}<div><b style="font-weight:600">Este concelho não tem conta municipal.</b><div class="sm">As regras são mantidas pela equipa AssocIA e aparecem às associações como “verificadas pela equipa AssocIA”.</div></div></div>
<div class="tbl"><table><tr><th>Regra</th><th>Fonte</th><th>Verificada</th><th>Estado</th></tr><tr><td style="font-weight:600">Licença especial de ruído</td><td>Regulamento municipal [ref.]</td><td>20 set 2026</td><td><span class="pill">Verificada</span></td></tr><tr><td style="font-weight:600">Cedência de espaços municipais</td><td>Regulamento municipal [ref.]</td><td>—</td><td><span class="pill cream">Por verificar</span></td></tr><tr><td style="font-weight:600">Comunicação de venda de bebidas</td><td>Regulamento municipal [ref.]</td><td>—</td><td><span class="pill cream">Por verificar</span></td></tr></table></div>'''
    return page(body, ADMIN_MENU, 'regras', **ADM)
PAGES['D4-regras-sem-conta'] = d4()

def d5():
    rs = [('IGAC', 'Registo de promotor ocasional', 'Até 3 espetáculos por ano', 'Portal da IGAC', 'mar 2026', 'Rever'), ('IGAC / câmara', 'Mera comunicação prévia de espetáculos artísticos', 'Submetida no ePortugal', 'ePortugal', '2 set 2026', 'OK'), ('SPA', 'Direitos de autor', 'Festa ou baile ao ar livre até 1.000 pessoas · mínimo de 81,50 €/dia em 2026', 'Tabela SPA 2026', '2 set 2026', 'OK'), ('PassMúsica', 'Direitos conexos', 'Música gravada', 'PassMúsica', '2 set 2026', 'OK'), ('Seguradora', 'Seguro de responsabilidade civil', 'Eventos abertos ao público', 'Base verificada', '2 set 2026', 'OK'), ('RCBE', 'Confirmação anual e atualização', 'Até 31 dez e sempre que há alterações', 'Portal do RCBE', '2 set 2026', 'OK'), ('IPDJ', 'Apoio pontual (PAJ)', 'Até 1.500 € · candidaturas de 25 fev a 2 out 2026', 'IPDJ', '2 set 2026', 'OK'), ('RNAJ', 'Inscrição para acesso a apoios', 'Associações juvenis', 'IPDJ', '2 set 2026', 'OK')]
    tr = ''.join(f'<tr><td>{e}</td><td style="font-weight:600">{r}</td><td class="sm">{a}</td><td class="sm">{f}</td><td class="sm">{v}</td><td><span class="pill {"red" if s=="Rever" else ""}">{s}</span></td></tr>' for e, r, a, f, v, s in rs)
    cam = ''.join(f'<div class="row" style="align-items:flex-start;gap:12px;margin-bottom:14px"><span class="chk on" style="margin-top:2px;background:{c};border-color:{c}"></span><div><b style="font-weight:600">{t}</b><div class="mut sm">{d}</div></div></div>' for c, t, d in [('var(--g)', '1. Base verificada', 'Regras com fonte e data de verificação.'), ('#E4CF9E', '2. Pesquisa de IA limitada a sites oficiais', 'gov.pt, ipdj.gov.pt, Diário da República e câmaras. Marcada como “não verificado”.'), ('#BDBAB0', '3. Não sei, pergunte à câmara ou à junta', 'Quando nenhuma fonte responde, indica a quem perguntar.')])
    body = f'''{top("Base verificada nacional","Regras que valem em todo o país, com fonte e data de verificação", '<span class="btn">Nova regra nacional</span>')}<div class="tbl" style="margin-bottom:22px"><table><tr><th>Entidade</th><th>Regra</th><th>Aplica-se a</th><th>Fonte</th><th>Verificada em</th><th>Estado</th></tr>{tr}</table></div>
<div class="card" style="padding:28px"><h2>Camadas de conhecimento</h2>{cam}</div>'''
    return page(body, ADMIN_MENU, 'base', **ADM)
PAGES['D5-base-nacional'] = d5()
