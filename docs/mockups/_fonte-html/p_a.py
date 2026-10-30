"""A · Acesso e registo."""
from lib import *

PAGES = {}

def steps(ativo, feitos=()):
    nomes = ['Associação', 'Plano', 'Equipa', 'Pagamento']
    out = ''
    for i, n in enumerate(nomes, 1):
        if i in feitos:
            c = f'<span class="chk on r" style="width:28px;height:28px;border:0">{ic("check","s")}</span>'
            col = 'var(--mut)'
        elif i == ativo:
            c = f'<span style="width:28px;height:28px;border-radius:14px;background:var(--g);color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600">{i}</span>'
            col = 'var(--ink)'
        else:
            c = f'<span style="width:28px;height:28px;border-radius:14px;border:1.5px solid #CFCCC3;color:var(--mut2);display:flex;align-items:center;justify-content:center;font-size:13px">{i}</span>'
            col = 'var(--mut2)'
        w = '<span style="width:36px;height:1.5px;background:#CFCCC3"></span>' if i < 4 else ''
        out += f'<div class="row" style="gap:10px;color:{col};font-weight:{600 if i==ativo else 500};font-size:14px">{c}{n}</div>{w}'
    return f'<div class="row" style="gap:14px">{out}</div>'

def wiz(ativo, feitos, body, largura=760, extra=''):
    return f'''<div style="position:absolute;left:0;right:0;top:0;height:136px;background:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 40px 0 50px"><img src="{LOGO}" style="width:158px">{steps(ativo, feitos)}</div>
<div style="padding-top:176px;width:{largura}px;margin:0 auto">{body}</div>{extra}'''

WIZ_CSS = '.app{padding:0;min-height:900px}h1.w{font-size:32px;font-weight:700;letter-spacing:-.5px;margin-bottom:8px}.sw{color:var(--mut);margin-bottom:26px}'

