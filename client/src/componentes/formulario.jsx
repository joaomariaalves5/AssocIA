import { useId } from 'react';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

export function Campo({ etiqueta, erro, dica, ...props }) {
  const id = useId();
  const idErro = `${id}-erro`;
  const idDica = `${id}-dica`;
  const descritoPor = [erro && idErro, dica && idDica].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {etiqueta}
      </label>
      <input
        id={id}
        aria-invalid={erro ? 'true' : undefined}
        aria-describedby={descritoPor}
        className={`h-12 w-full rounded-full border px-5 text-base ${
          erro ? 'border-perigo' : 'border-black/15'
        } ${FOCO}`}
        {...props}
      />
      {dica && (
        <p id={idDica} className="mt-1.5 text-xs text-cinza">
          {dica}
        </p>
      )}
      {erro && (
        <p id={idErro} role="alert" className="mt-1.5 text-sm text-perigo">
          {erro}
        </p>
      )}
    </div>
  );
}

export function Selecao({ etiqueta, erro, children, ...props }) {
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {etiqueta}
      </label>
      <select
        id={id}
        aria-invalid={erro ? 'true' : undefined}
        aria-describedby={erro ? idErro : undefined}
        className={`h-12 w-full rounded-full border bg-white px-5 text-base ${
          erro ? 'border-perigo' : 'border-black/15'
        } ${FOCO}`}
        {...props}
      >
        {children}
      </select>
      {erro && (
        <p id={idErro} role="alert" className="mt-1.5 text-sm text-perigo">
          {erro}
        </p>
      )}
    </div>
  );
}

export function BotaoPrimario({ children, ...props }) {
  return (
    <button
      type="submit"
      className={`h-13 w-full rounded-full bg-texto font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${FOCO}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function BotaoSecundario({ children, ...props }) {
  return (
    <button
      type="button"
      className={`h-13 rounded-full border border-black/15 bg-white px-8 font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${FOCO}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function ErroGeral({ mensagem }) {
  if (!mensagem) return null;
  return (
    <p role="alert" className="rounded-2xl bg-perigo/10 px-4 py-3 text-sm text-perigo">
      {mensagem}
    </p>
  );
}

export function Nota({ titulo, children }) {
  return (
    <div className="rounded-2xl bg-fundo px-5 py-4 text-sm text-cinza">
      {titulo && <p className="font-semibold text-texto">{titulo}</p>}
      <p>{children}</p>
    </div>
  );
}

export function Caixa({ etiqueta, ...props }) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl border border-black/10 px-4 py-2 text-sm"
    >
      <input id={id} type="checkbox" className="h-5 w-5 accent-verde" {...props} />
      <span>{etiqueta}</span>
    </label>
  );
}

export function AreaTexto({ etiqueta, erro, ...props }) {
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {etiqueta}
      </label>
      <textarea
        id={id}
        rows={4}
        aria-invalid={erro ? 'true' : undefined}
        aria-describedby={erro ? idErro : undefined}
        className={`w-full rounded-2xl border px-5 py-3 text-base ${erro ? 'border-perigo' : 'border-black/15'} ${FOCO}`}
        {...props}
      />
      {erro && (
        <p id={idErro} role="alert" className="mt-1.5 text-sm text-perigo">
          {erro}
        </p>
      )}
    </div>
  );
}

export const CLASSE_LIGACAO = `font-semibold text-verde underline-offset-2 hover:underline ${FOCO}`;
