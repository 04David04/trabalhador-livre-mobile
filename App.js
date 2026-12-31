import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync().catch(() => {});

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';

import HomeScreen from './src/screens/HomeScreen';
import TrabalhadoresScreen from './src/screens/TrabalhadoresScreen';
import DetalheTrabalhadorScreen from './src/screens/DetalheTrabalhadorScreen';
import LoginScreen from './src/screens/LoginScreen';
import CadastroClienteScreen from './src/screens/CadastroClienteScreen';
import MeuPerfilScreen from './src/screens/MeuPerfilScreen';
import RecuperarSenhaScreen from './src/screens/RecuperarSenhaScreen';
import AvaliarTrabalhadorModal from './src/components/AvaliarTrabalhadorModal';
import AtualizacaoAppModal from './src/components/AtualizacaoAppModal';
import * as apiModule from './src/services/api';
import {
  guardarAnunciosOffline,
  guardarAreasOffline,
  lerAnunciosOffline,
  lerAreasOffline,
} from './src/services/offlineCache';
import SobreNosScreen from './src/screens/SobreNosScreen';
import AjudaSuporteScreen from './src/screens/AjudaSuporteScreen';
import TermosCondicoesScreen from './src/screens/TermosCondicoesScreen';
import Constants from 'expo-constants';

const APP_VERSION_CODE =
  Number(Constants.expoConfig?.android?.versionCode) || 1;

const CHAVE_SESSAO_UX = '@tl:sessao_ux:v1';
const CHAVE_TOKEN = 'tl_auth_token';

const AREAS_FALLBACK = [
  'Cabeleireiro / Barbeiro',
  'Canalizador / Encanador',
  'Carpinteiro',
  'Costureiro / Alfaiate',
  'Eletricista',
  'Esteticista',
  'Explicador',
  'Jardineiro',
  'Limpador de Estofos e Domicílios',
  'Mecânico de Auto / Moto',
  'Pedreiro',
  'Pintor',
  'Serralheiro',
  'Técnico de Frigoríficos e AC',
  'Técnico de Informática',
];

function extrairLista(resposta) {
  if (Array.isArray(resposta)) return resposta;
  if (Array.isArray(resposta?.data)) return resposta.data;
  if (Array.isArray(resposta?.items)) return resposta.items;
  return [];
}

function normalizarRole(candidato) {
  const rolesArray = Array.isArray(candidato?.roles)
    ? candidato.roles.map((r) => String(r).trim().toLowerCase())
    : [];

  const bruto = String(
    candidato?.role ||
      candidato?.tipo ||
      candidato?.tipo_conta ||
      candidato?.perfil ||
      candidato?.nivel ||
      candidato?.cargo ||
      'cliente'
  )
    .trim()
    .toLowerCase();

  if (
    bruto === 'admin' ||
    rolesArray.includes('admin') ||
    Boolean(candidato?.isAdmin) ||
    Boolean(candidato?.is_admin)
  ) {
    return 'admin';
  }

  if (
    ['profissional', 'worker', 'trabalhador', 'pro'].includes(bruto) ||
    rolesArray.some((r) =>
      ['profissional', 'worker', 'trabalhador', 'pro'].includes(r)
    )
  ) {
    return 'profissional';
  }

  return 'cliente';
}

function normalizarPedidoPromocao(valor) {
  const s = String(valor || 'nenhum').trim().toLowerCase();
  return ['nenhum', 'pendente', 'aprovado', 'rejeitado'].includes(s)
    ? s
    : 'nenhum';
}