# ---------- A1 página inicial ----------
def a1():
    nav = f'''<div class="row between" style="padding:0 64px;height:96px;background:#fff"><img src="{LOGO}" style="width:150px">
<div class="row" style="gap:36px;font-size:13px;font-weight:500"><span>Funcionalidades</span><span>Como funciona</span><span>Preço</span><span>Para câmaras</span><span style="color:var(--g);font-weight:600">Entrar</span><span class="btn sm" style="height:40px">Experimentar grátis</span></div></div>'''
    hero = f'''<div style="background:#EAE8E2;padding:80px 64px 90px;display:flex;justify-content:space-between;gap:40px">
<div style="width:560px"><span class="pill" style="height:22px;background:transparent;color:#2F6A3A;padding:0;font-weight:500;font-size:12px"><span style="background:#DCEBDD;padding:3px 10px;border-radius:10px">Para associações juvenis, desportivas, culturais e recreativas</span></span>
<div class="hero" style="font-size:56px;margin:22px 0 20px">Menos papelada,<br>mais <span style="color:var(--blue)">associação!</span></div>
<p class="mut" style="font-size:16px;line-height:1.55;max-width:500px">Prazos, licenças e sócios da sua associação num só sítio, com avisos por email antes de cada prazo. A IA lê as suas atas e o seu plano de atividades e propõe o calendário; a direção confirma.</p>
<div class="row" style="margin:28px 0 14px"><span class="btn">Experimentar 1 mês grátis</span><span class="btn sec">Ver como funciona</span></div><div class="xs mut">Sem compromisso · cancele quando quiser</div></div>
<div style="width:480px;position:relative"><div class="card" style="padding:26px 28px"><h3 style="margin-bottom:12px">Próximos prazos</h3>
<div class="li"><div class="date red">9<small>OUT</small></div><div style="flex:1" class="sm"><b style="font-weight:600;font-size:14px">Licença especial de ruído</b></div><span class="pill red">11 dias</span></div>
<div class="li"><div class="date">23<small>OUT</small></div><div style="flex:1" class="sm"><b style="font-weight:600;font-size:14px">Direitos de autor (SPA)</b></div><span class="pill">25 dias</span></div>
<div class="li"><div class="date">31<small>DEZ</small></div><div style="flex:1" class="sm"><b style="font-weight:600;font-size:14px">Confirmação anual do RCBE</b></div><span class="pill">94 dias</span></div></div>
<div class="card out" style="position:absolute;right:-30px;bottom:-56px;padding:14px 18px;width:330px"><span class="ia" style="height:22px;font-size:11px">{ic("spark","s")}Gerado por IA</span><div style="font-weight:600;margin-top:6px;font-size:14px">A IA encontrou 3 prazos na ata n.º 12</div></div></div></div>'''
    dor = '''<div style="background:#fff;padding:70px 64px"><div style="font-size:30px;font-weight:700;letter-spacing:-.5px;max-width:560px;line-height:1.2;margin-bottom:32px">Quem dirige uma associação faz-o de forma voluntária. A burocracia não espera por isso.</div>
<div class="g3"><div class="card" style="border:1px solid #E7E4DC"><div style="font-size:30px;font-weight:600;color:var(--g)">5 entidades</div><p class="mut sm" style="margin-top:6px">A câmara, a IGAC, a SPA, a PassMúsica e a seguradora, cada uma com o seu prazo.</p></div>
<div class="card" style="border:1px solid #E7E4DC"><div style="font-size:30px;font-weight:600;color:var(--red)">Até 1.500 €</div><p class="mut sm" style="margin-top:6px">O apoio do IPDJ que se perde quando se falha o prazo.</p></div>
<div class="card" style="border:1px solid #E7E4DC"><div style="font-size:30px;font-weight:600;color:var(--g)">A cada mandato</div><p class="mut sm" style="margin-top:6px">O conhecimento perde-se quando a direção muda.</p></div></div></div>'''
    func = f'''<div style="background:#EAE8E2;padding:70px 64px"><div style="font-size:30px;font-weight:700;letter-spacing:-.5px;margin-bottom:28px">Tudo o que a associação precisa, num só sítio</div>
<div class="g3"><div class="card"><div class="row" style="margin-bottom:14px"><span class="stat"><span class="l"><i style="margin:0">{ic("cal")}</i></span></span><span class="pill out">{ic("spark","s")}IA</span></div><h3>Calendário de obrigações com IA</h3><p class="mut sm" style="margin-top:6px">A IA lê as atas e o plano de atividades, propõe prazos e mostra de onde os tirou. A direção confirma.</p></div>
<div class="card"><div style="margin-bottom:14px"><span class="stat"><span class="l"><i style="margin:0">{ic("ticket")}</i></span></span></div><h3>Checklist de licenças por evento</h3><p class="mut sm" style="margin-top:6px">O que tratar, com quem e até quando, a partir do tipo de evento, do local e das datas.</p></div>
<div class="card"><div style="margin-bottom:14px"><span class="stat"><span class="l"><i style="margin:0">{ic("users")}</i></span></span></div><h3>Gestão de sócios</h3><p class="mut sm" style="margin-top:6px">Fichas, quotas, convocatórias e lista de sócios com direito a voto.</p></div></div>
<div class="row" style="margin-top:22px;gap:12px"><span class="chip">{ic("check","s")}Perfis para cada pessoa</span><span class="chip">{ic("check","s")}Alertas por email 30, 15 e 7 dias antes</span><span class="chip">{ic("check","s")}Repositório de documentos</span><span class="chip">{ic("check","s")}Regras por concelho</span></div></div>'''
    como = '''<div style="background:#fff;padding:70px 64px"><div style="font-size:30px;font-weight:700;letter-spacing:-.5px;margin-bottom:30px">Como funciona</div>
<div class="g4">''' + ''.join(f'<div><span style="width:36px;height:36px;border-radius:18px;background:{c};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:600;margin-bottom:14px">{i}</span><b style="font-weight:600;font-size:16px">{t}</b><p class="mut sm" style="margin-top:6px">{d}</p></div>' for i, c, t, d in [(1,'var(--g)','Registe a associação','Nome, concelho, mandato e apoios a que concorre.'),(2,'var(--g)','Escolha o plano e a equipa','Cada pessoa fica com o seu perfil: Direção, Mesa da AG ou Colaborador.'),(3,'var(--blue)','Carregue os documentos','A IA lê atas e planos e propõe os prazos.'),(4,'var(--g)','Receba os avisos','Por email, 30, 15 e 7 dias antes de cada prazo.')]) + '</div></div>'
    fonte = '''<div style="background:#EAE8E2;padding:50px 64px"><div style="background:#1F1F23;border-radius:22px;padding:44px 56px;display:flex;justify-content:space-between;align-items:center;gap:40px"><div style="color:#fff;max-width:420px"><div style="font-size:26px;font-weight:600;margin-bottom:10px">Cada regra tem fonte e data de verificação</div><p style="color:#B8B8B2;font-size:14px">Quando um caso é ambíguo, a AssocIA diz a quem perguntar em vez de decidir por si.</p></div>
<div class="card" style="width:470px"><div class="ph-line" style="margin-bottom:6px">Câmara municipal</div><h3>Licença especial de ruído</h3><p class="mut xs" style="margin:4px 0 10px">Eventos com música amplificada · 15 dias úteis antes · balcão único da câmara</p><span class="src">''' + ic("shield","s") + '''Fonte: regra do concelho · verificada a 12 set 2026</span> <span class="pill cream" style="margin-top:8px">Enquadramento a confirmar · Quem perguntar: Câmara Municipal</span></div></div></div>'''
    def plano(nome, preco, desc, itens, dest=False):
        li = ''.join(f'<div class="row" style="gap:10px;margin-bottom:10px;font-size:14px">{ic("check","s")}{i}</div>' for i in itens)
        b = 'border:2px solid var(--g)' if dest else 'border:1px solid #E1DED6'
        tag = '<span class="pill dark" style="position:absolute;top:-12px;left:28px">Recomendado</span>' if dest else ''
        return f'<div class="card" style="width:400px;position:relative;{b}">{tag}<div style="color:var(--g);font-weight:600">{nome}</div><div style="font-size:48px;font-weight:700;margin:6px 0 2px">{preco} <span class="mut" style="font-size:16px;font-weight:500">por ano</span></div><div class="mut sm" style="margin-bottom:18px">{desc}</div>{li}<div class="btn" style="width:100%;margin-top:14px">Começar o mês grátis</div></div>'
    preco = '<div style="background:#EAE8E2;padding:70px 64px;text-align:center"><div style="font-size:30px;font-weight:700;letter-spacing:-.5px;margin-bottom:8px">Dois planos, 1.º mês grátis nos dois</div><p class="mut" style="margin-bottom:40px">Sem compromisso. Cancele quando quiser.</p><div class="row" style="justify-content:center;gap:28px;align-items:stretch;text-align:left">' + \
        plano('Normal', '200 €', 'Para associações pequenas. Equivale a 16,67 € por mês.', ['Perfil Direção', 'Até 3 contas pessoais', 'Calendário de obrigações com IA', 'Checklists de licenças por evento', 'Sócios, quotas e convocatórias']) + \
        plano('Premium', '300 €', 'Para equipas com mais gente. Equivale a 25 € por mês.', ['Os 3 perfis: Direção, Mesa da AG e Colaborador', 'Contas ilimitadas', 'Tudo o que o plano Normal inclui', 'Colaboradores para as tarefas dos eventos'], True) + '</div></div>'
    cam = f'''<div style="background:#fff;padding:70px 64px;display:flex;justify-content:space-between;align-items:center"><div style="max-width:560px"><div class="ph-line" style="margin-bottom:10px">Para câmaras municipais</div><div style="font-size:30px;font-weight:700;letter-spacing:-.5px;line-height:1.2;margin-bottom:12px">Publique as regras do seu concelho uma vez. Todas as associações ficam a saber.</div><p class="mut">Quando muda uma regra, as checklists de todas as associações do concelho atualizam-se e quem tem eventos afetados recebe um alerta.</p></div>
<div class="card" style="width:340px;border:1px solid #E7E4DC"><span class="stat"><span class="l"><i style="margin:0">{ic("bld")}</i></span></span><div style="font-size:40px;font-weight:700;margin:12px 0 4px">0 €</div><div class="mut sm" style="margin-bottom:16px">Conta municipal, sempre gratuita</div><div class="btn gr" style="width:100%">Pedir conta municipal</div></div></div>'''
    rod = f'<div style="background:#1F1F23;padding:36px 64px;display:flex;justify-content:space-between;align-items:center;color:#B8B8B2;font-size:13px"><img src="{LOGO}" style="width:110px;filter:brightness(1.6)"><div class="row" style="gap:40px"><span>Termos de utilização</span><span>Política de privacidade (RGPD)</span><span>Contactos</span><span>© 2026 AssocIA</span></div></div>'
    return page(nav + hero + dor + func + como + fonte + preco + cam + rod, pad_left=False, extra_css='.app{padding:0}')
