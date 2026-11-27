// Ecrã só com título e uma frase (sem acesso, indisponível ou ainda por construir).
export default function EcraSimples({ titulo, texto }) {
  return (
    <section>
      <h1 className="text-2xl font-bold sm:text-3xl">{titulo}</h1>
      <p className="mt-2 text-cinza">{texto}</p>
    </section>
  );
}

// Item do menu que a API marca como "em_breve".
export function EcraIndisponivel({ titulo }) {
  return <EcraSimples titulo={titulo} texto="Este ecrã ainda não está disponível." />;
}
