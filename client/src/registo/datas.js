const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const PADRAO_DATA = /^(\d{4})-(\d{2})-(\d{2})/;

// "2026-11-30" -> "30 nov 2026"; com { comAno: false } -> "30 nov".
export function formatarData(iso, { comAno = true } = {}) {
  const partes = PADRAO_DATA.exec(iso ?? '');
  if (!partes) return '';
  const [, ano, mes, dia] = partes;
  const nomeMes = MESES[Number(mes) - 1];
  if (!nomeMes) return '';
  const base = `${Number(dia)} ${nomeMes}`;
  return comAno ? `${base} ${ano}` : base;
}

// Soma anos a uma data "YYYY-MM-DD", mantendo dia e mês (29 fev passa a 28 fev em anos não bissextos).
export function somarAnos(iso, anos) {
  const partes = PADRAO_DATA.exec(iso ?? '');
  if (!partes) return '';
  const ano = Number(partes[1]) + Number(anos);
  const mes = Number(partes[2]);
  let dia = Number(partes[3]);
  const bissexto = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
  const diasDoMes = [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
  if (!diasDoMes) return '';
  dia = Math.min(dia, diasDoMes);
  const dois = (n) => String(n).padStart(2, '0');
  return `${String(ano).padStart(4, '0')}-${dois(mes)}-${dois(dia)}`;
}
