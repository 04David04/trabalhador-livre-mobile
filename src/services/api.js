import { sanitizarErroUsuario } from '../utils/errorMessages';

const RAW_API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
export const API_URL = RAW_API_URL.replace(/\/+$/, '');

const MENSAGEM_SEM_INTERNET =
  'Sem ligação à internet. Verifique a sua rede e tente novamente.';

const DEFAULT_TIMEOUT_MS = 12000;

function authHeaders(token, extra = {}) {
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function criarErroRede(endpoint, err, fallbackTipo = '0') {
  if (__DEV__) {
    console.warn('[API NET ERR]', {
      endpoint,
      status: 0,
      name: err?.name || 'NetworkError',
    });
  }

  const erro = new Error(MENSAGEM_SEM_INTERNET);
  erro.status = 0;
  erro.tipo = fallbackTipo;
  erro.isOffline = true;
  erro.isAuthError = false;
  erro.error = MENSAGEM_SEM_INTERNET;
  return erro;
}

function criarErroHttp(endpoint, status, dados, fallbackMsg, extra = {}) {
  const bruto = dados?.error || dados?.mensagem || dados?.message;
  const mensagemLimpa = sanitizarErroUsuario(bruto, fallbackMsg);

  if (__DEV__) {
    console.warn('[API HTTP ERR]', {
      endpoint,
      status,
    });
  }

  const erro = new Error(mensagemLimpa);
  erro.status = status;
  erro.tipo = String(dados?.tipo ?? extra.tipo ?? '0');
  erro.isOffline = false;
  erro.isAuthError = status === 401 || status === 403;
  erro.error = mensagemLimpa;

  if (extra.role !== undefined) erro.role = extra.role;
  if (extra.pedido_promocao !== undefined) {
    erro.pedido_promocao = extra.pedido_promocao;
  }

  return erro;
}

async function parseJsonSafe(resposta) {
  const texto = await resposta.text();
  try {
    return texto ? JSON.parse(texto) : {};
  } catch {
    return { error: 'Resposta inválida do servidor.' };
  }
}

async function requestJson(
  endpoint,
  {
    method = 'GET',
    token = null,
    body = undefined,
    extraHeaders = {},
    fallbackMsg = 'Erro ao comunicar com o servidor.',
    erroExtra = {},
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = {}
) {
  let resposta;
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer =
    controller && timeoutMs > 0
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    resposta = await fetch(`${API_URL}${endpoint}`, {
      method,
      headers: authHeaders(token, {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...extraHeaders,
      }),
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      ...(controller ? { signal: controller.signal } : {}),
    });
  } catch (err) {
    throw criarErroRede(endpoint, err, erroExtra.tipo || '0');
  } finally {
    if (timer) clearTimeout(timer);
  }

  const dados = await parseJsonSafe(resposta);

  if (!resposta.ok) {
    throw criarErroHttp(endpoint, resposta.status, dados, fallbackMsg, erroExtra);
  }

  return dados;
}

export async function buscarProfissionais(token = null) {
  return requestJson('/api/profissionais', {
    token,
    fallbackMsg: 'Falha ao carregar trabalhadores.',
  });
}

export const buscarTrabalhadores = buscarProfissionais;

export async function buscarProfissionalPorId(id, token = null) {
  return requestJson(`/api/profissionais/${id}`, {
    token,
    fallbackMsg: 'Erro ao carregar trabalhador.',
  });
}

export async function buscarPerfilAtual(id, token) {
  return requestJson(`/api/profissionais/${id}`, {
    token,
    fallbackMsg: 'Erro ao carregar perfil.',
  });
}

export async function validarSessao(id, token) {
  if (!token) {
    const erro = new Error('Sessão não autenticada.');
    erro.status = 401;
    erro.isAuthError = true;
    throw erro;
  }

  if (id) {
    return buscarPerfilAtual(id, token);
  }

  return requestJson('/api/me', {
    token,
    fallbackMsg: 'Sessão inválida ou expirada.',
  });
}

export async function buscarAreas() {
  return requestJson('/api/areas', {
    fallbackMsg: 'Erro ao carregar áreas.',
  });
}

export async function buscarAnuncios() {
  return requestJson('/api/anuncios', {
    fallbackMsg: 'Erro ao carregar anúncios.',
  });
}

export async function loginUsuario({ login, senha }) {
  const dados = await requestJson('/api/login', {
    method: 'POST',
    body: { login, senha },
    fallbackMsg: 'Erro ao realizar login.',
  });

  return {
    ...dados,
    usuario: dados.profissional ?? dados.usuario ?? dados.user ?? null,
  };
}

export async function cadastrarCliente({
  nome,
  paisContacto,
  telefone,
  email,
  senha,
}) {
  return requestJson('/api/profissionais', {
    method: 'POST',
    body: {
      nome,
      paisContacto: paisContacto || '+258',
      telefone,
      email,
      senha,
    },
    fallbackMsg: 'Erro ao realizar cadastro.',
  });
}

async function resolverUploadFileSystem() {
  const mod = await import('expo-file-system');
  const fs = mod?.uploadAsync ? mod : mod?.default || mod;
  let uploadFn = fs?.uploadAsync;
  let uploadType = fs?.FileSystemUploadType?.MULTIPART;

  if (typeof uploadFn !== 'function' || uploadType === undefined) {
    try {
      const legacyMod = await import('expo-file-system/legacy');
      const legacy = legacyMod?.default || legacyMod;
      uploadFn = legacy?.uploadAsync || uploadFn;
      uploadType = legacy?.FileSystemUploadType?.MULTIPART ?? uploadType;
    } catch {
      // ignora se o submódulo legacy não existir
    }
  }

  return {
    uploadFn,
    uploadType: uploadType ?? 1,
  };
}

export async function atualizarPerfil(id, dadosPerfil, token) {
  const endpoint = `/api/profissionais/${id}`;
  const fotoUri =
    dadosPerfil?.fotoAsset?.uri ||
    (typeof dadosPerfil?.foto === 'string' ? dadosPerfil.foto : null);

  const temFotoLocal =
    typeof fotoUri === 'string' &&
    (fotoUri.startsWith('file://') || fotoUri.startsWith('content://'));

  // Nunca envia `role` nem `pedido_promocao` em atualizações comuns de perfil
  const campos = [
    'nome',
    'status',
    'telefone',
    'whatsapp',
    'email',
    'profissao',
    'area_id',
    'localizacao',
    'trabalho',
    'domicilio',
    'paisContacto',
    'paisWhat',
    'senhaAtual',
    'senha',
    'confirmarSenha',
  ];

  const dadosLimpos = {};
  campos.forEach((campo) => {
    if (dadosPerfil?.[campo] !== undefined && dadosPerfil?.[campo] !== '') {
      dadosLimpos[campo] = dadosPerfil[campo];
    }
  });

  if (temFotoLocal) {
    const asset = dadosPerfil?.fotoAsset || {};
    const nomeArquivo =
      asset.fileName || fotoUri.split('/').pop()?.split('?')[0] || 'perfil.jpg';
    const mimeType =
      asset.mimeType ||
      asset.type ||
      (nomeArquivo.toLowerCase().endsWith('.png')
        ? 'image/png'
        : 'image/jpeg');

    const form = new FormData();
    Object.entries(dadosLimpos).forEach(([campo, valor]) => {
      form.append(campo, String(valor));
    });

    form.append('foto', {
      uri: fotoUri,
      name: nomeArquivo,
      type: mimeType,
    });

    try {
      const resposta = await fetch(`${API_URL}${endpoint}`, {
        method: 'PUT',
        headers: authHeaders(token),
        body: form,
      });

      const dados = await parseJsonSafe(resposta);
      if (!resposta.ok) {
        throw criarErroHttp(
          endpoint,
          resposta.status,
          dados,
          'Erro ao atualizar perfil.'
        );
      }
      return dados;
    } catch (err) {
      if (err?.status) {
        throw err;
      }

      const msg = String(err?.message || '');
      const ehErroFormDataPart =
        msg.includes('FormDataPart') ||
        msg.includes('Unsupported FormDataPart');

      if (!ehErroFormDataPart) {
        throw criarErroRede(endpoint, err);
      }

      const { uploadFn, uploadType } = await resolverUploadFileSystem();
      if (typeof uploadFn !== 'function') {
        throw new Error('Não foi possível enviar a foto neste ambiente.');
      }

      const parameters = {};
      Object.entries(dadosLimpos).forEach(([campo, valor]) => {
        parameters[campo] = String(valor);
      });

      let uploadResult;
      try {
        uploadResult = await uploadFn(`${API_URL}${endpoint}`, fotoUri, {
          httpMethod: 'PUT',
          uploadType,
          fieldName: 'foto',
          mimeType,
          parameters,
          headers: authHeaders(token),
        });
      } catch (uploadErr) {
        throw criarErroRede(endpoint, uploadErr);
      }

      let dados = {};
      try {
        dados = uploadResult.body ? JSON.parse(uploadResult.body) : {};
      } catch {
        dados = { error: 'Resposta inválida do servidor.' };
      }

      if (uploadResult.status < 200 || uploadResult.status >= 300) {
        throw criarErroHttp(
          endpoint,
          uploadResult.status,
          dados,
          'Erro ao atualizar perfil.'
        );
      }
      return dados;
    }
  }

  return requestJson(endpoint, {
    method: 'PUT',
    token,
    body: dadosLimpos,
    fallbackMsg: 'Erro ao atualizar perfil.',
  });
}

export async function solicitarPromocaoProfissional(id, dadosExtras = {}, token) {
  const endpoint = `/api/profissionais/${id}/solicitar-promocao`;
  let resposta;

  try {
    resposta = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: authHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(dadosExtras),
    });
  } catch (err) {
    throw criarErroRede(endpoint, err);
  }

  const dados = await parseJsonSafe(resposta);
  if (!resposta.ok) {
    throw criarErroHttp(
      endpoint,
      resposta.status,
      dados,
      'Erro ao enviar pedido de promoção.',
      {
        role: dados.role,
        pedido_promocao: dados.pedido_promocao,
      }
    );
  }
  return dados;
}

