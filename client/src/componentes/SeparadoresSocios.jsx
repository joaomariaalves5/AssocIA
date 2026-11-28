import { NavLink } from 'react-router-dom';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

const SEPARADORES = [
  { rota: '/socios', rotulo: 'Sócios' },
  { rota: '/quotas', rotulo: 'Quotas' },
  { rota: '/socios/convocatorias', rotulo: 'Convocatórias' },
];

// Separadores de "Sócios e quotas". Só para a Direção (quem usa é que decide se os mostra).
export default function SeparadoresSocios() {
  return (
    <nav aria-label="Separadores de sócios e quotas" className="mb-6 border-b border-black/10">
      <div className="flex flex-wrap gap-x-6">
        {/* o NavLink marca o separador ativo com aria-current="page" */}
        {SEPARADORES.map((s) => (
          <NavLink
            key={s.rota}
            to={s.rota}
            end
            className={({ isActive }) =>
              `-mb-px inline-flex h-11 items-center border-b-2 text-sm font-semibold ${FOCO} ${
                isActive ? 'border-verde text-verde' : 'border-transparent text-cinza hover:text-texto'
              }`
            }
          >
            {s.rotulo}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
