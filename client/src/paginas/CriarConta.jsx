import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../supabase.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { lerDestino } from '../auth/destino.js';
import {
  SERVICO_INDISPONIVEL,
  TAMANHO_MINIMO_PASSWORD,
  TERMOS_POR_ACEITAR,
  mensagemDeErro,
  validarEmail,
  validarObrigatorio,
  validarPassword,
} from '../auth/mensagens.js';
import LayoutAuth from '../componentes/LayoutAuth.jsx';
import { BotaoPrimario, CLASSE_LIGACAO, Campo, ErroGeral, Nota } from '../componentes/formulario.jsx';

const TIPOS = [
  { valor: 'associacao', titulo: 'Associação', descricao: 'Para quem gere uma associação' },
  {
    valor: 'camara',
    titulo: 'Câmara municipal',
    descricao: 'Para quem acompanha as associações do concelho',
  },
];

function TipoConta({ tipo, escolhido, aEscolher }) {
  const ativo = escolhido === tipo.valor;
  return (
    <label
      className={`flex cursor-pointer items-start justify-between gap-3 rounded-2xl border-2 p-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-verde ${
        ativo ? 'border-verde bg-verde-claro' : 'border-black/10 bg-white'
      }`}
    >
      <span>
        <span className="block font-semibold">{tipo.titulo}</span>
        <span className="block text-xs text-cinza">{tipo.descricao}</span>
      </span>
      <input
        type="radio"
        name="tipo-conta"
        value={tipo.valor}
        checked={ativo}
        onChange={() => aEscolher(tipo.valor)}
        className="mt-1 h-4 w-4 accent-verde"
      />
    </label>
  );
}

export default function CriarConta() {
  const navegar = useNavigate();
  const { disponivel } = useAuth();
  const [tipo, setTipo] = useState('associacao');
  const [nome, setNome] = useState('');
  const [parametros] = useSearchParams();
  const [email, setEmail] = useState(parametros.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [aceita, setAceita] = useState(false);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [aSubmeter, setASubmeter] = useState(false);

  async function submeter(evento) {
    evento.preventDefault();
    setErroGeral('');
    const novos = {
      nome: validarObrigatorio(nome),
      email: validarEmail(email),
      password: validarPassword(password),
      termos: aceita ? '' : TERMOS_POR_ACEITAR,
    };
    setErros(novos);
    if (Object.values(novos).some(Boolean)) return;
    if (!supabase) {
      setErroGeral(SERVICO_INDISPONIVEL);
      return;
    }
    setASubmeter(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { nome: nome.trim(), aceitou_termos_em: new Date().toISOString() } },
      });
      if (error) setErroGeral(mensagemDeErro(error));
      else navegar(lerDestino() || '/', { replace: true });
    } catch (erro) {
      setErroGeral(mensagemDeErro(erro));
    } finally {
      setASubmeter(false);
    }
  }

  const camara = tipo === 'camara';

  return (
    <LayoutAuth>
      <h1 className="text-4xl font-bold text-verde">Criar conta</h1>
      <p className="mt-3 text-sm text-cinza">
        Já tem conta?{' '}
        <Link to="/entrar" className={CLASSE_LIGACAO}>
          Entrar
        </Link>
      </p>
      <form onSubmit={submeter} noValidate className="mt-6 space-y-5">
        {!disponivel && <ErroGeral mensagem={SERVICO_INDISPONIVEL} />}
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Que tipo de conta quer criar?</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {TIPOS.map((t) => (
              <TipoConta key={t.valor} tipo={t} escolhido={tipo} aEscolher={setTipo} />
            ))}
          </div>
        </fieldset>

        {camara ? (
          <>
            <Nota titulo="As contas municipais são validadas pela equipa AssocIA">
              Diga-nos de que câmara é e quem é o responsável. Confirmamos o pedido junto da câmara
              antes de ativar a conta.
            </Nota>
            <button
              type="button"
              disabled
              className="h-13 w-full rounded-full bg-verde font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Pedir conta municipal
            </button>
          </>
        ) : (
          <>
            <Campo
              etiqueta="O seu nome"
              type="text"
              autoComplete="name"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              erro={erros.nome}
            />
            <Campo
              etiqueta="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              erro={erros.email}
            />
            <Campo
              etiqueta="Password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              erro={erros.password}
              dica={`Pelo menos ${TAMANHO_MINIMO_PASSWORD} caracteres`}
            />
            <div>
              <div className="flex items-start gap-3 text-sm">
                <input
                  id="aceita-termos"
                  type="checkbox"
                  checked={aceita}
                  onChange={(e) => setAceita(e.target.checked)}
                  aria-invalid={erros.termos ? 'true' : undefined}
                  aria-describedby={erros.termos ? 'erro-termos' : undefined}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-verde"
                />
                <label htmlFor="aceita-termos">
                  Aceito os{' '}
                  <strong>Termos de utilização</strong>{' '}
                  e a{' '}
                  <strong>Política de privacidade</strong>
                </label>
              </div>
              {erros.termos && (
                <p id="erro-termos" role="alert" className="mt-1.5 text-sm text-perigo">
                  {erros.termos}
                </p>
              )}
            </div>
            <ErroGeral mensagem={erroGeral} />
            <BotaoPrimario disabled={aSubmeter}>
              {aSubmeter ? 'A criar conta…' : 'Criar conta e continuar'}
            </BotaoPrimario>
            <p className="text-center text-xs text-cinza">
              A seguir: associação, plano e equipa
            </p>
          </>
        )}
      </form>
    </LayoutAuth>
  );
}