PAGES['A1-pagina-inicial'] = a1()

# ---------- A2 criar conta ----------
def a2(camara=False):
    ass_sel = not camara
    def opt(ico, tit, sub, sel):
        b = 'border:2px solid var(--g);background:#E9F1EB' if sel else 'border:1.2px solid #D8D5CC'
        radio = f'<span class="chk on r">{ic("check","s")}</span>' if sel else '<span class="chk r"></span>'
        return f'<div style="flex:1;{b};border-radius:16px;padding:14px 16px"><div class="row between" style="align-items:flex-start"><div class="row" style="gap:10px;align-items:flex-start"><span style="color:var(--g)">{ic(ico)}</span><div><div style="font-weight:600">{tit}</div><div class="mut xs" style="margin-top:2px">{sub}</div></div></div>{radio}</div></div>'
    tipo = f'<div class="field"><label style="font-size:14px">Que tipo de conta quer criar?</label><div class="row" style="gap:14px;align-items:stretch">{opt("users","Associação","Para quem gere uma associação",ass_sel)}{opt("bld","Câmara municipal","Para quem acompanha as associações do concelho",not ass_sel)}</div></div>'
    if camara:
        corpo = f'''<h2>Criar conta</h2><div class="mut" style="margin-bottom:22px">Já tem conta? <b style="color:var(--g);font-weight:600">Entrar</b></div>{tipo}
<div class="note gy" style="margin:6px 0 22px">{ic("info")}<div><b style="font-weight:600;color:var(--ink)">As contas municipais são validadas pela equipa AssocIA</b><div class="sm" style="margin-top:4px">Diga-nos de que câmara é e quem é o responsável. Confirmamos o pedido junto da câmara antes de ativar a conta.</div></div></div><div class="btn gr lg">Pedir conta municipal</div>'''
    else:
        corpo = f'''<h2>Criar conta</h2><div class="mut" style="margin-bottom:18px">Já tem conta? <b style="color:var(--g);font-weight:600">Entrar</b></div>{tipo}
<div class="field"><label>O seu nome</label><div class="inp">Inês Martins</div></div>
<div class="field"><label>Email</label><div class="inp"><span class="row" style="gap:10px">{ic("mail","s")}ines.martins@exemplo.pt</span></div></div>
<div class="field"><label>Password</label><div class="inp"><span class="row" style="gap:10px">{ic("lock","s")}••••••••••</span></div><div class="hint">Pelo menos 10 caracteres</div></div>
<div class="row" style="margin-bottom:18px;font-size:13px"><span class="chk on">{ic("check","s")}</span>Aceito os <b style="color:var(--g);font-weight:600">Termos de utilização</b> e a <b style="color:var(--g);font-weight:600">Política de privacidade</b></div>
<div class="btn lg">Criar conta e continuar</div><div class="xs mut" style="text-align:center;margin-top:14px">A seguir: associação, plano, equipa e pagamento</div>'''
    return split('<h1>Menos papelada, mais <em>associação!</em></h1>', ['Prazos, licenças e sócios num só sítio', 'Cada pessoa com o perfil certo', 'A IA propõe, a pessoa decide'], corpo)
