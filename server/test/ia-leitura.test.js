import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { detetarFormato } from '../src/documentos.js';
import {
  criarClienteGemini,
  criarGeminiPorAmbiente,
  ErroLeitura,
  extrairTexto,
  lerDocumento,
  MAX_PROPOSTAS,
} from '../ia/index.js';

const raiz = new URL('../../', import.meta.url);
const ATA = readFileSync(fileURLToPath(new URL('tests/fixtures/ata-ficticia.txt', raiz)), 'utf8').replace(/\r\n/g, '\n');
const PDF_SEED = readFileSync(fileURLToPath(new URL('supabase/seed-ficheiros/ata-ag-ficticia.pdf', raiz)));
const HOJE = '2026-11-12';

// --- DOCX mínimo (ZIP com CRC) construído só para os testes ---
const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = TABELA_CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function zip(entradas) {
  const locais = [];
  const centrais = [];
  let pos = 0;
  for (const [nome, conteudo] of Object.entries(entradas)) {
    const n = Buffer.from(nome);
    const d = Buffer.from(conteudo);
    const crc = crc32(d);
    const l = Buffer.alloc(30);
    l.writeUInt32LE(0x04034b50, 0);
    l.writeUInt16LE(20, 4);
    l.writeUInt32LE(crc, 14);
    l.writeUInt32LE(d.length, 18);
    l.writeUInt32LE(d.length, 22);
    l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(d.length, 20);
    c.writeUInt32LE(d.length, 24);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(pos, 42);
    const local = Buffer.concat([l, n, d]);
    locais.push(local);
    centrais.push(Buffer.concat([c, n]));
    pos += local.length;
  }
  const dir = Buffer.concat(centrais);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(centrais.length, 8);
  fim.writeUInt16LE(centrais.length, 10);
  fim.writeUInt32LE(dir.length, 12);
  fim.writeUInt32LE(pos, 16);
  return Buffer.concat([...locais, dir, fim]);
}
const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function docxDeTexto(texto) {
  const paragrafos = texto
    .split('\n')
    .map((linha) => `<w:p><w:r><w:t xml:space="preserve">${xml(linha)}</w:t></w:r></w:p>`)
    .join('');
  return zip({
    '[Content_Types].xml':
      '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels':
      '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml':
      '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      `<w:body>${paragrafos}</w:body></w:document>`,
  });
}

// PDF válido com uma página em branco (sem texto), como um documento digitalizado sem camada de texto.
function pdfSemTexto() {
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >>',
  ];
  let corpo = '%PDF-1.4\n';
  const desvios = [];
  objetos.forEach((o, i) => {
    desvios.push(corpo.length);
    corpo += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = corpo.length;
  corpo += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const d of desvios) corpo += `${String(d).padStart(10, '0')} 00000 n \n`;
  corpo += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(corpo, 'latin1');
}

const TRECHO_EXPLICITO =
  'A convocatória da AG de 7 de março de 2027 deve ser enviada até 20 de fevereiro de 2027.';
const TRECHO_INFERIDO = 'O relatório de contas de 2026 deve ser entregue à Direção até ao final de janeiro.';

const propostaExplicita = {
  descricao: 'Enviar a convocatória da AG',
  data: '2027-02-20',
  trecho_origem: TRECHO_EXPLICITO,
  inferida: false,
};
const propostaInferida = {
  descricao: 'Entregar o relatório de contas à Direção',
  data: '2027-01-31',
  trecho_origem: TRECHO_INFERIDO,
  inferida: true,
};

const geminiSimulado = (resposta) => ({
  gerarJson: vi.fn(async () => (typeof resposta === 'function' ? resposta() : resposta)),
});

const ler = (gemini, extra = {}) =>
  lerDocumento({ buffer: docxDeTexto(ATA), formato: 'docx', tipo: 'ata_ag', hoje: HOJE, gemini, ...extra });

