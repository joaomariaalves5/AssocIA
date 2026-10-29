"""B · Associação: utilizadores, notificações, definições, assistente, tesouraria, email, telemóvel, passagem."""
from lib import *

PAGES = {}
D = DIRECAO_MENU

# ---------- B14 utilizadores e perfis ----------
def b14():
    def c(on): return f'<span class="chk {"on" if on else ""}">{ic("check","s") if on else ""}</span>'
    def lin(ini, cls, nome, cargo, p, fin, adm, ult, extra=''):
        cells = ''.join(f'<td style="text-align:center">{c(x)}</td>' for x in (p[0], p[1], p[2], fin, adm))
        return f'<tr><td><div class="row"><span class="av {cls}" style="width:40px;height:40px">{ini}</span><div><div style="font-weight:600">{nome} {extra}</div><div class="mut xs">{cargo}</div></div></div></td>{cells}<td class="mut sm">{ult}</td></tr>'
    tr = lin('IM', '', 'Inês Martins', 'Presidente', (1, 0, 0), 1, 1, 'Hoje, 9h40') + \
         lin('TL', 'd', 'Tiago Lopes', 'Vice-Presidente', (1, 0, 0), 1, 0, 'Ontem') + \
         lin('AC', 'l', 'Ana Costa', 'Tesoureira', (1, 0, 0), 1, 0, 'Há 3 dias') + \
         lin('RF', 'c', 'Rui Fernandes', 'Presidente da Mesa', (0, 1, 0), 0, 0, '25 set') + \
         lin('MS', 'y', 'Marta Sousa', 'Colaboradora', (0, 0, 1), 0, 0, '—', '<span class="pill cream" style="margin-left:6px">Convite pendente</span>')
    body = f'''{top("Utilizadores e perfis","Cada pessoa tem a sua conta e um ou mais perfis. Os alertas vão para o perfil a que o prazo diz respeito.", '<span class="btn">Convidar utilizador</span>')}
<div class="note" style="margin-bottom:20px">{ic("warn")}<div><b style="font-weight:600">A Marta Sousa ainda não aceitou o convite.</b> Até aceitar, os alertas do perfil Colaborador não chegam a ninguém. <span style="text-decoration:underline;font-weight:600">Reenviar convite</span></div></div>
<div style="display:grid;grid-template-columns:1fr 290px;gap:20px;align-items:start"><div class="tbl cmp"><table><tr><th>Utilizador</th><th style="text-align:center">Direção</th><th style="text-align:center">Mesa da AG</th><th style="text-align:center">Colaborador</th><th style="text-align:center">Acesso a finanças</th><th style="text-align:center">Administrador</th><th>Último acesso</th></tr>{tr}</table></div>
<div class="col" style="gap:20px"><div class="card"><div class="ph-line">Plano</div><h2 style="margin:6px 0 4px">Premium</h2><div class="mut sm" style="margin-bottom:12px">5 contas · contas ilimitadas</div><div class="row" style="gap:6px"><span class="pill">Direção</span><span class="pill">Mesa da AG</span><span class="pill">Colaborador</span></div></div>
<div class="card"><div class="row between"><div><div style="font-weight:600">Colaboradores podem ver os sócios</div><div class="mut xs" style="margin-top:2px">Fichas, quotas e lista em leitura</div></div><div class="tog on"></div></div></div>
<div class="note gy">{ic("lock")}Só o administrador da conta gere utilizadores e a subscrição.</div></div></div>'''
    return page(body, D, 'utilizadores', extra_css='.cmp th,.cmp td{padding:14px 10px}.cmp th{font-size:10px}')
PAGES['B14-utilizadores-perfis'] = b14()