PAGES['A2-criar-conta'] = a2()
PAGES['A2-criar-conta-estado-camara'] = a2(True)

# ---------- A3 associação ----------
def a3():
    corpo = f'''<h1 class="w">Fale-nos da sua associação</h1><div class="sw">Com estes dados, a AssocIA prepara o calendário de obrigações e as regras do seu concelho</div>
<div class="card" style="padding:28px 28px 12px"><div class="g2" style="grid-template-columns:2fr 1fr"><div class="field"><label>Nome da associação</label><div class="inp">Associação de Jovens do Sardoal</div></div><div class="field"><label>NIF (NIPC)</label><div class="inp">516 000 001</div></div></div>
<div class="field"><label>Concelho da sede</label><div class="inp">Sardoal{ic("chd","s")}</div>
<div style="border:1px solid #E3E0D8;border-radius:16px;padding:8px;margin-top:8px"><div class="row between" style="background:var(--gl);padding:10px 12px;border-radius:10px;color:var(--g2);font-weight:600;font-size:14px">Sardoal{ic("check","s")}</div><div class="row between" style="padding:10px 12px;font-size:14px">Abrantes<span class="pill cream">em preparação</span></div><div class="row between" style="padding:10px 12px;font-size:14px">Outro concelho<span class="pill gray">lista de espera</span></div></div></div>
<div class="note gr" style="margin-bottom:18px">{ic("shield")}O Sardoal tem as regras de licenciamento publicadas pela própria câmara</div>
<div class="hl" style="margin:8px 0 18px"></div><div style="font-weight:600;font-size:16px;margin-bottom:12px">Mandato da direção atual</div>
<div class="g3"><div class="field"><label>Início do mandato</label><div class="inp"><span class="row" style="gap:10px">{ic("cal","s")}15/03/2025</span></div></div><div class="field"><label>Duração do mandato</label><div class="inp">2 anos{ic("chd","s")}</div></div><div class="field"><label>Fim do mandato</label><div class="inp dis" style="background:#EAE8E2;border-color:#EAE8E2;font-weight:600">15 mar 2027</div></div></div></div>
<div class="row between" style="margin-top:22px"><span class="mut sm">Pode alterar estes dados depois, nas definições</span><span class="btn lg">Continuar</span></div>'''
    return page(wiz(1, (), corpo), extra_css=WIZ_CSS, pad_left=False)
