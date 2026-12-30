import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HomeScreen from './src/screens/HomeScreen';
import TrabalhadoresScreen from './src/screens/TrabalhadoresScreen';
import DetalheTrabalhadorScreen from './src/screens/DetalheTrabalhadorScreen';
import LoginScreen from './src/screens/LoginScreen';
import CadastroClienteScreen from './src/screens/CadastroClienteScreen';
import MeuPerfilScreen from './src/screens/MeuPerfilScreen';
import RecuperarSenhaScreen from './src/screens/RecuperarSenhaScreen';
import AvaliarTrabalhadorModal from './src/components/AvaliarTrabalhadorModal';
import * as apiModule from './src/services/api';
import SobreNosScreen from './src/screens/SobreNosScreen';
import AjudaSuporteScreen from './src/screens/AjudaSuporteScreen';
import TermosCondicoesScreen from './src/screens/TermosCondicoesScreen';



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

export default function App() {
  // 'home' | 'trabalhadores' | 'detalhe' | 'login' | 'cadastro' | 'perfil' | 'recuperar'
  const [ecra, setEcra] = useState('home');
  const [ecraAnterior, setEcraAnterior] = useState('home');
  const [motivoBloqueio, setMotivoBloqueio] = useState('');

  const [areasDetalhe, setAreasDetalhe] = useState([]);
  const [areasNomes, setAreasNomes] = useState(AREAS_FALLBACK);

  const [categoriaSelecionada, setCategoriaSelecionada] = useState('Todas');
  const [trabalhadorSelecionado, setTrabalhadorSelecionado] = useState(null);
  const [trabalhadorParaAvaliar, setTrabalhadorParaAvaliar] = useState(null);
  const [refreshCatalogoKey, setRefreshCatalogoKey] = useState(0);

  const [usuario, setUsuario] = useState(null);
  const [token, setToken] = useState(null);
  const [lembrarSessao, setLembrarSessao] = useState(false);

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

  useEffect(() => {
    let ativo = true;

    async function carregarAreas() {
      if (typeof apiModule.buscarAreas !== 'function') return;
      try {
        const resposta = await apiModule.buscarAreas();
        const lista = Array.isArray(resposta)
          ? resposta
          : Array.isArray(resposta?.data)
            ? resposta.data
            : [];

        if (!ativo || lista.length === 0) return;

        const ordenadas = [...lista].sort((a, b) =>
          String(a?.nome || '').localeCompare(String(b?.nome || ''), 'pt')
        );
        setAreasDetalhe(ordenadas);
        setAreasNomes(ordenadas.map((a) => a.nome).filter(Boolean));
      } catch {
        // Mantém AREAS_FALLBACK em caso de falha de rede
      }
    }

    carregarAreas();
    return () => {
      ativo = false;
    };
  }, []);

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

    setUsuario(sessaoUsuario);
    setToken(sessaoToken);
    setLembrarSessao(Boolean(lembrar));
    setMotivoBloqueio('');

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

      return {
        ...merged,
        role: roleStr,
        pedido_promocao: ehTrab ? 'aprovado' : pedidoStr,
        pedido_promocao_obs:
          (extraido && extraido.pedido_promocao_obs) ??
          merged.pedido_promocao_obs ??
          '',
        isTrabalhador: ehTrab,
      };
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
    <SafeAreaProvider>
      <StatusBar style="light" />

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
          onAtualizarUsuario={handleAtualizarUsuario}
          onConverterTrabalhador={handleConverterTrabalhador}
          onAbrirMeuPerfil={abrirMeuPerfil}
          onAbrirLogin={() => abrirLogin()}
          onAbrirCadastro={abrirCadastro}
          onAbrirSobre={() => setEcra('sobre')}
          onAbrirAjuda={() => setEcra('ajuda')}
          onAbrirTermos={() => setEcra('termos')} 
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
    </SafeAreaProvider>
  );
}