# ---------- B15 notificações ----------
def b15():
    def n(ico, cls, tit, sub, acao='', ia=False, nova=False, titb=False):
        ia_t = f'<span class="ia" style="margin-bottom:4px">{ic("spark","s")}Gerado por IA</span><br>' if ia else ''
        a = f'<span style="color:var(--g);font-weight:600;font-size:14px">{acao}</span>' if acao else ''
        d = '<span style="width:9px;height:9px;border-radius:5px;background:var(--blue)"></span>' if nova else ''
        bg = '#fff' if nova else 'transparent'
        return f'<div class="row between" style="background:{bg};padding:18px 24px;border-radius:0;gap:20px"><div class="row" style="gap:16px;align-items:flex-start"><span class="av {cls}" style="width:44px;height:44px">{ic(ico)}</span><div>{ia_t}<div style="font-weight:{600 if titb else 500};font-size:15px">{tit}</div><div class="mut xs" style="margin-top:2px">{sub}</div></div></div><div class="row" style="gap:20px">{a}{d}</div></div>'
    body = f'''{top("Notificações","Alertas de prazos, alterações da câmara e propostas da IA", '<span class="btn sec">Marcar todas como lidas</span>')}
<div class="row between" style="margin-bottom:20px"><div class="chips"><span class="chip on">Todas</span><span class="chip">Para o meu perfil</span><span class="chip">Não lidas</span></div><span style="color:var(--g);font-weight:600">Preferências de alertas</span></div>
<div class="ph-line" style="margin-bottom:10px">Hoje</div><div style="border-radius:20px;overflow:hidden;margin-bottom:26px">
{n("spark","","A IA leu a ata n.º 12 e propôs 3 prazos","Documentos · 9h30","Rever",True,True,True)}{n("bld","c","A Câmara Municipal do Sardoal atualizou a regra da licença especial de ruído. A checklist da Festa de Halloween mudou.","Eventos e licenças · 9h12","Ver o que mudou",False,True,True)}{n("check","c","O Tiago Lopes (Direção) marcou “Pedido de cedência do Mercado Municipal” como tratada","Eventos e licenças · 8h50")}</div>
<div class="ph-line" style="margin-bottom:10px">Semana passada</div><div style="margin-bottom:26px">{n("clock","y","Faltam 7 dias: candidatura ao apoio pontual do IPDJ","Email enviado ao perfil Direção · sexta, 25 set","Abrir tarefa")}{n("clock","y","Faltam 15 dias: licença especial de ruído","Email enviado ao perfil Direção · quinta, 24 set","Abrir tarefa")}</div>
<div class="ph-line" style="margin-bottom:10px">Anteriores</div>{n("users","c","A Marta Sousa ainda não aceitou o convite","Utilizadores e perfis · 21 set","Reenviar")}'''
    return page(body, D, 'painel')
PAGES['B15-notificacoes'] = b15()

