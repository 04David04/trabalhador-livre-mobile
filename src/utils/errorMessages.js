const PADROES_TECNICOS = [
  /https?:\/\/\S+/i,
  /onrender\.com/i,
  /supabase\.co/i,
  /localhost/i,
  /\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\b/,
  /network request failed/i,
  /failed to fetch/i,
  /econnrefused|etimedout|enotfound|ehostunreach/i,
  /socket hang up/i,
  /sql|postgres|pgrst|jwt|stack|syntaxerror|typeerror/i,
];

const PADROES_REDE = [
  /network request failed/i,
  /failed to fetch/i,
  /offline/i,
  /internet/i,
  /timeout/i,
  /etimedout/i,
  /econnrefused/i,
  /enotfound/i,
  /ehostunreach/i,
  /socket hang up/i,
];

export function sanitizarErroUsuario(
  err,
  fallback = 'Não foi possível concluir a operação. Tente novamente.'
) {
  const bruto =
    typeof err === 'string'
      ? err
      : err?.mensagemPublica ||
        err?.userMessage ||
        err?.error ||
        err?.message ||
        '';

  const texto = String(bruto).trim();

  if (!texto) return fallback;

  if (PADROES_REDE.some((rx) => rx.test(texto))) {
    return 'Sem ligação à internet. Verifique a sua rede e tente novamente.';
  }

  if (PADROES_TECNICOS.some((rx) => rx.test(texto))) {
    return fallback;
  }

  if (/^(http|api|axios|fetch)\s*:?\s*\d{3}/i.test(texto)) {
    return fallback;
  }

  return texto;
}