describe('extrairTexto', () => {
  it('lê DOCX e o formato coincide com detetarFormato', async () => {
    const buf = docxDeTexto(ATA);
    expect(detetarFormato(buf)).toBe('docx');
    const texto = await extrairTexto(buf, 'docx');
    expect(texto).toContain(TRECHO_EXPLICITO);
    expect(texto).toContain('até ao final de janeiro');
  });

  it('lê o PDF fictício da seed', async () => {
    expect(detetarFormato(PDF_SEED)).toBe('pdf');
    const texto = await extrairTexto(PDF_SEED, 'pdf');
    expect(texto).toContain('A convocatoria da AG de 7 nov deve ser enviada ate 30 out.');
    expect(texto).not.toMatch(/-- \d+ of \d+ --/);
  });

  it("PDF sem texto dá 'sem_texto'", async () => {
    await expect(extrairTexto(pdfSemTexto(), 'pdf')).rejects.toMatchObject({ name: 'ErroLeitura', codigo: 'sem_texto' });
  });

  it("DOCX vazio dá 'sem_texto'", async () => {
    await expect(extrairTexto(docxDeTexto('   \n  '), 'docx')).rejects.toMatchObject({ codigo: 'sem_texto' });
  });

  it("formato desconhecido, ficheiro danificado ou não-buffer dão 'formato_invalido'", async () => {
    await expect(extrairTexto(Buffer.from('texto'), 'txt')).rejects.toMatchObject({ codigo: 'formato_invalido' });
    await expect(extrairTexto(Buffer.from('%PDF-1.4\nlixo\n%%EOF\n'), 'pdf')).rejects.toMatchObject({ codigo: 'formato_invalido' });
    await expect(extrairTexto(Buffer.from('PK\u0003\u0004lixo'), 'docx')).rejects.toMatchObject({ codigo: 'formato_invalido' });
    await expect(extrairTexto('texto', 'pdf')).rejects.toMatchObject({ codigo: 'formato_invalido' });
  });

  it('as mensagens de erro estão em português e não expõem detalhes técnicos', async () => {
    const e = await extrairTexto(Buffer.from('%PDF-1.4\nlixo\n%%EOF\n'), 'pdf').catch((x) => x);
    expect(e).toBeInstanceOf(ErroLeitura);
    expect(e.message).toMatch(/Formato não suportado/);
    expect(e.message).not.toMatch(/PDFException|Invalid PDF/);
  });
});