# ---------- B16 definições ----------
def b16():
    def tog(t, on=True): return f'<div class="row between" style="padding:12px 0"><span>{t}</span><div class="tog {"on" if on else ""}"></div></div>'
    def cmp(nome, preco, perfis, contas, atual):
        b = 'border:2px solid var(--g);background:#F2F7F3' if atual else 'border:1.2px solid #E3E0D8'
        tag = '<span class="pill dark" style="background:var(--g)">Plano atual</span>' if atual else ''
        return f'<div style="{b};border-radius:18px;padding:18px 20px;flex:1"><div class="row between"><b style="font-weight:700;font-size:17px">{nome}</b>{tag}</div><div style="font-size:26px;font-weight:700;margin:6px 0">{preco} <span class="mut" style="font-size:13px;font-weight:500">por ano</span></div><div class="sm mut">{perfis}</div><div class="sm mut">{contas}</div></div>'
    body = f'''{top("Definições","A sua conta, a associação e a subscrição")}
<div style="display:grid;grid-template-columns:240px 1fr;gap:24px;align-items:start"><div class="col" style="gap:6px"><div style="background:#fff;border-radius:14px;padding:12px 16px;font-weight:600;color:var(--g)">A minha conta</div><div style="padding:12px 16px;color:var(--mut)">Associação</div><div style="padding:12px 16px;color:var(--mut)">Subscrição</div><div style="padding:12px 16px;color:var(--mut)">Dados e privacidade</div></div>
<div class="col" style="gap:20px"><div class="card" style="padding:28px"><h2 style="font-size:20px;margin-bottom:18px">A minha conta</h2><div class="g2"><div class="field"><label>Nome</label><div class="inp">Inês Martins</div></div><div class="field"><label>Email</label><div class="inp">ines.martins@exemplo.pt</div></div></div><div class="field"><label>Password</label><div class="row"><div class="inp" style="flex:1"><span class="row" style="gap:10px">{ic("key","s")}••••••••••</span></div><span class="btn sec">Alterar password</span></div></div><div class="hl"></div><div style="font-weight:600">Preferências de alertas</div>{tog("Email 30 dias antes")}{tog("Email 15 dias antes")}{tog("Email 7 dias antes")}{tog("Resumo semanal à segunda-feira", False)}</div>
<div class="card" style="padding:28px"><h2 style="font-size:20px;margin-bottom:18px">Associação</h2><div class="g2"><div class="field"><label>Nome</label><div class="inp">Associação de Jovens do Sardoal</div></div><div class="field"><label>NIF (NIPC)</label><div class="inp">516 000 001</div></div></div><div class="g3"><div class="field"><label>Concelho</label><div class="inp">Sardoal{ic("chd","s")}</div></div><div class="field"><label>Início do mandato</label><div class="inp">15 mar 2025</div></div><div class="field"><label>Fim do mandato</label><div class="inp">15 mar 2027</div></div></div><div class="row" style="background:#EAE8E2;border-radius:14px;padding:12px 16px;width:fit-content;gap:12px">{ic("doc")}<div><b style="font-weight:600">Estatutos · estatutos-2024.pdf</b><div class="mut xs">PDF · 380 KB</div></div></div></div>
<div class="card" style="padding:28px"><div class="row between" style="margin-bottom:18px"><h2 style="font-size:20px;margin:0">Subscrição</h2><span class="pill cream">Modo de teste</span></div>
<div style="background:#E9F1EB;border-radius:18px;padding:18px 22px;margin-bottom:18px" class="row between"><div><div class="row" style="gap:10px"><b style="font-weight:700;font-size:18px">Plano Premium</b><span class="pill">Ativa</span></div><div class="sm" style="color:var(--g2);margin-top:4px">300 €/ano · período experimental até 28 out 2026 · primeira cobrança a 28 out 2026</div></div><div class="row"><span class="btn sec sm">Alterar método de pagamento</span><span style="color:var(--mut);font-weight:600;font-size:13px">Cancelar renovação</span></div></div>
<div style="font-weight:600;margin-bottom:12px">Planos</div><div class="row" style="gap:16px;align-items:stretch;margin-bottom:12px">{cmp("Normal","200 €","Perfil Direção","Até 3 contas pessoais",False)}{cmp("Premium","300 €","Os 3 perfis: Direção, Mesa da AG e Colaborador","Contas ilimitadas",True)}</div><span class="btn sec sm">Mudar para o plano Normal</span>
<div style="font-weight:600;margin:20px 0 6px">Pagamentos</div><div class="mut sm" style="padding:14px 0;border-top:1px solid #EEECE6">Ainda sem pagamentos: o primeiro mês é grátis. O primeiro recibo aparece depois da primeira cobrança.</div></div>
<div class="card" style="padding:28px"><h2 style="font-size:20px;margin-bottom:16px">Dados e privacidade</h2><div class="row between" style="margin-bottom:16px"><div><div style="font-weight:600">Exportar todos os dados (RGPD)</div><div class="mut sm">Recebe um ficheiro com sócios, documentos, prazos e histórico.</div></div><span class="btn sec">Exportar dados</span></div><div style="border:1.5px solid var(--red);border-radius:18px;padding:18px 22px" class="row between"><div class="row" style="gap:14px;color:var(--red)">{ic("trash")}<div><b style="font-weight:600">Zona de perigo · Eliminar a conta da associação</b><div class="sm">Apaga os dados de sócios, documentos e prazos. Não pode ser desfeito.</div></div></div><span class="btn dg">Eliminar conta</span></div></div></div></div>'''
    return page(body, D, 'definicoes')
PAGES['B16-definicoes-subscricao'] = b16()

