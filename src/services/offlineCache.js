import AsyncStorage from '@react-native-async-storage/async-storage';

const CHAVES = {
  trabalhadores: '@tl:trabalhadores:v1',
  areas: '@tl:areas:v1',
  anuncios: '@tl:anuncios:v1',
  detalhePrefix: '@tl:detalhe:v1:',
  avaliacoesPrefix: '@tl:avaliacoes:v1:',
  ultimoDetalheId: '@tl:ultimo_detalhe_id:v1',
};

async function gravarJson(chave, payload) {
  try {
    await AsyncStorage.setItem(chave, JSON.stringify(payload));
  } catch {
    // Falha silenciosa de escrita em cache
  }
}

async function lerJson(chave) {
  try {
    const raw = await AsyncStorage.getItem(chave);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function guardarTrabalhadoresOffline(items) {
  await gravarJson(CHAVES.trabalhadores, {
    updatedAt: Date.now(),
    items: Array.isArray(items) ? items : [],
  });
}

export async function lerTrabalhadoresOffline() {
  const parsed = await lerJson(CHAVES.trabalhadores);
  if (!parsed || !Array.isArray(parsed.items)) return null;
  return {
    items: parsed.items,
    updatedAt: parsed.updatedAt || null,
  };
}

export async function guardarAreasOffline(ordenadas) {
  const items = Array.isArray(ordenadas) ? ordenadas : [];
  await gravarJson(CHAVES.areas, {
    updatedAt: Date.now(),
    items,
  });
}

export async function lerAreasOffline() {
  const parsed = await lerJson(CHAVES.areas);
  if (!parsed) return [];
  if (Array.isArray(parsed)) return parsed;
  return Array.isArray(parsed.items) ? parsed.items : [];
}

export async function lerAreasOfflineMeta() {
  const parsed = await lerJson(CHAVES.areas);
  if (!parsed) return { items: [], updatedAt: null };
  if (Array.isArray(parsed)) return { items: parsed, updatedAt: null };
  return {
    items: Array.isArray(parsed.items) ? parsed.items : [],
    updatedAt: parsed.updatedAt || null,
  };
}

export async function guardarAnunciosOffline(items) {
  const lista = Array.isArray(items) ? items : [];
  await gravarJson(CHAVES.anuncios, {
    updatedAt: Date.now(),
    items: lista,
  });
}

export async function lerAnunciosOffline() {
  const parsed = await lerJson(CHAVES.anuncios);
  if (!parsed) return null;
  if (Array.isArray(parsed)) {
    return { items: parsed, updatedAt: null };
  }
  if (!Array.isArray(parsed.items)) return null;
  return {
    items: parsed.items,
    updatedAt: parsed.updatedAt || null,
  };
}

export async function guardarDetalheTrabalhadorOffline(id, trabalhador) {
  if (!id || !trabalhador) return;
  const chave = `${CHAVES.detalhePrefix}${String(id)}`;
  await gravarJson(chave, {
    updatedAt: Date.now(),
    trabalhador,
  });
  await gravarJson(CHAVES.ultimoDetalheId, String(id));
}

export async function lerDetalheTrabalhadorOffline(id) {
  const alvoId = id ? String(id) : await lerJson(CHAVES.ultimoDetalheId);
  if (!alvoId) return null;
  const parsed = await lerJson(`${CHAVES.detalhePrefix}${alvoId}`);
  if (!parsed || !parsed.trabalhador) return null;
  return {
    trabalhador: parsed.trabalhador,
    updatedAt: parsed.updatedAt || null,
  };
}

export async function guardarAvaliacoesOffline(id, avaliacoes) {
  if (!id) return;
  await gravarJson(`${CHAVES.avaliacoesPrefix}${String(id)}`, {
    updatedAt: Date.now(),
    items: Array.isArray(avaliacoes) ? avaliacoes : [],
  });
}

export async function lerAvaliacoesOffline(id) {
  if (!id) return null;
  const parsed = await lerJson(`${CHAVES.avaliacoesPrefix}${String(id)}`);
  if (!parsed || !Array.isArray(parsed.items)) return null;
  return {
    items: parsed.items,
    updatedAt: parsed.updatedAt || null,
  };
}

export async function limparCacheCatalogoOffline() {
  try {
    await AsyncStorage.multiRemove([
      CHAVES.trabalhadores,
      CHAVES.areas,
      CHAVES.anuncios,
    ]);
  } catch {
    // Falha silenciosa ao limpar cache
  }
}