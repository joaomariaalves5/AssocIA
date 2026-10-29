import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('mostra "API ligada" quando a API responde ok', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ estado: 'ok', supabase: 'ligado' }),
      }),
    );
    render(<App />);
    expect(screen.getByText('A verificar a ligação…')).toBeInTheDocument();
    expect(await screen.findByText('API ligada')).toBeInTheDocument();
  });

  it('mostra erro e mensagem quando a API responde 503', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ estado: 'erro', mensagem: 'Base de dados indisponível' }),
      }),
    );
    render(<App />);
    expect(await screen.findByText('Sem ligação à API')).toBeInTheDocument();
    expect(screen.getByText('Base de dados indisponível')).toBeInTheDocument();
  });

  it('mostra erro quando o pedido falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('rede')));
    render(<App />);
    expect(await screen.findByText('Sem ligação à API')).toBeInTheDocument();
  });
});
