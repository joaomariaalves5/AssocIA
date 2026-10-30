import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import logo from '../assets/logo.png';
import { useAuth } from '../auth/AuthContext.jsx';
import { PainelProvider, usePainel } from '../auth/PainelContext.jsx';
import { Icone } from '../navegacao/icones.jsx';
import { rotaDoItem } from '../navegacao/perfis.js';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

function Breve() {
  return (
    <span className="rounded-full bg-verde-claro px-1.5 py-0.5 text-[10px] font-semibold leading-none text-verde">
      breve
    </span>
  );
}

function ItemMenu({ item, comRotulo, aoEscolher }) {
  const base = `relative flex items-center gap-3 rounded-2xl ${comRotulo ? 'h-12 px-3' : 'h-11 w-11 justify-center'}`;
  const leitura = item.acesso === 'leitura';
  if (item.estado === 'em_breve') {
    return (
      <span title={`${item.rotulo} (em breve)`} className={`${base} cursor-not-allowed text-cinza/60`}>
        <Icone nome={item.chave} />
        <span className={comRotulo ? '' : 'sr-only'}>{item.rotulo}</span>
        <span className="sr-only"> (em breve)</span>
        <span aria-hidden="true" className={comRotulo ? '' : 'absolute -right-3 -top-1'}>
          <Breve />
        </span>
      </span>
    );
  }
  return (
    <NavLink
      to={rotaDoItem(item.chave)}
      end={item.chave === 'painel'}
      title={leitura ? `${item.rotulo} (só leitura)` : item.rotulo}
      onClick={aoEscolher}
      className={({ isActive }) =>
        `${base} ${FOCO} ${isActive ? 'bg-verde text-white' : 'text-texto hover:bg-verde-claro'}`
      }
    >
      <Icone nome={item.chave} />
      <span className={comRotulo ? '' : 'sr-only'}>{item.rotulo}</span>
      {leitura && (
        <span className={comRotulo ? 'text-xs font-normal text-cinza' : 'sr-only'}>
          {comRotulo ? '' : ' '}(só leitura)
        </span>
      )}
    </NavLink>
  );
}

function BotaoSair({ comRotulo }) {
  const { sair } = useAuth();
  return (
    <button
      type="button"
      title="Sair"
      onClick={() => {
        sair().catch(() => {});
      }}
      className={`flex items-center gap-3 rounded-2xl text-texto hover:bg-verde-claro ${FOCO} ${
        comRotulo ? 'h-12 w-full px-3' : 'h-11 w-11 justify-center'
      }`}
    >
      <Icone nome="sair" />
      <span className={comRotulo ? '' : 'sr-only'}>Sair</span>
    </button>
  );
}

function Estrutura() {
  const { dados } = usePainel();
  const [aberto, setAberto] = useState(false);
  const menu = dados.menu;
  const fechar = () => setAberto(false);
  const botaoMenu = useRef(null);
  const menuMovel = useRef(null);

  useEffect(() => {
    if (!aberto) return undefined;
    menuMovel.current?.querySelector('a, button')?.focus();
    const aoTecla = (e) => {
      if (e.key === 'Escape') {
        setAberto(false);
        botaoMenu.current?.focus();
      }
    };
    document.addEventListener('keydown', aoTecla);
    return () => document.removeEventListener('keydown', aoTecla);
  }, [aberto]);

  return (
    <div className="min-h-screen bg-white md:flex">
      <aside className="sticky top-0 hidden h-screen w-20 shrink-0 flex-col items-center gap-2 bg-fundo py-4 md:flex">
        <img src={logo} alt="AssocIA" className="mb-2 h-8 w-auto max-w-[56px] object-contain" />
        <nav aria-label="Menu principal" className="flex flex-1 flex-col items-center gap-2">
          {menu.map((item) => (
            <ItemMenu key={item.chave} item={item} comRotulo={false} />
          ))}
        </nav>
        <BotaoSair comRotulo={false} />
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between gap-3 bg-fundo px-4 py-3 md:bg-white md:px-8">
          <button
            ref={botaoMenu}
            type="button"
            aria-expanded={aberto}
            aria-controls="menu-movel"
            onClick={() => setAberto((v) => !v)}
            className={`flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold md:hidden ${FOCO}`}
          >
            <Icone nome={aberto ? 'fechar' : 'menu'} className="h-5 w-5" />
            Menu
          </button>
          <p className="min-w-0 truncate text-sm text-cinza md:text-base">
            <span className="font-semibold text-texto">{dados.associacao?.nome}</span>
            <span aria-hidden="true"> · </span>
            <span>{dados.utilizador?.nome}</span>
          </p>
        </header>

        <nav
          id="menu-movel"
          ref={menuMovel}
          hidden={!aberto}
          aria-label="Menu"
          className="bg-fundo px-4 pb-4 md:hidden"
        >
          <ul className="space-y-1">
            {menu.map((item) => (
              <li key={item.chave}>
                <ItemMenu item={item} comRotulo aoEscolher={fechar} />
              </li>
            ))}
            <li>
              <BotaoSair comRotulo />
            </li>
          </ul>
        </nav>

        <main className="px-4 py-6 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Conteudo() {
  const { estado, erro, recarregar } = usePainel();
  if (estado === 'a_carregar') {
    return (
      <p role="status" className="p-6 text-cinza">
        A carregar…
      </p>
    );
  }
  if (estado === 'erro') {
    return (
      <div className="p-6">
        <p role="alert" className="rounded-2xl bg-perigo/10 px-4 py-3 text-sm text-perigo">
          {erro}
        </p>
        <button
          type="button"
          onClick={recarregar}
          className={`mt-4 h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white ${FOCO}`}
        >
          Tentar novamente
        </button>
      </div>
    );
  }
  return <Estrutura />;
}

// Layout das páginas da associação. O menu vem só de GET /api/painel.
export default function LayoutApp() {
  return (
    <PainelProvider>
      <Conteudo />
    </PainelProvider>
  );
}