# ---------- B17 assistente ----------
def b17():
    def u(t): return f'<div style="display:flex;justify-content:flex-end;margin:14px 0"><div style="background:var(--g);color:#fff;padding:14px 22px;border-radius:22px 22px 6px 22px;max-width:520px">{t}</div></div>'
    def a(t, extra=''): return f'<div class="row" style="align-items:flex-start;margin:14px 0"><span class="av" style="background:#fff;border:1.2px solid #BDBAB0;width:40px;height:40px;color:var(--blue)">{ic("spark","s")}</span><div style="background:#fff;border:1px solid #E7E4DC;padding:16px 22px;border-radius:22px 22px 22px 6px;max-width:620px;font-size:14px;line-height:1.55">{t}{extra}</div></div>'
    body = f'''<div class="note" style="margin-bottom:18px;border-radius:14px">{ic("warn")}Fase seguinte · não incluído no MVP</div>{top("Assistente","Perguntas sobre prazos, licenças e obrigações, sempre com a fonte")}
<div class="card out" style="padding:14px 22px;margin-bottom:20px;border-radius:14px;box-shadow:none"><div class="row" style="color:var(--blue)">{ic("spark")}Está a falar com um assistente de IA. As respostas indicam sempre a fonte.</div></div>
<div style="display:grid;grid-template-columns:1fr 320px;gap:20px;align-items:start"><div class="card" style="padding:26px">{u("Para uma festa na sede com música, precisamos de licença de ruído?")}{a("Sim. No Sardoal, um evento com música amplificada precisa de licença especial de ruído, pedida no balcão único da câmara com 15 dias úteis de antecedência.", f'<div style="margin-top:10px"><span class="src">{ic("shield","s")}Base verificada · regra do concelho · 12 set 2026</span></div><div style="margin-top:12px">Se a festa for em espaço fechado e terminar antes das 23h, não tenho essa informação verificada.</div><div style="margin-top:8px"><span class="pill cream">Não sei · pergunte à Câmara Municipal do Sardoal, serviço de licenciamento</span></div>')}{u("Até quando temos de confirmar o RCBE?")}{a("Até 31 de dezembro de cada ano. Também tem de o atualizar sempre que a direção muda.", f'<div style="margin-top:10px"><span class="src">{ic("shield","s")}Base verificada · RCBE · 2 set 2026</span></div>')}
<div class="hl"></div><div class="chips" style="margin-bottom:14px"><span class="pill gray" style="height:30px">Que licenças precisa um arraial?</span><span class="pill gray" style="height:30px">Quando fecha o apoio do IPDJ?</span><span class="pill gray" style="height:30px">O que muda com a nova direção?</span></div><div class="row"><div class="inp" style="flex:1;color:var(--mut2);justify-content:flex-start">Pergunte sobre prazos, licenças ou obrigações…</div><span class="nb" style="background:var(--blue);color:#fff;width:48px;height:48px;border-radius:24px">{ic("send")}</span></div></div>
<div class="card"><h2>Camadas de conhecimento</h2><div class="row" style="align-items:flex-start;margin-bottom:14px"><span class="chk on" style="margin-top:2px"></span><div><b style="font-weight:600">Base verificada</b><div class="mut xs">Regras com fonte e data de verificação.</div></div></div><div class="row" style="align-items:flex-start;margin-bottom:14px"><span class="chk" style="background:#F5EDD8;border-color:#F5EDD8;margin-top:2px"></span><div><b style="font-weight:600">Pesquisa em sites oficiais · não verificado</b><div class="mut xs">gov.pt, IPDJ, Diário da República, câmaras.</div></div></div><div class="row" style="align-items:flex-start"><span class="chk" style="background:#E4E8E3;border-color:#E4E8E3;margin-top:2px"></span><div><b style="font-weight:600">Não sei · pergunte a…</b><div class="mut xs">Indica a entidade certa em vez de inventar.</div></div></div></div></div>'''
    return page(body, D, 'assistente')
PAGES['B17-assistente'] = b17()

