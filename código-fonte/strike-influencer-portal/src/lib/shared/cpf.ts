/**
 * CPF: validação pelos dois dígitos verificadores (algoritmo da Receita
 * Federal) e formatação canônica "000.000.000-00". Funções puras.
 *
 * Usada na inscrição pública. O admin continua aceitando o CPF como texto
 * livre na edição, para não travar cadastros antigos com CPF fora do padrão.
 */
export function somenteDigitosDoCpf(cpf: string): string {
  return cpf.replace(/\D/g, "");
}

function digitoVerificador(digitos: string, pesoInicial: number): number {
  let soma = 0;
  for (let i = 0; i < digitos.length; i++) {
    soma += Number(digitos[i]) * (pesoInicial - i);
  }
  const resto = (soma * 10) % 11;
  return resto === 10 ? 0 : resto;
}

/**
 * true para CPF com 11 dígitos (pontuação opcional) e verificadores
 * corretos. Recusa sequências repetidas (000.000.000-00, 111...), que passam
 * na conta mas não existem.
 */
export function cpfValido(cpf: string): boolean {
  const limpo = cpf.trim();
  if (!/^[\d.\-\s]+$/.test(limpo)) return false;
  const digitos = somenteDigitosDoCpf(limpo);
  if (digitos.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digitos)) return false;
  const primeiro = digitoVerificador(digitos.slice(0, 9), 10);
  const segundo = digitoVerificador(digitos.slice(0, 10), 11);
  return primeiro === Number(digitos[9]) && segundo === Number(digitos[10]);
}

/** "52998224725" ou "529.982.247-25" → "529.982.247-25". Só para CPF já validado. */
export function formatarCpf(cpf: string): string {
  const d = somenteDigitosDoCpf(cpf);
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
}