function extrairSessao(payload, tokenFallback = null) {
  const raiz = payload && typeof payload === 'object' ? payload : {};
  const candidato =
    raiz.profissional ||
    raiz.usuario ||
    raiz.user ||
    raiz.dados ||
    raiz.data?.profissional ||
    raiz.data?.usuario ||
    raiz.data?.user ||
    (raiz.nome || raiz.name || raiz.email || raiz.id ? raiz : null);

  const tokenExtraido =
    raiz.token ||
    raiz.accessToken ||
    raiz.data?.token ||
    raiz.data?.accessToken ||
    tokenFallback ||
    null;

  if (!candidato || typeof candidato !== 'object') {
    return { usuario: null, token: tokenExtraido };
  }

  const nome = String(
    candidato.nome ||
      candidato.name ||
      candidato.full_name ||
      candidato.primeiro_nome ||
      candidato.displayName ||
      candidato.username ||
      ''
  ).trim();

  const role = normalizarRole(candidato);
  const pedidoPromocao = normalizarPedidoPromocao(candidato.pedido_promocao);
  const isTrabalhador =
    role === 'profissional' ||
    role === 'admin' ||
    pedidoPromocao === 'aprovado' ||
    Boolean(candidato.isTrabalhador) ||
    Boolean(candidato.is_trabalhador);

  return {
    usuario: {
      ...candidato,
      nome: nome || candidato.nome || '',
      role,
      pedido_promocao: isTrabalhador ? 'aprovado' : pedidoPromocao,
      pedido_promocao_obs: candidato.pedido_promocao_obs || '',
      isTrabalhador,
    },
    token: tokenExtraido,
  };
}

async function guardarSessaoPersistida(usuario, token, lembrar) {
  try {
    if (!lembrar || !usuario) {
      await AsyncStorage.removeItem(CHAVE_SESSAO_UX);
      await SecureStore.deleteItemAsync(CHAVE_TOKEN);
      return;
    }

    const resumo = {
      id: usuario.id ?? usuario._id ?? null,
      nome: usuario.nome || '',
      role: usuario.role || 'cliente',
      pedido_promocao: usuario.pedido_promocao || 'nenhum',
      pedido_promocao_obs: usuario.pedido_promocao_obs || '',
      isTrabalhador: Boolean(usuario.isTrabalhador),
    };

    await AsyncStorage.setItem(CHAVE_SESSAO_UX, JSON.stringify(resumo));
    if (token) {
      await SecureStore.setItemAsync(CHAVE_TOKEN, String(token));
    }
  } catch {
    // Falha silenciosa de persistência
  }
}

async function restaurarSessaoPersistida() {
  try {
    const raw = await AsyncStorage.getItem(CHAVE_SESSAO_UX);
    const tokenGuardado = await SecureStore.getItemAsync(CHAVE_TOKEN);
    if (!raw && !tokenGuardado) {
      return { usuario: null, token: null, lembrar: false };
    }

    const usuario = raw ? JSON.parse(raw) : null;
    return {
      usuario,
      token: tokenGuardado || null,
      lembrar: Boolean(usuario || tokenGuardado),
    };
  } catch {
    return { usuario: null, token: null, lembrar: false };
  }
}

