import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase.js';
import { useAuth } from '../auth/AuthContext.jsx';
import {
  PASSWORDS_DIFERENTES,
  SERVICO_INDISPONIVEL,
  TAMANHO_MINIMO_PASSWORD,
  mensagemDeErro,
  validarPassword,
} from '../auth/mensagens.js';
import LayoutAuth from '../componentes/LayoutAuth.jsx';
import { BotaoPrimario, Campo, ErroGeral } from '../componentes/formulario.jsx';

function validarConfirmacao(password, confirmar) {
  if (!confirmar) return 'Preencha este campo.';
  return password === confirmar ? '' : PASSWORDS_DIFERENTES;
}

export default function NovaPassword() {
  const navegar = useNavigate();
  const { disponivel, terminarRecuperacao } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [aSubmeter, setASubmeter] = useState(false);

  async function submeter(evento) {
    evento.preventDefault();
    setErroGeral('');
    const novos = {
      password: validarPassword(password),
      confirmar: validarConfirmacao(password, confirmar),
    };
    setErros(novos);
    if (novos.password || novos.confirmar) return;
    if (!supabase) {
      setErroGeral(SERVICO_INDISPONIVEL);
      return;
    }
    setASubmeter(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErroGeral(mensagemDeErro(error));
      } else {
        terminarRecuperacao();
        navegar('/', { replace: true });
      }
    } catch (erro) {
      setErroGeral(mensagemDeErro(erro));
    } finally {
      setASubmeter(false);
    }
  }

  return (
    <LayoutAuth>
      <h1 className="text-4xl font-bold text-verde">Definir nova password</h1>
      <form onSubmit={submeter} noValidate className="mt-8 space-y-5">
        {!disponivel && <ErroGeral mensagem={SERVICO_INDISPONIVEL} />}
        <Campo
          etiqueta="Nova password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          erro={erros.password}
          dica={`Pelo menos ${TAMANHO_MINIMO_PASSWORD} caracteres`}
        />
        <Campo
          etiqueta="Confirmar password"
          type="password"
          autoComplete="new-password"
          value={confirmar}
          onChange={(e) => setConfirmar(e.target.value)}
          erro={erros.confirmar}
        />
        <ErroGeral mensagem={erroGeral} />
        <BotaoPrimario disabled={aSubmeter}>
          {aSubmeter ? 'A guardar…' : 'Guardar nova password'}
        </BotaoPrimario>
      </form>
    </LayoutAuth>
  );
}