describe('lerDocumento', () => {
  it('caso feliz: data explícita e data inferida, com o trecho de origem', async () => {
    const gemini = geminiSimulado({ propostas: [propostaExplicita, propostaInferida] });
    const propostas = await ler(gemini);
    expect(propostas).toEqual([propostaExplicita, propostaInferida]);
    expect(propostas[0].inferida).toBe(false);
    expect(propostas[1].inferida).toBe(true);
    expect(gemini.gerarJson).toHaveBeenCalledOnce();
  });

  it('funciona com o PDF da seed', async () => {
    const gemini = geminiSimulado({
      propostas: [
        {
          descricao: 'Enviar a convocatória da AG',
          data: '2026-10-30',
          trecho_origem: 'A convocatoria da AG de 7 nov deve ser enviada ate 30 out.',
          inferida: false,
        },
      ],
    });
    const propostas = await lerDocumento({ buffer: PDF_SEED, formato: 'pdf', tipo: 'ata_ag', hoje: HOJE, gemini });
    expect(propostas).toHaveLength(1);
    expect(propostas[0].data).toBe('2026-10-30');
  });

  it('descarta propostas com trecho inventado', async () => {
    const gemini = geminiSimulado({
      propostas: [
        { ...propostaExplicita, trecho_origem: 'A Direção deve renovar o seguro até 15 de abril de 2027.' },
        propostaInferida,
      ],
    });
    expect(await ler(gemini)).toEqual([propostaInferida]);
  });

  it('aceita o trecho com espaços e maiúsculas diferentes', async () => {
    const gemini = geminiSimulado({
      propostas: [{ ...propostaInferida, trecho_origem: '  O RELATÓRIO de contas   de 2026 deve ser entregue à Direção até ao final de janeiro. ' }],
    });
    const [p] = await ler(gemini);
    expect(p.data).toBe('2027-01-31');
  });

  it('descarta datas inválidas e itens sem descrição ou trecho', async () => {
    const gemini = geminiSimulado({
      propostas: [
        { ...propostaExplicita, data: '2027-02-30' },
        { ...propostaExplicita, data: '20/02/2027' },
        { ...propostaExplicita, data: 'final de janeiro' },
        { ...propostaExplicita, descricao: '  ' },
        { ...propostaExplicita, trecho_origem: '' },
        propostaInferida,
      ],
    });
    expect(await ler(gemini)).toEqual([propostaInferida]);
  });

  it('se nenhuma proposta passar na validação, devolve lista vazia (não é erro)', async () => {
    const gemini = geminiSimulado({ propostas: [{ ...propostaExplicita, data: '2027-13-01' }] });
    expect(await ler(gemini)).toEqual([]);
    expect(await ler(geminiSimulado({ propostas: [] }))).toEqual([]);
  });

  it("em dúvida, a data conta como inferida (aviso 'verifique')", async () => {
    const semMarca = { ...propostaExplicita };
    delete semMarca.inferida;
    const [p] = await ler(geminiSimulado({ propostas: [semMarca] }));
    expect(p.inferida).toBe(true);
  });

  it('remove duplicados e limita o número de propostas', async () => {
    const [unica] = await ler(geminiSimulado({ propostas: [propostaExplicita, { ...propostaExplicita }] }));
    expect(unica).toEqual(propostaExplicita);

    const muitas = Array.from({ length: MAX_PROPOSTAS + 20 }, (_, i) => ({
      ...propostaExplicita,
      descricao: `Tarefa ${i}`,
    }));
    expect(await ler(geminiSimulado({ propostas: muitas }))).toHaveLength(MAX_PROPOSTAS);
  });

  it("Gemini a lançar erro dá 'gemini_falhou'", async () => {
    const gemini = geminiSimulado(() => {
      throw new Error('503 indisponível com detalhes técnicos');
    });
    const e = await ler(gemini).catch((x) => x);
    expect(e).toBeInstanceOf(ErroLeitura);
    expect(e.codigo).toBe('gemini_falhou');
    expect(e.message).toBe('Não foi possível ler o documento. Tente novamente mais tarde.');
  });

  const falha = (status) => Object.assign(new Error(`erro ${status}`), { status });
  const clienteCom = (generateContent) => criarClienteGemini({ sdk: { models: { generateContent } }, esperasMs: [1, 1] });

  it('repete o pedido quando a Gemini responde 503 e aceita a resposta seguinte', async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce(falha(503))
      .mockResolvedValue({ text: '{"propostas":[]}' });
    expect(await ler(clienteCom(generateContent))).toEqual([]);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it('desiste depois de três respostas 503', async () => {
    const generateContent = vi.fn().mockRejectedValue(falha(503));
    await expect(ler(clienteCom(generateContent))).rejects.toMatchObject({ codigo: 'gemini_falhou' });
    expect(generateContent).toHaveBeenCalledTimes(3);
  });

  it('não repete outros erros da Gemini', async () => {
    const generateContent = vi.fn().mockRejectedValue(falha(429));
    await expect(ler(clienteCom(generateContent))).rejects.toMatchObject({ codigo: 'gemini_falhou' });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("resposta sem lista dá 'resposta_invalida'", async () => {
    for (const resposta of [null, 'texto', [], {}, { propostas: 'x' }, { propostas: [1, null, 'a'] }]) {
      await expect(ler(geminiSimulado(resposta))).rejects.toMatchObject({ codigo: 'resposta_invalida' });
    }
  });

  it("PDF sem texto dá 'sem_texto' e não chama a Gemini", async () => {
    const gemini = geminiSimulado({ propostas: [] });
    await expect(
      lerDocumento({ buffer: pdfSemTexto(), formato: 'pdf', tipo: 'ata_ag', hoje: HOJE, gemini }),
    ).rejects.toMatchObject({ codigo: 'sem_texto' });
    expect(gemini.gerarJson).not.toHaveBeenCalled();
  });

  it('o pedido à Gemini só leva instruções fixas, a data de hoje e o texto do documento', async () => {
    const gemini = geminiSimulado({ propostas: [] });
    await ler(gemini, {
      nome_ficheiro: 'ata-joao-silva.docx',
      associacao_id: '22222222-2222-4222-8222-222222222201',
      utilizador: { email: 'pessoa@exemplo.pt' },
    });
    const [pedido] = gemini.gerarJson.mock.calls[0];
    expect(Object.keys(pedido).sort()).toEqual(['esquema', 'prompt']);
    expect(pedido.prompt).toContain(HOJE);
    for (const linha of ATA.split('\n').filter(Boolean)) expect(pedido.prompt).toContain(linha);
    expect(pedido.prompt).not.toMatch(/joao|silva|pessoa@|22222222|\.docx/i);
    // Retirado o texto do documento, não sobra nenhum dado variável além da data.
    const instrucoes = pedido.prompt.replace(/<<<INÍCIO DO DOCUMENTO>>>[\s\S]*<<<FIM DO DOCUMENTO>>>/, '');
    expect(instrucoes).not.toMatch(/@|\d{9}/);
    expect(pedido.esquema.required).toEqual(['propostas']);
  });

  it('limita o tamanho do texto enviado', async () => {
    const gemini = geminiSimulado({ propostas: [] });
    const longo = `${ATA}\n${'Texto de enchimento fictício. '.repeat(5000)}`;
    await ler(gemini, { buffer: docxDeTexto(longo) });
    expect(gemini.gerarJson.mock.calls[0][0].prompt.length).toBeLessThan(62_000);
  });

  it('exige "hoje" em AAAA-MM-DD', async () => {
    await expect(ler(geminiSimulado({ propostas: [] }), { hoje: '12/11/2026' })).rejects.toThrow(TypeError);
  });
});

describe('criarClienteGemini', () => {
  it("sem chave dá 'gemini_falhou' e sem rede", async () => {
    const cliente = criarClienteGemini({});
    await expect(cliente.gerarJson({ prompt: 'x', esquema: {} })).rejects.toMatchObject({ codigo: 'gemini_falhou' });
  });

  it('criarGeminiPorAmbiente lê a chave e o modelo do ambiente', async () => {
    expect(criarGeminiPorAmbiente({}).modelo).toBe('gemini-3.5-flash');
    expect(criarGeminiPorAmbiente({ GEMINI_API_KEY: 'k', GEMINI_MODEL: 'outro' }).modelo).toBe('outro');
    await expect(criarGeminiPorAmbiente({}).gerarJson({ prompt: 'x', esquema: {} })).rejects.toMatchObject({
      codigo: 'gemini_falhou',
    });
  });

  it('pede JSON com esquema, interpreta a resposta e mapeia falhas', async () => {
    const generateContent = vi.fn(async () => ({ text: '{"propostas":[]}' }));
    const cliente = criarClienteGemini({ apiKey: 'chave-ficticia', sdk: { models: { generateContent } } });
    const esquema = { type: 'OBJECT' };
    expect(await cliente.gerarJson({ prompt: 'olá', esquema })).toEqual({ propostas: [] });
    const pedido = generateContent.mock.calls[0][0];
    expect(pedido.model).toBe('gemini-3.5-flash');
    expect(pedido.contents).toBe('olá');
    expect(pedido.config).toMatchObject({ responseMimeType: 'application/json', responseSchema: esquema });

    const invalido = criarClienteGemini({ apiKey: 'k', sdk: { models: { generateContent: async () => ({ text: '{nao json' }) } } });
    await expect(invalido.gerarJson({ prompt: 'x', esquema })).rejects.toMatchObject({ codigo: 'resposta_invalida' });
    const vazio = criarClienteGemini({ apiKey: 'k', sdk: { models: { generateContent: async () => ({ text: '' }) } } });
    await expect(vazio.gerarJson({ prompt: 'x', esquema })).rejects.toMatchObject({ codigo: 'resposta_invalida' });
    const falha = criarClienteGemini({
      apiKey: 'k',
      sdk: { models: { generateContent: async () => { throw new Error('429'); } } },
    });
    await expect(falha.gerarJson({ prompt: 'x', esquema })).rejects.toMatchObject({ codigo: 'gemini_falhou' });
  });

  it("timeout dá 'gemini_falhou'", async () => {
    const lento = { models: { generateContent: () => new Promise(() => {}) } };
    const cliente = criarClienteGemini({ apiKey: 'k', sdk: lento, timeoutMs: 20 });
    await expect(cliente.gerarJson({ prompt: 'x', esquema: {} })).rejects.toMatchObject({ codigo: 'gemini_falhou' });
  });
});