export default function App() {
  // 'home' | 'trabalhadores' | 'detalhe' | 'login' | 'cadastro' | 'perfil' | 'recuperar' | 'sobre' | 'ajuda' | 'termos'
  const [ecra, setEcra] = useState('home');
  const [ecraAnterior, setEcraAnterior] = useState('home');
  const [motivoBloqueio, setMotivoBloqueio] = useState('');

  const [areasDetalhe, setAreasDetalhe] = useState([]);
  const [areasNomes, setAreasNomes] = useState(AREAS_FALLBACK);
  const [anunciosGlobais, setAnunciosGlobais] = useState([]);
  const [atualizacaoApp, setAtualizacaoApp] = useState(null);

  const [categoriaSelecionada, setCategoriaSelecionada] = useState('Todas');
  const [trabalhadorSelecionado, setTrabalhadorSelecionado] = useState(null);
  const [trabalhadorParaAvaliar, setTrabalhadorParaAvaliar] = useState(null);
  const [refreshCatalogoKey, setRefreshCatalogoKey] = useState(0);

  const [usuario, setUsuario] = useState(null);
  const [token, setToken] = useState(null);
  const [lembrarSessao, setLembrarSessao] = useState(false);

  const mountedRef = useRef(true);
  const syncEmCursoRef = useRef(false);
  const estavaOfflineRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);
  const sessaoRef = useRef({ usuario: null, token: null });

  useEffect(() => {
    sessaoRef.current = { usuario, token };
  }, [usuario, token]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleRootLayout = useCallback(() => {
    requestAnimationFrame(() => {
      SplashScreen.hideAsync().catch(() => {});
    });
  }, []);

  const isAuthenticated = Boolean(usuario);
  const roleUsuario = normalizarRole(usuario);
  const pedidoUsuario = normalizarPedidoPromocao(usuario?.pedido_promocao);
  const isTrabalhador =
    roleUsuario === 'profissional' ||
    roleUsuario === 'admin' ||
    pedidoUsuario === 'aprovado' ||
    Boolean(usuario?.isTrabalhador);

  const userName = String(
    usuario?.nome ||
      usuario?.name ||
      usuario?.full_name ||
      usuario?.primeiro_nome ||
      usuario?.displayName ||
      usuario?.username ||
      ''
  ).trim();

  const revalidarSessaoEmSegundoPlano = useCallback(async (uAtual, tAtual) => {
    if (!tAtual || typeof apiModule.validarSessao !== 'function') return;
    try {
      const idAlvo = uAtual?.id ?? uAtual?._id ?? null;
      const resposta = await apiModule.validarSessao(idAlvo, tAtual);
      if (!mountedRef.current) return;

      const { usuario: atualizado } = extrairSessao(resposta, tAtual);
      if (atualizado) {
        const merged = { ...(uAtual || {}), ...atualizado };
        setUsuario(merged);
        await guardarSessaoPersistida(merged, tAtual, true);
      }
    } catch (err) {
      if (!mountedRef.current || !err?.isAuthError) return;
      setUsuario(null);
      setToken(null);
      setLembrarSessao(false);
      await guardarSessaoPersistida(null, null, false);
    }
  }, []);

  const sincronizarDadosPublicos = useCallback(
    async ({ revalidarSessao = false } = {}) => {
      if (syncEmCursoRef.current) return;
      syncEmCursoRef.current = true;

      try {
        const tarefas = [];

        if (typeof apiModule.buscarAreas === 'function') {
          tarefas.push(
            apiModule
              .buscarAreas()
              .then((res) => ({ tipo: 'areas', res }))
              .catch(() => null)
          );
        }

        if (typeof apiModule.buscarAnuncios === 'function') {
          tarefas.push(
            apiModule
              .buscarAnuncios()
              .then((res) => ({ tipo: 'anuncios', res }))
              .catch(() => null)
          );
        }

        if (typeof apiModule.buscarVersaoApp === 'function') {
          tarefas.push(
            apiModule
              .buscarVersaoApp()
              .then((res) => ({ tipo: 'versao', res }))
              .catch(() => null)
          );
        }

        const resultados = await Promise.all(tarefas);
        if (!mountedRef.current) return;

        let houveAtualizacao = false;

        for (const item of resultados) {
          if (!item) continue;

          if (item.tipo === 'areas') {
            const lista = extrairLista(item.res);
            if (lista.length > 0) {
              const ordenadas = [...lista].sort((a, b) =>
                String(a?.nome || '').localeCompare(String(b?.nome || ''), 'pt')
              );
              setAreasDetalhe(ordenadas);
              setAreasNomes(ordenadas.map((a) => a.nome).filter(Boolean));
              await guardarAreasOffline(ordenadas);
              houveAtualizacao = true;
            }
          }

          if (item.tipo === 'anuncios') {
            const lista = extrairLista(item.res);
            if (lista.length > 0) {
              const ordenados = [...lista].sort(
                (a, b) => (Number(a?.ordem) || 0) - (Number(b?.ordem) || 0)
              );
              setAnunciosGlobais(ordenados);
              await guardarAnunciosOffline(ordenados);
            }
          }

          if (item.tipo === 'versao' && item.res) {
            const cfg = item.res?.data || item.res;
            const latest = Number(cfg?.latestVersionCode) || 0;
            const minSupported = Number(cfg?.minSupportedVersionCode) || 0;

            if (APP_VERSION_CODE < minSupported) {
              setAtualizacaoApp({
                obrigatoria: true,
                versaoNome: cfg.latestVersionName || String(latest),
                titulo: cfg.titulo || 'Atualização obrigatória',
                mensagem: cfg.mensagem || '',
                apkUrl: cfg.apkUrl || '',
              });
            } else if (APP_VERSION_CODE < latest) {
              setAtualizacaoApp({
                obrigatoria: false,
                versaoNome: cfg.latestVersionName || String(latest),
                titulo: cfg.titulo || 'Nova versão disponível',
                mensagem: cfg.mensagem || '',
                apkUrl: cfg.apkUrl || '',
              });
            } else {
              setAtualizacaoApp(null);
            }
          }
        }

        if (houveAtualizacao && mountedRef.current) {
          setRefreshCatalogoKey((prev) => prev + 1);
        }

        if (revalidarSessao) {
          const { usuario: uAtual, token: tAtual } = sessaoRef.current;
          await revalidarSessaoEmSegundoPlano(uAtual, tAtual);
        }
      } finally {
        syncEmCursoRef.current = false;
      }
    },
    [revalidarSessaoEmSegundoPlano]
  );

  // Hidrata sessão, áreas e anúncios da cache local e sincroniza em segundo plano
  useEffect(() => {
    let ativo = true;

    async function hidratarTudo() {
      const [sessao, areasCache, anunciosCache] = await Promise.all([
        restaurarSessaoPersistida(),
        lerAreasOffline(),
        lerAnunciosOffline(),
      ]);

      if (!ativo || !mountedRef.current) return;

      if (sessao.usuario) setUsuario(sessao.usuario);
      if (sessao.token) setToken(sessao.token);
      setLembrarSessao(Boolean(sessao.lembrar));

      if (Array.isArray(areasCache) && areasCache.length > 0) {
        setAreasDetalhe(areasCache);
        setAreasNomes(areasCache.map((a) => a.nome).filter(Boolean));
      }

      if (Array.isArray(anunciosCache?.items) && anunciosCache.items.length > 0) {
        setAnunciosGlobais(anunciosCache.items);
      }

      await sincronizarDadosPublicos({
        revalidarSessao: Boolean(sessao.token),
      });
    }

    hidratarTudo();
    return () => {
      ativo = false;
    };
  }, [sincronizarDadosPublicos]);

  // Revalidação autónoma na reconexão (NetInfo) e ao regressar ao foreground (AppState)
  useEffect(() => {
    const unsubNet = NetInfo.addEventListener((state) => {
      const online = Boolean(
        state.isConnected && state.isInternetReachable !== false
      );
      if (!online) {
        estavaOfflineRef.current = true;
        return;
      }
      if (estavaOfflineRef.current) {
        estavaOfflineRef.current = false;
        sincronizarDadosPublicos({ revalidarSessao: true });
      }
    });

    const subAppState = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (
        (prevState === 'background' || prevState === 'inactive') &&
        nextState === 'active'
      ) {
        sincronizarDadosPublicos({ revalidarSessao: true });
      }
    });

    return () => {
      unsubNet();
      subAppState.remove();
    };
  }, [sincronizarDadosPublicos]);

  const irParaHome = () => setEcra('home');

  const irParaTrabalhadores = (termo = '') => {
    setCategoriaSelecionada(termo && termo.trim() ? termo.trim() : 'Todas');
    setEcra('trabalhadores');
  };

  const abrirDetalhe = (trabalhador) => {
    setTrabalhadorSelecionado(trabalhador);
    setEcra('detalhe');
  };

  const abrirLogin = (acao = '') => {
    if (ecra !== 'login' && ecra !== 'cadastro' && ecra !== 'recuperar') {
      setEcraAnterior(ecra);
    }
    setMotivoBloqueio(typeof acao === 'string' ? acao : '');
    setEcra('login');
  };

  const abrirCadastro = () => {
    if (ecra !== 'login' && ecra !== 'cadastro' && ecra !== 'recuperar') {
      setEcraAnterior(ecra);
    }
    setEcra('cadastro');
  };

  const abrirRecuperarSenha = () => {
    if (ecra !== 'login' && ecra !== 'cadastro' && ecra !== 'recuperar') {
      setEcraAnterior(ecra);
    }
    setEcra('recuperar');
  };

  const abrirMeuPerfil = () => {
    if (!isAuthenticated) {
      abrirLogin('aceder ao seu perfil');
      return;
    }
    setEcra('perfil');
  };

  const handleSessaoSucesso = (novoUsuario, novoToken = null, lembrar = false) => {
    const { usuario: sessaoUsuario, token: sessaoToken } = extrairSessao(
      novoUsuario,
      novoToken
    );

    const deveLembrar = Boolean(lembrar);
    setUsuario(sessaoUsuario);
    setToken(sessaoToken);
    setLembrarSessao(deveLembrar);
    setMotivoBloqueio('');
    guardarSessaoPersistida(sessaoUsuario, sessaoToken, deveLembrar);

    const destino =
      ecraAnterior &&
      ecraAnterior !== 'login' &&
      ecraAnterior !== 'cadastro' &&
      ecraAnterior !== 'recuperar'
        ? ecraAnterior
        : 'home';
    setEcra(destino);
  };

  const handleLogout = () => {
    setUsuario(null);
    setToken(null);
    setLembrarSessao(false);
    setMotivoBloqueio('');
    setTrabalhadorParaAvaliar(null);
    guardarSessaoPersistida(null, null, false);
    setEcra('home');
  };

  const handleAtualizarUsuario = (dadosAtualizados) => {
    setUsuario((prev) => {
      const { usuario: extraido } = extrairSessao(dadosAtualizados);
      const merged = {
        ...(prev || {}),
        ...(extraido || dadosAtualizados || {}),
      };
      const roleStr = normalizarRole(extraido || merged);
      const pedidoStr = normalizarPedidoPromocao(
        (extraido && extraido.pedido_promocao) ?? merged.pedido_promocao
      );
      const ehTrab =
        roleStr === 'profissional' ||
        roleStr === 'admin' ||
        pedidoStr === 'aprovado';

      const proximo = {
        ...merged,
        role: roleStr,
        pedido_promocao: ehTrab ? 'aprovado' : pedidoStr,
        pedido_promocao_obs:
          (extraido && extraido.pedido_promocao_obs) ??
          merged.pedido_promocao_obs ??
          '',
        isTrabalhador: ehTrab,
      };

      if (lembrarSessao) {
        guardarSessaoPersistida(proximo, token, true);
      }
      return proximo;
    });
  };

  const handleConverterTrabalhador = async (dadosPedido) => {
    if (!usuario?.id) return;

    const solicitarFn =
      apiModule.solicitarPromocaoProfissional || apiModule.tornarProfissional;
    if (typeof solicitarFn !== 'function') {
      throw new Error('Função de solicitação de promoção indisponível.');
    }

    const res = await solicitarFn(usuario.id, dadosPedido, token);
    const entidade =
      res?.profissional || res?.usuario || res?.user || res || {};

    const roleServidor = entidade.role
      ? normalizarRole(entidade)
      : normalizarRole(usuario);
    const pedidoAtual = normalizarPedidoPromocao(
      entidade.pedido_promocao ||
        (roleServidor === 'profissional' || roleServidor === 'admin'
          ? 'aprovado'
          : 'pendente')
    );

    handleAtualizarUsuario({
      ...usuario,
      ...entidade,
      role: roleServidor,
      pedido_promocao: pedidoAtual,
      pedido_promocao_obs: entidade.pedido_promocao_obs || '',
      isTrabalhador:
        roleServidor === 'profissional' ||
        roleServidor === 'admin' ||
        pedidoAtual === 'aprovado',
    });
  };

  const avaliarTrabalhador = (trabalhador) => {
    if (!isAuthenticated) {
      abrirLogin('avaliar este trabalhador');
      return;
    }
    setTrabalhadorParaAvaliar(trabalhador);
  };

  const handleAvaliacaoEnviada = async (_dados, trabalhadorAvaliado) => {
    setRefreshCatalogoKey((prev) => prev + 1);

    const idAlvo = trabalhadorAvaliado?.id ?? trabalhadorSelecionado?.id;
    if (!idAlvo) return;

    try {
      if (typeof apiModule.buscarProfissionalPorId === 'function') {
        const atualizado = await apiModule.buscarProfissionalPorId(idAlvo, token);
        const entidade = atualizado?.profissional || atualizado?.data || atualizado;
        if (entidade && typeof entidade === 'object') {
          setTrabalhadorSelecionado((prev) =>
            prev && String(prev.id) === String(idAlvo)
              ? { ...prev, ...entidade }
              : prev
          );
        }
      }
    } catch {
      // Mantém estado atual se a reconsulta falhar
    }
  };

  return (
    <SafeAreaProvider onLayout={handleRootLayout}>
      <View style={{ flex: 1, backgroundColor: '#000080' }}>
        <StatusBar style="light" backgroundColor="#000080" />

        {ecra === 'login' && (
          <LoginScreen
            user={usuario}
            motivoBloqueio={motivoBloqueio}
            onVoltar={() => setEcra(ecraAnterior || 'home')}
            onIrParaCadastro={abrirCadastro}
            onIrParaRecuperarSenha={abrirRecuperarSenha}
            onLoginSucesso={(novoUsuario, novoToken, lembrar) =>
              handleSessaoSucesso(novoUsuario, novoToken, lembrar)
            }
            onNavigateHome={irParaHome}
            onNavigateTrabalhadores={() => irParaTrabalhadores()}
            onNavigateMeuPerfil={abrirMeuPerfil}
            onNavigateEntrar={() => abrirLogin()}
            onNavigateCadastro={abrirCadastro}
            onNavigateSobre={() => setEcra('sobre')}
            onNavigateAjuda={() => setEcra('ajuda')}
            onNavigateTermos={() => setEcra('termos')}
          />
        )}

        {ecra === 'recuperar' && (
          <RecuperarSenhaScreen
            user={usuario}
            onVoltar={() => setEcra('login')}
            onIrParaLogin={() => setEcra('login')}
            userName={userName}
            isAuthenticated={isAuthenticated}
            isTrabalhador={isTrabalhador}
            onNavigateHome={irParaHome}
            onNavigateTrabalhadores={() => irParaTrabalhadores()}
            onNavigateMeuPerfil={abrirMeuPerfil}
            onNavigateEntrar={() => abrirLogin()}
            onNavigateCadastro={abrirCadastro}
            onNavigateSobre={() => setEcra('sobre')}
            onNavigateAjuda={() => setEcra('ajuda')}
            onNavigateTermos={() => setEcra('termos')}
          />
        )}

        {ecra === 'cadastro' && (
          <CadastroClienteScreen
            usuarioLogado={usuario}
            onVoltar={() => setEcra(ecraAnterior || 'home')}
            onIrParaLogin={() => abrirLogin()}
            onCadastroSucesso={(payload) => {
              const dados =
                payload && typeof payload === 'object'
                  ? payload
                  : { usuario: payload };
              handleSessaoSucesso(dados, dados?.token || null, lembrarSessao);
            }}
            user={usuario}
            userName={userName}
            isAuthenticated={isAuthenticated}
            isTrabalhador={isTrabalhador}
            onNavigateHome={irParaHome}
            onNavigateTrabalhadores={() => irParaTrabalhadores()}
            onNavigateMeuPerfil={abrirMeuPerfil}
            onNavigateEntrar={() => abrirLogin()}
            onNavigateCadastro={abrirCadastro}
            onNavigateSobre={() => setEcra('sobre')}
            onNavigateAjuda={() => setEcra('ajuda')}
            onNavigateTermos={() => setEcra('termos')}
          />
        )}

        {ecra === 'perfil' && (
          <MeuPerfilScreen
            key={`perfil-${usuario?.id ?? 'none'}-${roleUsuario}-${pedidoUsuario}`}
            usuario={usuario}
            token={token}
            isTrabalhador={isTrabalhador}
            areas={areasNomes}
            areasDetalhe={areasDetalhe}
            onVoltar={irParaHome}
            onLogout={handleLogout}
            onAtualizarUsuario={handleAtualizarUsuario}
            onConverterTrabalhador={handleConverterTrabalhador}
            userName={userName}
            isAuthenticated={isAuthenticated}
            onNavigateHome={irParaHome}
            onNavigateTrabalhadores={() => irParaTrabalhadores()}
            onNavigateMeuPerfil={abrirMeuPerfil}
            onNavigateEntrar={() => abrirLogin()}
            onNavigateCadastro={abrirCadastro}
            onNavigateSobre={() => setEcra('sobre')}
            onNavigateAjuda={() => setEcra('ajuda')}
            onNavigateTermos={() => setEcra('termos')}
          />
        )}

        {ecra === 'detalhe' && (
          <DetalheTrabalhadorScreen
            key={`detalhe-${trabalhadorSelecionado?.id ?? trabalhadorSelecionado?._id ?? 'sem-id'}`}
            trabalhador={trabalhadorSelecionado}
            token={token}
            user={usuario}
            userName={userName}
            isAuthenticated={isAuthenticated}
            isTrabalhador={isTrabalhador}
            onVoltar={() => setEcra('trabalhadores')}
            onSolicitarLogin={abrirLogin}
            onAvaliarTrabalhador={avaliarTrabalhador}
            onNavigateHome={irParaHome}
            onNavigateTrabalhadores={() => irParaTrabalhadores()}
            onNavigateMeuPerfil={abrirMeuPerfil}
            onNavigateEntrar={() => abrirLogin()}
            onNavigateCadastro={abrirCadastro}
            onNavigateSobre={() => setEcra('sobre')}
            onNavigateAjuda={() => setEcra('ajuda')}
            onNavigateTermos={() => setEcra('termos')}
          />
        )}

        {ecra === 'trabalhadores' && (
          <TrabalhadoresScreen
            key={`trabalhadores-${refreshCatalogoKey}`}
            categoriaInicial={categoriaSelecionada}
            areas={areasNomes}
            areasDetalhe={areasDetalhe}
            token={token}
            user={usuario}
            userName={userName}
            isAuthenticated={isAuthenticated}
            isTrabalhador={isTrabalhador}
            onNavigateHome={irParaHome}
            onNavigateTrabalhadores={() => irParaTrabalhadores()}
            onNavigateMeuPerfil={abrirMeuPerfil}
            onNavigateEntrar={() => abrirLogin()}
            onNavigateCadastro={abrirCadastro}
            onNavigateSobre={() => setEcra('sobre')}
            onNavigateAjuda={() => setEcra('ajuda')}
            onNavigateTermos={() => setEcra('termos')}
            onSolicitarLogin={abrirLogin}
            onAbrirDetalhe={abrirDetalhe}
            onAvaliarTrabalhador={avaliarTrabalhador}
          />
        )}

        {ecra === 'home' && (
          <HomeScreen
            areas={areasDetalhe}
            anuncios={anunciosGlobais}
            user={usuario}
            userName={userName}
            isAuthenticated={isAuthenticated}
            isTrabalhador={isTrabalhador}
            onCategoriaSelecionada={(cat) => setCategoriaSelecionada(cat || 'Todas')}
            onAbrirTrabalhadores={irParaTrabalhadores}
            onAbrirCadastro={abrirCadastro}
            onAbrirLogin={() => abrirLogin()}
            onAbrirMeuPerfil={abrirMeuPerfil}
            onAbrirSobre={() => setEcra('sobre')}
            onAbrirAjuda={() => setEcra('ajuda')}
            onAbrirTermos={() => setEcra('termos')}
          />
        )}

        {ecra === 'sobre' && (
          <SobreNosScreen
            isAuthenticated={isAuthenticated}
            isTrabalhador={isTrabalhador}
            userName={userName}
            user={usuario}
            onVoltar={irParaHome}
            onNavigateHome={irParaHome}
            onNavigateTrabalhadores={() => irParaTrabalhadores()}
            onNavigateMeuPerfil={abrirMeuPerfil}
            onNavigateEntrar={() => abrirLogin()}
            onNavigateCadastro={abrirCadastro}
            onNavigateSobre={() => setEcra('sobre')}
            onNavigateAjuda={() => setEcra('ajuda')}
            onNavigateTermos={() => setEcra('termos')}
          />
        )}

        {ecra === 'ajuda' && (
          <AjudaSuporteScreen
            isAuthenticated={isAuthenticated}
            isTrabalhador={isTrabalhador}
            userName={userName}
            user={usuario}
            onVoltar={irParaHome}
            onNavigateHome={irParaHome}
            onNavigateTrabalhadores={() => irParaTrabalhadores()}
            onNavigateMeuPerfil={abrirMeuPerfil}
            onNavigateEntrar={() => abrirLogin()}
            onNavigateCadastro={abrirCadastro}
            onNavigateSobre={() => setEcra('sobre')}
            onNavigateAjuda={() => setEcra('ajuda')}
            onNavigateTermos={() => setEcra('termos')}
          />
        )}

        {ecra === 'termos' && (
          <TermosCondicoesScreen
            isAuthenticated={isAuthenticated}
            isTrabalhador={isTrabalhador}
            userName={userName}
            user={usuario}
            onVoltar={irParaHome}
            onNavigateHome={irParaHome}
            onNavigateTrabalhadores={() => irParaTrabalhadores()}
            onNavigateMeuPerfil={abrirMeuPerfil}
            onNavigateEntrar={() => abrirLogin()}
            onNavigateCadastro={abrirCadastro}
            onNavigateSobre={() => setEcra('sobre')}
            onNavigateAjuda={() => setEcra('ajuda')}
            onNavigateTermos={() => setEcra('termos')}
          />
        )}

        <AvaliarTrabalhadorModal
          visible={Boolean(trabalhadorParaAvaliar)}
          trabalhador={trabalhadorParaAvaliar}
          usuario={usuario}
          token={token}
          isAuthenticated={isAuthenticated}
          onClose={() => setTrabalhadorParaAvaliar(null)}
          onSolicitarLogin={abrirLogin}
          onAvaliacaoEnviada={handleAvaliacaoEnviada}
        />

        <AtualizacaoAppModal
          visible={Boolean(atualizacaoApp) && !trabalhadorParaAvaliar}
          obrigatoria={Boolean(atualizacaoApp?.obrigatoria)}
          versaoNome={atualizacaoApp?.versaoNome}
          titulo={atualizacaoApp?.titulo}
          mensagem={atualizacaoApp?.mensagem}
          apkUrl={atualizacaoApp?.apkUrl}
          onIgnorar={() => {
            if (!atualizacaoApp?.obrigatoria) {
              setAtualizacaoApp(null);
            }
          }}
          onConcluido={() => setAtualizacaoApp(null)}
        />
      </View>
    </SafeAreaProvider>
  );
}
