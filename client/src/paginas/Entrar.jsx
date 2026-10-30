import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../supabase.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { lerDestino } from '../auth/destino.js';
import {
  SERVICO_INDISPONIVEL,
  mensagemDeErro,
  validarEmail,
  validarObrigatorio,
} from '../auth/mensagens.js';
import LayoutAuth from '../componentes/LayoutAuth.jsx';
import { BotaoPrimario, CLASSE_LIGACAO, Campo, ErroGeral, Nota } from '../componentes/formulario.jsx';

export default function Entrar() {
  const navegar = useNavigate();
  const { disponivel } = useAuth();
  const [parametros] = useSearchParams();
  const [email, setEmail] = useState(parametros.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [aSubmeter, setASubmeter] = useState(false);

  async function submeter(evento) {
    evento.preventDefault();
    setErroGeral('');
    const novos = { email: validarEmail(email), password: validarObrigatorio(password) };
    setErros(novos);
    if (novos.email || novos.password) return;
    if (!supabase) {
      setErroGeral(SERVICO_INDISPONIVEL);
      return;
    }
    setASubmeter(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setErroGeral(mensagemDeErro(error));
      else navegar(lerDestino() || '/', { replace: true });
    } catch (erro) {
      setErroGeral(mensagemDeErro(erro));
    } finally {
      setASubmeter(false);
    }
  }

  return (
    <LayoutAuth>
      <h1 className="text-4xl font-bold text-verde">Entrar</h1>
      <form onSubmit={submeter} noValidate className="mt-8 space-y-5">
        {!disponivel && <ErroGeral mensagem={SERVICO_INDISPONIVEL} />}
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
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          erro={erros.password}
        />
        <div className="text-right text-sm">
          <Link to="/recuperar-password" className={CLASSE_LIGACAO}>
            Esqueceu-se da password?
          </Link>
        </div>
        <ErroGeral mensagem={erroGeral} />
        <BotaoPrimario disabled={aSubmeter}>{aSubmeter ? 'A entrar…' : 'Entrar'}</BotaoPrimario>
        <p className="text-center text-sm text-cinza">
          Ainda não tem conta?{' '}
          <Link to="/criar-conta" className={CLASSE_LIGACAO}>
            Criar conta
          </Link>
        </p>
        <Nota>Foi convidado para uma associação? Abra o link do email de convite: depois de entrar, aceita o convite e fica com os perfis atribuídos.</Nota>
      </form>
    </LayoutAuth>
  );
}