# ---------- B18 tesouraria ----------
def b18():
    def f(t, i): return f'<div class="card" style="opacity:.6"><span class="av c" style="width:44px;height:44px;border-radius:14px">{ic(i)}</span><h2 style="margin:14px 0 8px">{t}</h2><span class="pill gray">Em breve</span></div>'
    body = f'''<div class="note" style="margin-bottom:18px;border-radius:14px">{ic("warn")}Em breve · não incluído no MVP</div>{top("Tesouraria","Receitas, despesas e relatório de contas da associação")}
<div class="card" style="text-align:center;padding:60px 40px;margin-bottom:20px"><span style="width:84px;height:84px;border-radius:42px;background:var(--gl);display:inline-flex;align-items:center;justify-content:center;color:var(--g)">{ic("wallet","l")}</span><h1 style="font-size:26px;font-weight:700;margin:20px 0 8px">A Tesouraria chega numa fase seguinte</h1><p class="mut" style="margin-bottom:22px">Por agora, registe os pagamentos das quotas em Sócios e quotas.</p><span class="btn lg">Ir para Quotas</span></div>
<div class="g3">{f("Receitas","bar")}{f("Despesas","wallet")}{f("Relatório de contas","doc")}</div>'''
    return page(body, D, 'tesouraria')
PAGES['B18-tesouraria'] = b18()

# ---------- B19 email ----------
def b19():
    body = f'''<div style="width:680px;margin:30px auto 0;background:#fff;border-radius:6px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,.08)"><div style="background:#EAE8E2;padding:20px 26px"><div style="font-size:19px;font-weight:600">Faltam 15 dias: licença especial de ruído · Festa de Halloween</div><div class="mut sm" style="margin-top:6px">De: AssocIA · Alertas &nbsp; Para: Inês Martins</div></div>
<div style="background:#fff;padding:26px 40px;border-bottom:1px solid #EEECE6"><img src="{LOGO}" style="width:150px"></div>
<div style="padding:34px 40px"><div style="font-weight:600;font-size:17px;margin-bottom:14px">Olá Inês,</div><p style="font-size:16px;line-height:1.6;margin-bottom:22px">A licença especial de ruído para a <b style="font-weight:700">Festa de Halloween com 3 DJs</b> (31 out, Mercado Municipal do Sardoal) tem de ser pedida até <b style="color:var(--red);font-weight:700">9 de outubro</b>.</p>
<div style="background:#EAE8E2;border-radius:14px;padding:20px 24px;margin-bottom:18px"><div class="row" style="margin-bottom:10px;align-items:flex-start"><span class="mut" style="width:70px;font-weight:600">O quê</span>Licença especial de ruído</div><div class="row" style="margin-bottom:10px;align-items:flex-start"><span class="mut" style="width:70px;font-weight:600">Onde</span>Balcão único da Câmara Municipal do Sardoal</div><div class="row" style="align-items:flex-start"><span class="mut" style="width:70px;font-weight:600">Prazo</span>15 dias úteis antes do evento</div></div>
<span class="src" style="margin-bottom:22px">{ic("shield","s")}Fonte: regra do concelho · verificada a 12 set 2026</span><br><span class="btn lg" style="margin-top:14px">Abrir checklist</span></div>
<div style="background:#EAE8E2;padding:20px 40px;font-size:12px;color:var(--mut)">Recebe este email porque tem o perfil Direção na Associação de Jovens do Sardoal. <u>Gerir alertas</u></div></div>'''
    return page(body, pad_left=False, extra_css='.app{padding:0 0 60px}')
PAGES['B19-email-alerta'] = b19()

# ---------- B20 painel telemóvel ----------
PHONE_CSS = '''html,body{width:1440px}.app{padding:0;min-height:1400px}.ph{width:414px;height:880px;background:var(--bg);border-radius:46px;margin:0 auto;border:10px solid #1F1F23;position:relative;overflow:hidden;padding:20px 18px}
.frame{display:flex;justify-content:center;gap:56px;padding:60px 0 60px}.bn{position:absolute;left:0;right:0;bottom:0;height:78px;background:#fff;display:flex;justify-content:space-around;align-items:center;padding-bottom:10px}
.bn div{display:flex;flex-direction:column;align-items:center;font-size:10px;gap:3px;color:var(--mut)}.bn .on{color:var(--g);font-weight:600}.mt{font-size:12px;padding:0 6px 10px;display:flex;justify-content:space-between;font-weight:600}'''
def tel(corpo, on):
    nav = ''.join(f'<div class="{"on" if k==on else ""}">{ic(i)}{k}</div>' for i, k in [('grid','Painel'),('cal','Calendário'),('ticket','Eventos'),('users','Sócios'),('dots','Mais')])
    return f'<div class="frame"><div class="ph"><div class="mt"><span>9:41</span><span>●●● ▮</span></div>{corpo}<div class="bn">{nav}</div></div></div>'

