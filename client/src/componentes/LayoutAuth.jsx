import logo from '../assets/logo.png';

const PONTOS = [
  'Prazos, licenças e sócios num só sítio',
  'Cada pessoa com o perfil certo',
  'A IA propõe, a pessoa decide',
];

function Visto() {
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-verde text-white"
    >
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="m5 10.5 3.2 3.2L15 6.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default function LayoutAuth({ children }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[576px_1fr]">
      <aside className="hidden flex-col justify-between bg-fundo p-16 lg:flex">
        <img src={logo} alt="AssocIA" className="h-14 w-auto self-start" />
        <div>
          <p className="text-5xl font-bold leading-tight tracking-tight text-verde">
            Menos papelada, <span className="text-verde-titulo">mais associação!</span>
          </p>
          <ul className="mt-10 space-y-4">
            {PONTOS.map((ponto) => (
              <li key={ponto} className="flex items-start gap-3 text-base">
                <Visto />
                <span>{ponto}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-cinza/70">Menos papelada, mais associação!</p>
      </aside>
      <main className="flex min-h-screen flex-col justify-center bg-white px-6 py-10 lg:min-h-0 lg:items-center">
        <div className="mx-auto w-full max-w-120">
          <img src={logo} alt="AssocIA" className="mb-8 h-10 w-auto lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}
