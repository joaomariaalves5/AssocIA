import logo from '../assets/logo.png';

function Visto() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="m5 10.5 3.2 3.2L15 6.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Indicador de passos. Em ecrãs pequenos só o passo atual mostra o nome.
export function IndicadorPassos({ passos, atual }) {
  return (
    <ol aria-label="Passos do registo" className="flex items-center gap-2 sm:gap-3">
      {passos.map((nome, i) => {
        const feito = i < atual;
        const ativo = i === atual;
        return (
          <li key={nome} aria-current={ativo ? 'step' : undefined} className="flex items-center gap-2 sm:gap-3">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                feito || ativo ? 'border-verde bg-verde text-white' : 'border-black/20 text-cinza'
              }`}
            >
              {feito ? <Visto /> : i + 1}
            </span>
            <span
              className={`text-sm ${ativo ? 'font-semibold' : 'sr-only text-cinza sm:not-sr-only sm:inline'}`}
            >
              {nome}
              {feito && <span className="sr-only"> (concluído)</span>}
            </span>
            {i < passos.length - 1 && <span aria-hidden="true" className="hidden h-px w-6 bg-black/20 sm:block sm:w-9" />}
          </li>
        );
      })}
    </ol>
  );
}

export default function LayoutRegisto({ passos, atual, children }) {
  return (
    <div className="min-h-screen bg-fundo">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-white px-6 py-5 lg:px-12">
        <img src={logo} alt="AssocIA" className="h-10 w-auto" />
        <IndicadorPassos passos={passos} atual={atual} />
      </header>
      <main className="mx-auto w-full max-w-190 px-4 py-8 sm:px-6 sm:py-12">{children}</main>
    </div>
  );
}