// Mantido como alias semântico para compatibilidade com chamadas existentes
export const tornarProfissional = solicitarPromocaoProfissional;

export async function listarPedidosPromocaoAdmin(status = 'pendente', token) {
  const qs = encodeURIComponent(status || 'pendente');
  return requestJson(`/api/admin/promocoes?status=${qs}`, {
    token,
    fallbackMsg: 'Erro ao carregar pedidos de promoção.',
  });
}

export async function decidirPromocaoAdmin(id, { acao, obs } = {}, token) {
  return requestJson(`/api/admin/promocoes/${id}`, {
    method: 'PATCH',
    token,
    body: { acao, obs },
    fallbackMsg: 'Erro ao processar decisão da promoção.',
  });
}

export async function buscarAvaliacoesProfissional(id, token = null) {
  return requestJson(`/api/profissionais/${id}/avaliacoes`, {
    token,
    fallbackMsg: 'Erro ao carregar avaliações.',
  });
}

export const buscarAvaliacoes = buscarAvaliacoesProfissional;

export async function enviarAvaliacao(payload) {
  return requestJson('/api/avaliacoes', {
    method: 'POST',
    body: payload,
    fallbackMsg: 'Erro ao enviar avaliação.',
  });
}

export async function verificarContaRecuperacao(email) {
  return requestJson('/api/login/verificar', {
    method: 'POST',
    body: { email },
    fallbackMsg: 'Nenhuma conta encontrada.',
  });
}

export async function solicitarRecuperacaoSenha(email) {
  return requestJson('/api/esquecisenha', {
    method: 'POST',
    body: { email },
    fallbackMsg: 'Erro ao enviar código de recuperação.',
  });
}

export async function redefinirSenha({ email, codigo, token, novaSenha }) {
  return requestJson('/api/redefinir-senha', {
    method: 'POST',
    body: { email, codigo, token, novaSenha },
    fallbackMsg: 'Erro ao redefinir palavra-passe.',
  });
}

export async function buscarVersaoApp() {
  return requestJson('/api/app/versao', {
    fallbackMsg: 'Não foi possível verificar atualizações.',
    timeoutMs: 8000,
  });
}

export async function atualizarVersaoAppAdmin(payload, token) {
  return requestJson('/api/admin/app/versao', {
    method: 'PUT',
    token,
    body: payload,
    fallbackMsg: 'Erro ao atualizar configuração de versão.',
  });
}