PAGES['A3-configuracao-associacao'] = a3()

# ---------- A4 plano ----------
def a4():
    def plano(nome, preco, sub, itens, dest=False):
        li = ''.join(f'<div class="row" style="gap:10px;margin-bottom:11px;font-size:14px">{ic("check","s")}{i}</div>' for i in itens)
        b = 'border:2px solid var(--g)' if dest else 'border:2px solid transparent'
        tag = '<span class="pill dark" style="position:absolute;top:-12px;left:26px">Recomendado</span>' if dest else ''
        sel = f'<span class="chk on r" style="position:absolute;top:24px;right:24px">{ic("check","s")}</span>' if dest else '<span class="chk r" style="position:absolute;top:24px;right:24px"></span>'
        return f'<div class="card" style="position:relative;{b};padding:28px 28px 24px">{tag}{sel}<div style="color:var(--g);font-weight:700;font-size:18px">{nome}</div><div style="font-size:44px;font-weight:700;margin:6px 0 2px;letter-spacing:-1px">{preco} <span class="mut" style="font-size:15px;font-weight:500;letter-spacing:0">por ano</span></div><div class="mut sm" style="margin-bottom:20px">{sub}</div>{li}</div>'
    corpo = f'''<h1 class="w">Escolha o plano da sua associação</h1><div class="sw">O primeiro mês é grátis nos dois planos. Pode mudar de plano mais tarde.</div>
<div class="g2" style="gap:24px;margin-top:8px">{plano("Normal","200 €","Para associações pequenas",["Perfil Direção","Até 3 contas pessoais","Calendário de obrigações com IA","Checklists de licenças por evento","Sócios, quotas e convocatórias"])}{plano("Premium","300 €","Para equipas com mais gente",["Os 3 perfis: Direção, Mesa da AG e Colaborador","Contas ilimitadas","Tudo o que o plano Normal inclui","Colaboradores para as tarefas dos eventos"],True)}</div>
<div class="row between" style="margin-top:28px"><span class="mut sm">Sem compromisso · cancele quando quiser</span><div class="row"><span class="btn sec lg">Voltar</span><span class="btn lg">Continuar</span></div></div>'''
    return page(wiz(2, (1,), corpo, 900), extra_css=WIZ_CSS, pad_left=False)