def b20():
    cor = f'''<div class="row between" style="margin:8px 0 14px"><img src="{LOGO}" style="width:104px"><div class="bell" style="width:40px;height:40px">{ic("bell","s")}</div></div><div style="font-size:22px;font-weight:600;margin-bottom:14px">Bom dia, Inês</div>
<div class="alert" style="padding:12px 14px;border-radius:14px;margin-bottom:12px;font-size:12px">{ic("warn")}<div><b style="font-size:13px">A candidatura ao apoio pontual do IPDJ fecha daqui a 4 dias</b></div></div>
<div class="g2" style="gap:10px;margin-bottom:12px"><div class="stat" style="padding:14px"><div class="d">Prazos 30 dias</div><div class="n" style="font-size:26px;margin-top:4px">6</div></div><div class="stat" style="padding:14px"><div class="d">Licenças por tratar</div><div class="n" style="font-size:26px;margin-top:4px">6 de 10</div></div></div>
<div class="card" style="padding:14px 16px;margin-bottom:12px"><b style="font-weight:600">Próximos prazos</b><div class="li" style="padding:10px 0"><div class="date red" style="width:46px;height:42px;font-size:16px">2<small>OUT</small></div><div style="flex:1" class="sm"><b style="font-weight:600">Candidatura ao apoio pontual</b></div><span class="pill red">4 dias</span></div><div class="li" style="padding:10px 0"><div class="date red" style="width:46px;height:42px;font-size:16px">9<small>OUT</small></div><div style="flex:1" class="sm"><b style="font-weight:600">Licença especial de ruído</b></div><span class="pill red">11 dias</span></div><div class="li" style="padding:10px 0"><div class="date" style="width:46px;height:42px;font-size:16px">16<small>OUT</small></div><div style="flex:1" class="sm"><b style="font-weight:600">Seguro RC</b></div><span class="pill">18 dias</span></div></div>
<div class="card out" style="padding:14px 16px"><span class="ia" style="height:22px;font-size:11px">{ic("spark","s")}Gerado por IA</span><div style="font-weight:600;margin:8px 0">3 propostas por confirmar</div><div class="btn sm" style="width:100%">Rever propostas</div></div>'''
    return page(tel(cor, 'Painel'), extra_css=PHONE_CSS, pad_left=False)
PAGES['B20-painel-telemovel'] = b20()

def b21():
    def t(tit, sub, quem, estado, fonte, extra=''):
        chk = f'<span class="chk on" style="width:26px;height:26px">{ic("check","s")}</span>' if estado == 'Tratada' else '<span class="chk" style="width:26px;height:26px"></span>'
        return f'<div class="li" style="align-items:flex-start;padding:12px 0">{chk}<div style="flex:1"><div style="font-weight:600;font-size:14px">{tit}</div><div class="mut xs">{sub}</div><div style="margin:6px 0 4px"><span class="src" style="height:22px;font-size:10px">{ic("shield","s")}{fonte}</span></div>{extra}<div class="xs mut">{quem} · <b style="font-weight:600;color:{"var(--g2)" if estado=="Tratada" else "var(--ink)"}">{estado}</b></div></div></div>'
    fc = 'Fonte: regra do concelho · 12 set 2026'; fb = 'Fonte: base AssocIA · 2 set 2026'
    cor = f'''<div class="row" style="margin:8px 0 12px"><span class="nb" style="background:#fff">{ic("chl","s")}</span><div><div style="font-weight:600;font-size:16px">Festa de Halloween com 3 DJs</div><div class="mut xs">31 out · Mercado Municipal do Sardoal</div></div></div>
<div class="card" style="padding:14px 16px;margin-bottom:10px"><div class="row between xs" style="margin-bottom:6px"><b style="font-weight:600">Checklist de licenças</b><span style="color:var(--g2);font-weight:600">4 de 10 tratadas</span></div><div class="prog"><i style="width:40%"></i></div></div>
<div class="note" style="padding:12px 14px;font-size:12px;border-radius:14px;margin-bottom:10px">{ic("help")}<div><b>Enquadramento a confirmar com a câmara.</b> Quem perguntar: Câmara Municipal do Sardoal</div></div>
<div class="card" style="padding:6px 16px;height:520px;overflow:hidden"><div class="ph-line" style="margin-top:10px;color:var(--g);font-size:10px">Câmara Municipal</div>{t("Pedido de cedência do Mercado Municipal","Pedido entregue a 21 set","Tiago · Direção","Tratada",fc)}{t("Licença especial de ruído","Balcão único, 15 dias úteis antes","Inês · Direção","até 9 out",fc)}{t("Licença de divertimento público","Necessária se for divertimento público","Inês · Direção","até 9 out",fc,'<span class="pill cream" style="height:20px;font-size:10px">Depende do enquadramento</span>')}<div class="ph-line" style="margin-top:6px;color:var(--g);font-size:10px">SPA</div>{t("Licença de direitos de autor","Mínimo de 81,50 € por dia","Ana · Direção","até 23 out",fb)}<div class="ph-line" style="margin-top:6px;color:var(--g);font-size:10px">Seguradora</div>{t("Seguro de responsabilidade civil","Apólice para 300 pessoas","Marta · Colaborador","até 16 out",fb)}</div>'''
    return page(tel(cor, 'Eventos'), extra_css=PHONE_CSS, pad_left=False)
PAGES['B21-checklist-telemovel'] = b21()

# ---------- B22 passagem de testemunho ----------
def b22():
    def blk(t, itens): return f'<div class="card" style="padding:26px"><h2 style="font-size:20px;margin-bottom:12px">{t}</h2>' + ''.join(f'<div class="li" style="padding:12px 0"><span class="av c" style="border-radius:10px;width:38px;height:38px">{ic(i)}</span><div><div style="font-weight:500">{a}</div><div class="mut xs">{b}</div></div></div>' for i, a, b in itens) + '</div>'
    body = f'''<div class="note" style="margin-bottom:18px;border-radius:14px">{ic("warn")}Fase seguinte · não incluído no MVP</div>
<div class="row between" style="margin-bottom:24px;align-items:flex-start"><div><h1 style="font-size:28px;font-weight:600;letter-spacing:-.3px">Passagem de testemunho · Mandato 2025–2027</h1><div class="mut" style="margin-top:4px">Resumo para a nova direção, a partir do que ficou guardado neste mandato</div></div><div class="row"><span class="btn">Gerar dossiê de passagem (PDF)</span></div></div>
<div class="g2" style="align-items:start"><div class="col" style="gap:20px">{blk("Obrigações em curso",[("clock","Confirmação anual do RCBE","31 dez 2026 · Direção"),("clock","Relatório do apoio municipal","31 jan 2027 · proposta da IA por confirmar"),("clock","Atualizar o RCBE depois da tomada de posse","Logo a seguir a 15 mar 2027")])}{blk("Documentos-chave",[("doc","Estatutos","Versão revista em 2024"),("doc","Atas n.º 1 a 12","Assembleias gerais e reuniões de direção"),("doc","Contratos de seguro","Responsabilidade civil e acidentes pessoais"),("doc","Plano de Atividades 2026","")])}</div>
<div class="col" style="gap:20px">{blk("Eventos realizados no mandato",[("ticket","Arraial de verão · 15 ago 2026","Nota: pedir a licença de ruído com 3 semanas."),("ticket","Festa de Halloween · 31 out 2026","Nota: confirmar o enquadramento com a câmara logo no início.")])}{blk("Contactos úteis",[("phone","Câmara Municipal do Sardoal","Serviço de licenciamento"),("phone","SPA","Representante local"),("phone","Seguradora","Mediador da associação"),("phone","IPDJ","Delegação regional")])}</div></div>
<div class="card" style="margin-top:20px;padding:26px"><h2 style="font-size:20px">A transferir para a nova direção</h2><div class="col" style="gap:12px"><div class="row"><span class="chk"></span>Titulares da conta bancária</div><div class="row"><span class="chk"></span>Acesso ao portal do RCBE</div><div class="row"><span class="chk on">{ic("check","s")}</span>Acessos à AssocIA (perfis e convites)</div></div></div>'''
    return page(body, D, 'utilizadores')
PAGES['B22-passagem-testemunho'] = b22()