PAGES['A4-configuracao-plano'] = a4()

# ---------- A5 equipa ----------
def a5():
    def pessoa(ini, cls, nome, mail, perfis, estado, estcls, adm=''):
        todos = ['Direção', 'Mesa da AG', 'Colaborador']
        ch = ''.join(f'<span class="chip {"on" if p in perfis else ""}" style="height:34px;padding:0 16px;font-size:13px">{p}</span>' for p in todos)
        return f'<div class="card" style="padding:18px 22px;margin-bottom:14px"><div class="row between" style="margin-bottom:12px"><div class="row"><span class="av {cls}" style="width:44px;height:44px;font-size:14px">{ini}</span><div><div style="font-weight:600">{nome} {adm}</div><div class="mut xs">{mail}</div></div></div><span class="pill {estcls}">{estado}</span></div><div class="chips">{ch}</div></div>'
    corpo = f'''<h1 class="w">Quem vai usar a AssocIA consigo?</h1><div class="sw">Cada pessoa tem a sua conta e um ou mais perfis. O plano Premium permite contas ilimitadas.</div>
{pessoa("IM","","Inês Martins (você)","ines.martins@exemplo.pt",["Direção"],"Conta criada","", '<span class="pill gray" style="margin-left:6px">Administradora da conta</span>')}
{pessoa("TL","d","Tiago Lopes","tiago.lopes@exemplo.pt",["Direção"],"Convite por enviar","cream")}
{pessoa("AC","l","Ana Costa","ana.costa@exemplo.pt",["Direção"],"Convite por enviar","cream")}
{pessoa("RF","c","Rui Fernandes","rui.fernandes@exemplo.pt",["Mesa da AG"],"Convite por enviar","cream")}
{pessoa("MS","y","Marta Sousa","marta.sousa@exemplo.pt",["Colaborador"],"Convite por enviar","cream")}
<div style="border:1.5px dashed #BDBAB0;border-radius:22px;padding:18px 22px;margin-bottom:12px"><div style="font-weight:600;margin-bottom:12px">Convidar outra pessoa</div><div class="row"><div class="inp" style="flex:1"><span class="row" style="gap:10px;color:var(--mut2)">{ic("mail","s")}email@exemplo.pt</span></div><div class="inp" style="width:200px">Perfil{ic("chd","s")}</div><span class="btn gr">Adicionar</span></div></div>
<div class="note gy" style="margin-bottom:22px">{ic("info")}O acesso a finanças fica ligado por defeito para Presidente, Vice-Presidente e Tesoureiro.</div>
<div class="row between"><span style="color:var(--g);font-weight:600;text-decoration:underline">Convidar mais tarde</span><div class="row"><span class="btn sec lg">Voltar</span><span class="btn lg">Enviar convites e continuar</span></div></div>'''
    return page(wiz(3, (1, 2), corpo, 880), extra_css=WIZ_CSS, pad_left=False)
PAGES['A5-configuracao-equipa'] = a5()

# ---------- A6 pagamento ----------
def a6():
    corpo = f'''<div class="note" style="margin-bottom:22px;border-radius:14px;font-weight:500">{ic("warn")}MODO DE TESTE · Nenhum pagamento é cobrado. Use o cartão de teste da Stripe 4242 4242 4242 4242.</div>
<h1 class="w" style="margin-bottom:22px">Pagamento da anualidade</h1>
<div style="display:grid;grid-template-columns:400px 1fr;gap:24px;align-items:start"><div class="card"><h2>Plano Premium</h2><div class="row between" style="margin:10px 0"><span class="mut">Anualidade AssocIA Premium</span><b style="font-weight:600">300,00 €</b></div><div class="row between"><span class="mut">Período experimental</span><b style="font-weight:600">1 mês grátis</b></div><div class="hl"></div><div class="row between"><b style="font-weight:600">A pagar hoje</b><span style="font-size:26px;font-weight:700">0,00 €</span></div><p class="mut sm" style="margin-top:12px">A primeira cobrança de 300,00 € é feita a 28 de outubro de 2026. Pode cancelar antes dessa data, sem qualquer custo.</p><div style="color:var(--g);font-weight:600;font-size:14px;margin-top:14px">Mudar de plano</div></div>
<div class="card" style="padding:28px"><h2>Método de pagamento</h2><div class="field"><label>Número do cartão</label><div class="inp"><span class="row" style="gap:10px">{ic("card","s")}4242 4242 4242 4242</span></div></div><div class="g2"><div class="field"><label>Validade</label><div class="inp">12 / 28</div></div><div class="field"><label>CVC</label><div class="inp">123</div></div></div><div class="field"><label>Nome no cartão</label><div class="inp">Inês Martins</div></div><div class="btn lg" style="width:100%">Começar o mês grátis</div><div class="row xs mut" style="margin-top:14px;gap:8px">{ic("lock","s")}Pagamento processado pela Stripe. A AssocIA não guarda os dados do cartão.</div><span class="pill" style="margin-top:12px">MB Way e Multibanco: brevemente</span></div></div>'''
    return page(wiz(4, (1, 2, 3), corpo, 960), extra_css=WIZ_CSS, pad_left=False)
PAGES['A6-configuracao-pagamento'] = a6()

def a6s():
    corpo = f'''<div style="display:flex;justify-content:center;padding-top:150px"><div class="card" style="width:560px;text-align:center;padding:48px"><span style="width:80px;height:80px;border-radius:40px;background:var(--gl);display:inline-flex;align-items:center;justify-content:center;color:var(--g)">{ic("check","l")}</span><h1 style="font-size:30px;font-weight:700;margin:20px 0 10px">Está tudo pronto!</h1><p class="mut" style="margin-bottom:24px">Enviámos os convites a Tiago Lopes, Ana Costa, Rui Fernandes e Marta Sousa.<br>O mês grátis termina a 28 de outubro de 2026.</p><div class="row" style="justify-content:center"><span class="btn lg">Carregar o plano de atividades</span><span class="btn sec lg">Ir para o painel</span></div></div></div>'''
    return page(corpo, pad_left=False, extra_css='.app{padding:0}')
PAGES['A6-configuracao-pagamento-sucesso'] = a6s()

# ---------- A9 aceitar convite ----------
def a9():
    corpo = f'''<div style="display:flex;flex-direction:column;align-items:center;padding-top:60px"><img src="{LOGO}" style="width:170px;margin-bottom:46px"><div class="card" style="width:540px;padding:32px 36px"><div class="row" style="margin-bottom:20px;align-items:center"><span class="av" style="width:44px;height:44px;font-size:14px">IM</span><div style="font-size:16px"><b style="font-weight:600">Inês Martins</b> convidou-o para a <b style="font-weight:600">Associação de Jovens do Sardoal</b></div></div>
<div class="note gr" style="flex-direction:column;gap:10px;margin-bottom:22px"><b style="font-weight:600">O seu perfil</b><div class="row" style="gap:8px"><span class="pill dark" style="background:var(--g)">Direção</span><span class="pill dark" style="background:var(--g)">Colaborador</span></div><div class="sm">Vai receber os alertas destes perfis.</div></div>
<div class="field"><label>Nome</label><div class="inp">Tiago Lopes</div></div><div class="field"><label>Email</label><div class="inp dis"><span>tiago.lopes@exemplo.pt</span>{ic("lock","s")}</div></div><div class="field"><label>Criar password</label><div class="inp"><span class="row" style="gap:10px">{ic("lock","s")}••••••••••</span></div><div class="hint">Pelo menos 10 caracteres</div></div>
<div class="btn lg" style="width:100%;margin-top:6px">Aceitar convite e entrar</div><div class="xs mut" style="text-align:center;margin-top:14px">O convite expira a 5 out 2026</div></div></div>'''
    return page(corpo, pad_left=False, extra_css='.app{padding:0}')
PAGES['A9-aceitar-convite'] = a9()
