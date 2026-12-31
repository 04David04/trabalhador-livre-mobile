import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sanitizarErroUsuario } from '../utils/errorMessages';

import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  Star,
  Award,
  Eye,
  LogOut,
  Save,
  Briefcase,
  MapPin,
  Wrench,
  Home,
  Mail,
  Phone,
  User,
  Lock,
  ChevronDown,
  ChevronUp,
  MessageSquareQuote,
  Calendar,
  AlertCircle,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import AppHeader from '../components/AppHeader';
import * as apiModule from '../services/api';
import {
  guardarAvaliacoesOffline,
  lerAvaliacoesOffline,
} from '../services/offlineCache';

const PAISES = ['+258', '+27', '+265', '+255'];

const AREAS_PADRAO = [
  'Eletricista',
  'Pedreiro',
  'Encanador',
  'Técnico de Frio',
  'Informático (TI)',
  'Carpinteiro',
  'Pintor',
  'Outro',
];

function obterApiBase() {
  const raw =
    apiModule.API_URL ||
    process.env.EXPO_PUBLIC_API_URL ||
    'https://trabalhador-livre-api.onrender.com';
  return String(raw).replace(/\/+$/, '');
}

function extrairEntidadeUsuario(resposta) {
  if (!resposta || typeof resposta !== 'object') return null;
  if (Array.isArray(resposta.tecnicos)) return resposta.tecnicos[0] || null;
  return (
    resposta.profissional ||
    resposta.usuario ||
    resposta.user ||
    resposta.dados ||
    resposta.data?.profissional ||
    resposta.data?.usuario ||
    resposta.data ||
    resposta
  );
}

function normalizarPedidoPromocao(valor) {
  const s = String(valor || 'nenhum').trim().toLowerCase();
  if (['pendente', 'aprovado', 'rejeitado', 'nenhum'].includes(s)) {
    return s;
  }
  return 'nenhum';
}

function detectarRole(base, isTrabalhadorFlag) {
  const rolesArray = Array.isArray(base.roles)
    ? base.roles.map((r) => String(r).trim().toLowerCase())
    : [];

  const candidato = String(
    base.role ||
      base.tipo ||
      base.tipo_conta ||
      base.perfil ||
      base.nivel ||
      base.cargo ||
      ''
  )
    .trim()
    .toLowerCase();

  if (
    candidato === 'admin' ||
    rolesArray.includes('admin') ||
    Boolean(base.isAdmin) ||
    Boolean(base.is_admin)
  ) {
    return 'admin';
  }

  const pedidoPromocao = normalizarPedidoPromocao(base.pedido_promocao);
  const ehProf =
    ['profissional', 'worker', 'trabalhador', 'pro'].includes(candidato) ||
    rolesArray.some((r) =>
      ['profissional', 'worker', 'trabalhador', 'pro'].includes(r)
    ) ||
    pedidoPromocao === 'aprovado' ||
    Boolean(isTrabalhadorFlag) ||
    Boolean(base.isTrabalhador) ||
    Boolean(base.is_trabalhador);

  return ehProf ? 'profissional' : 'cliente';
}

function normalizarPerfil(usuario, isTrabalhadorFlag) {
  const base = extrairEntidadeUsuario(usuario) || {};
  const roleDetectado = detectarRole(base, isTrabalhadorFlag);
  const ehProf = roleDetectado === 'profissional' || roleDetectado === 'admin';
  const pedidoPromocao = normalizarPedidoPromocao(base.pedido_promocao);

  return {
    id: base.id ?? base._id ?? '',
    nome: base.nome || base.name || '',
    paisContacto: base.paisContacto || '+258',
    telefone: base.telefone || base.phone || '',
    email: base.email || '',
    foto: base.foto || '',
    role: roleDetectado,
    pedido_promocao: ehProf ? 'aprovado' : pedidoPromocao,
    pedido_promocao_obs: base.pedido_promocao_obs || '',
    status: base.status || (base.disponivel === false ? 'Ocupado' : 'Disponível'),
    profissao: base.profissao || base.area || 'Eletricista',
    outraAreaNome: base.outraAreaNome || '',
    paisWhat: base.paisWhat || '+258',
    whatsapp: base.whatsapp || '',
    localizacao: base.localizacao || base.bairro || 'Quelimane',
    trabalho: base.trabalho || base.resumo || '',
    domicilio:
      base.domicilio === false || base.domicilio === 'Não' ? 'Não' : 'Sim',
    avaliacao: Number(base.avaliacao ?? 0) || 0,
    trabalhos_realizados:
      Number(base.trabalhos_realizados ?? base.total_avaliacoes ?? 0) || 0,
    visualizacoes: Number(base.visualizacoes ?? 0) || 0,
    verificado: Boolean(base.verificado),
    senhaAtual: '',
    senha: '',
    confirmarSenha: '',
  };
}

function estiloClassificacao(classificacao) {
  switch (classificacao) {
    case 'Bom':
      return { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' };
    case 'Normal':
      return { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' };
    case 'Péssimo':
      return { bg: '#FFF1F2', text: '#BE123C', border: '#FECDD3' };
    default:
      return { bg: '#F8FAFC', text: '#334155', border: '#E2E8F0' };
  }
}

export default function MeuPerfilScreen({
  usuario,
  userName = '',
  token = null,
  isAuthenticated = false,
  isTrabalhador = false,
  areas = AREAS_PADRAO,
  onVoltar,
  onLogout,
  onAtualizarUsuario,
  onConverterTrabalhador,
  onNavigateHome,
  onNavigateTrabalhadores,
  onNavigateMeuPerfil,
  onNavigateEntrar,
  onNavigateCadastro,
  onNavigateSobre,
  onNavigateAjuda,
  onNavigateTermos,
}) {
  const scrollRef = useRef(null);
  const perfilInicialRef = useRef({});
  const camposAlteradosRef = useRef(new Set());
  const ultimoIdRef = useRef(usuario?.id ?? usuario?._id ?? '');

  const listaAreas = useMemo(() => {
    if (!Array.isArray(areas) || areas.length === 0) return AREAS_PADRAO;
    return areas
      .map((a) => (typeof a === 'string' ? a : a?.nome))
      .filter(Boolean);
  }, [areas]);

  const [profileData, setProfileData] = useState(() =>
    normalizarPerfil(usuario, isTrabalhador)
  );
  const [fotoLocal, setFotoLocal] = useState(null);
  const [mostrarSenhaBox, setMostrarSenhaBox] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [solicitandoPromocao, setSolicitandoPromocao] = useState(false);
  const [mensagem, setMensagem] = useState({ tipo: '', texto: '' });

  const [avaliacoes, setAvaliacoes] = useState([]);
  const [carregandoAvaliacoes, setCarregandoAvaliacoes] = useState(false);

  useEffect(() => {
    if (!usuario) return;
    const prox = normalizarPerfil(usuario, isTrabalhador);
    const mudouConta = String(ultimoIdRef.current) !== String(prox.id);
    ultimoIdRef.current = prox.id;

    perfilInicialRef.current = prox;
    camposAlteradosRef.current = new Set();
    if (mudouConta) {
      setFotoLocal(null);
    }

    setProfileData({
      ...prox,
      senhaAtual: '',
      senha: '',
      confirmarSenha: '',
    });
  }, [usuario, isTrabalhador]);

  useEffect(() => {
    if (mensagem.texto) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
  }, [mensagem]);

  const pedidoStatus = normalizarPedidoPromocao(profileData.pedido_promocao);
  const roleAtual = String(profileData.role || 'cliente').toLowerCase();
  const ehAdmin = roleAtual === 'admin';
  const ehProfissional =
    ehAdmin ||
    ['profissional', 'worker', 'trabalhador', 'pro'].includes(roleAtual) ||
    pedidoStatus === 'aprovado' ||
    Boolean(isTrabalhador);

  const nomeHeader = String(
    userName || profileData.nome || usuario?.nome || ''
  ).trim();
  const autenticadoHeader = Boolean(
    isAuthenticated || usuario || profileData.id
  );

  const headerProps = {
    activeRoute: 'perfil',
    isAuthenticated: autenticadoHeader,
    isTrabalhador: ehProfissional,
    userName: nomeHeader,
    user: usuario || profileData,
    onNavigateHome: onNavigateHome || onVoltar,
    onNavigateTrabalhadores: onNavigateTrabalhadores,
    onNavigateMeuPerfil:
      onNavigateMeuPerfil ||
      (() => scrollRef.current?.scrollTo({ y: 0, animated: true })),
    onNavigateEntrar: onNavigateEntrar,
    onNavigateCadastro: onNavigateCadastro,
    onNavigateSobre: onNavigateSobre,
    onNavigateAjuda: onNavigateAjuda,
    onNavigateTermos: onNavigateTermos,
  };

  const carregarAvaliacoes = useCallback(async () => {
    if (!profileData.id || !ehProfissional) {
      setAvaliacoes([]);
      return;
    }

    setCarregandoAvaliacoes(true);
    try {
      const fetcher =
        apiModule.buscarAvaliacoesProfissional || apiModule.buscarAvaliacoes;
      if (typeof fetcher === 'function') {
        const dados = await fetcher(profileData.id, token);
        const lista = Array.isArray(dados)
          ? dados
          : Array.isArray(dados?.data)
            ? dados.data
            : [];
        setAvaliacoes(lista);
        await guardarAvaliacoesOffline(profileData.id, lista);
        return;
      }

      const apiBase = obterApiBase();
      const res = await fetch(
        `${apiBase}/api/profissionais/${profileData.id}/avaliacoes`,
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );
      if (!res.ok) {
        const cached = await lerAvaliacoesOffline(profileData.id);
        setAvaliacoes(cached?.items ?? []);
        return;
      }
      const dados = await res.json();
      const lista = Array.isArray(dados) ? dados : dados?.data || [];
      setAvaliacoes(lista);
      await guardarAvaliacoesOffline(profileData.id, lista);
    } catch {
      const cached = await lerAvaliacoesOffline(profileData.id);
      setAvaliacoes(cached?.items ?? []);
    } finally {
      setCarregandoAvaliacoes(false);
    }
  }, [profileData.id, ehProfissional, token]);

  useEffect(() => {
    carregarAvaliacoes();
  }, [carregarAvaliacoes]);

  const mediaGeral = useMemo(() => {
    if (!avaliacoes.length) return '0.0';
    const soma = avaliacoes.reduce(
      (acc, item) => acc + (Number(item?.ponto) || 0),
      0
    );
    return (soma / avaliacoes.length).toFixed(1);
  }, [avaliacoes]);

  const senhasDiferentes = Boolean(
    profileData.senha &&
      profileData.confirmarSenha &&
      profileData.senha !== profileData.confirmarSenha
  );

  const setCampo = (campo, valor) => {
    camposAlteradosRef.current.add(campo);
    setProfileData((prev) => ({ ...prev, [campo]: valor }));
  };

  const escolherFoto = async () => {
    try {
      const picker = await import('expo-image-picker');
      const perm = await picker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Permissão necessária',
          'Permita o acesso à galeria para escolher foto.'
        );
        return;
      }
      const res = await picker.launchImageLibraryAsync({
        mediaTypes: picker.MediaTypeOptions?.Images ?? ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.75,
      });
      const asset = !res.canceled ? res.assets?.[0] : null;
      if (asset?.uri) {
        setFotoLocal(asset);
        setCampo('foto', asset.uri);
      }
    } catch {
      Alert.alert(
        'Galeria indisponível',
        'Instale o expo-image-picker para selecionar fotos diretamente do telemóvel.'
      );
    }
  };

  const handleGuardar = async () => {
    setMensagem({ tipo: '', texto: '' });

    const nomeLimpo = String(profileData.nome || '').trim();
    const senhaNova = String(profileData.senha || '');
    const confirmarSenhaNova = String(profileData.confirmarSenha || '');
    const senhaAtualTexto = String(profileData.senhaAtual || '');

    const alterarSenha = Boolean(senhaNova.trim() || confirmarSenhaNova.trim());

    if (!nomeLimpo) {
      setMensagem({ tipo: 'erro', texto: 'O nome completo é obrigatório.' });
      return;
    }

    if (alterarSenha) {
      if (!senhaAtualTexto.trim()) {
        setMensagem({
          tipo: 'erro',
          texto: 'Digite a senha antiga para alterar a senha.',
        });
        return;
      }
      if (senhaNova.length < 6) {
        setMensagem({
          tipo: 'erro',
          texto: 'A senha nova deve ter pelo menos 6 caracteres.',
        });
        return;
      }
      if (senhaNova !== confirmarSenhaNova) {
        setMensagem({
          tipo: 'erro',
          texto: 'A nova senha e a confirmação não coincidem.',
        });
        return;
      }
    }

    const alterados = camposAlteradosRef.current;
    const areaFinal =
      profileData.profissao === 'Outro' &&
      String(profileData.outraAreaNome || '').trim()
        ? String(profileData.outraAreaNome).trim()
        : profileData.profissao;

    const payload = { id: profileData.id };

    const camposConta = ['nome', 'telefone', 'paisContacto', 'email'];
    for (const campo of camposConta) {
      if (alterados.has(campo) || campo === 'nome') {
        payload[campo] = campo === 'nome' ? nomeLimpo : profileData[campo];
      }
    }

    if (ehProfissional) {
      const camposPro = [
        'status',
        'profissao',
        'whatsapp',
        'paisWhat',
        'localizacao',
        'trabalho',
        'domicilio',
      ];
      for (const campo of camposPro) {
        if (
          alterados.has(campo) ||
          (campo === 'profissao' && alterados.has('outraAreaNome'))
        ) {
          payload[campo] =
            campo === 'profissao' ? areaFinal : profileData[campo];
        }
      }
    }

    if (alterarSenha) {
      payload.senhaAtual = senhaAtualTexto;
      payload.senha = senhaNova;
      payload.confirmarSenha = confirmarSenhaNova;
    }

    setCarregando(true);
    try {
      let atualizado = { ...profileData, ...payload, nome: nomeLimpo };

      if (profileData.id) {
        const updateFn =
          apiModule.atualizarPerfil || apiModule.atualizarProfissional;

        if (typeof updateFn === 'function') {
          const payloadComFoto = fotoLocal?.uri
            ? { ...payload, foto: fotoLocal.uri, fotoAsset: fotoLocal }
            : payload;

          const res = await updateFn(profileData.id, payloadComFoto, token);
          atualizado = normalizarPerfil(
            extrairEntidadeUsuario(res) || atualizado,
            ehProfissional
          );
        }
      }

      perfilInicialRef.current = atualizado;
      camposAlteradosRef.current = new Set();
      setFotoLocal(null);
      setProfileData({
        ...atualizado,
        senhaAtual: '',
        senha: '',
        confirmarSenha: '',
      });
      setMostrarSenhaBox(false);
      onAtualizarUsuario?.(atualizado);
      setMensagem({ tipo: 'sucesso', texto: 'Perfil atualizado com sucesso!' });
    } catch (e) {
      if (__DEV__) {
        console.warn('[PERFIL GUARDAR ERR]', e);
      }
      setMensagem({
        tipo: 'erro',
        texto: sanitizarErroUsuario(
          e,
          'Não foi possível atualizar o perfil. Tente novamente.'
        ),
      });
    } finally {
      setCarregando(false);
    }
  };

  const handleSolicitarPromocao = async () => {
    if (pedidoStatus === 'pendente' || ehProfissional) return;
    setMensagem({ tipo: '', texto: '' });
    setSolicitandoPromocao(true);

    try {
      const dadosPedido = {
        profissao:
          profileData.profissao === 'Outro' &&
          String(profileData.outraAreaNome || '').trim()
            ? String(profileData.outraAreaNome).trim()
            : profileData.profissao || 'Eletricista',
        localizacao: profileData.localizacao || 'Quelimane',
        whatsapp: profileData.whatsapp || profileData.telefone || '',
        paisWhat: profileData.paisWhat || profileData.paisContacto || '+258',
        trabalho: profileData.trabalho || '',
        domicilio: profileData.domicilio || 'Sim',
      };

      let atualizado = {
        ...profileData,
        ...dadosPedido,
        pedido_promocao: 'pendente',
        pedido_promocao_obs: '',
      };

      if (typeof onConverterTrabalhador === 'function') {
        await onConverterTrabalhador(dadosPedido);
      } else if (profileData.id) {
        const solicitarFn =
          apiModule.solicitarPromocaoProfissional ||
          apiModule.tornarProfissional;
        if (typeof solicitarFn !== 'function') {
          throw new Error('Função de solicitação de promoção indisponível.');
        }
        const res = await solicitarFn(profileData.id, dadosPedido, token);
        atualizado = normalizarPerfil(
          extrairEntidadeUsuario(res) || atualizado,
          false
        );
      }

      perfilInicialRef.current = atualizado;
      setProfileData(atualizado);
      onAtualizarUsuario?.(atualizado);
      setMensagem({
        tipo: 'sucesso',
        texto:
          'Pedido de promoção enviado! Aguarda aprovação do administrador.',
      });
    } catch (e) {
      if (__DEV__) {
        console.warn('[PERFIL PROMOCAO ERR]', e);
      }
      setMensagem({
        tipo: 'erro',
        texto: sanitizarErroUsuario(
          e,
          'Não foi possível enviar o pedido de promoção. Tente novamente.'
        ),
      });
    } finally {
      setSolicitandoPromocao(false);
    }
  };

  if (!usuario && !profileData.id) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <AppHeader {...headerProps} />
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Carregando dados da conta...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const iniciais = (profileData.nome || 'TL')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader {...headerProps} />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contextBar}>
          {onVoltar ? (
            <TouchableOpacity
              style={styles.backRow}
              onPress={onVoltar}
              activeOpacity={0.8}
            >
              <ArrowLeft size={16} color={colors.primary} />
              <Text style={styles.backText}>Voltar</Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}

          {onLogout ? (
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={onLogout}
              activeOpacity={0.85}
            >
              <LogOut size={15} color="#BE123C" />
              <Text style={styles.logoutText}>Sair</Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}
        </View>

        <Text style={styles.contextTitle} numberOfLines={1}>
          {ehAdmin
            ? 'Meu Perfil (Admin)'
            : ehProfissional
              ? 'Perfil de Trabalhador'
              : 'Meu Perfil'}
        </Text>

        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <TouchableOpacity
              style={styles.avatarWrap}
              onPress={escolherFoto}
              activeOpacity={0.85}
            >
              {profileData.foto ? (
                <Image
                  source={{ uri: profileData.foto }}
                  style={styles.avatarImg}
                />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarText}>{iniciais}</Text>
                </View>
              )}
              <View style={styles.cameraBadge}>
                <Camera size={13} color="#FFFFFF" />
              </View>
            </TouchableOpacity>

            <View style={styles.heroMeta}>
              <View style={styles.nameRow}>
                <Text style={styles.nome} numberOfLines={1}>
                  {profileData.nome || 'Utilizador'}
                </Text>
                {profileData.verificado && (
                  <CheckCircle2 size={16} color={colors.primary} />
                )}
              </View>
              <Text style={styles.subRole}>
                {ehAdmin
                  ? 'Administrador • Quelimane'
                  : ehProfissional
                    ? `${profileData.profissao} • Quelimane`
                    : 'Conta de cliente • Quelimane'}
              </Text>
            </View>
          </View>

          {ehProfissional && (
            <View style={styles.statusStrip}>
              <Text style={styles.statusLabel}>Disponibilidade:</Text>
              <TouchableOpacity
                style={[
                  styles.statusToggle,
                  profileData.status === 'Disponível'
                    ? styles.statusAvail
                    : styles.statusBusy,
                ]}
                onPress={() =>
                  setCampo(
                    'status',
                    profileData.status === 'Disponível'
                      ? 'Ocupado'
                      : 'Disponível'
                  )
                }
              >
                <Clock size={14} color="#FFFFFF" />
                <Text style={styles.statusToggleText}>
                  {profileData.status}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Star size={17} color="#D97706" />
            <Text style={styles.kpiLabel}>Avaliação</Text>
            <Text style={styles.kpiValue}>
              {profileData.avaliacao
                ? `${profileData.avaliacao.toFixed(1)} / 5`
                : mediaGeral}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Award size={17} color={colors.primary} />
            <Text style={styles.kpiLabel}>Trabalhos</Text>
            <Text style={styles.kpiValue}>
              {profileData.trabalhos_realizados}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Eye size={17} color="#4F46E5" />
            <Text style={styles.kpiLabel}>Visitas</Text>
            <Text style={styles.kpiValue}>{profileData.visualizacoes}</Text>
          </View>
          <View style={styles.kpiCard}>
            <CheckCircle2
              size={17}
              color={profileData.verificado ? '#16A34A' : colors.textMuted}
            />
            <Text style={styles.kpiLabel}>Verificação</Text>
            <Text style={styles.kpiValue}>
              {profileData.verificado ? 'Verificado' : 'Pendente'}
            </Text>
          </View>
        </View>

        {mensagem.texto ? (
          <View
            style={[
              styles.alertBox,
              mensagem.tipo === 'sucesso'
                ? styles.alertSuccess
                : styles.alertError,
            ]}
          >
            <Text
              style={[
                styles.alertText,
                mensagem.tipo === 'sucesso'
                  ? styles.alertSuccessText
                  : styles.alertErrorText,
              ]}
            >
              {mensagem.texto}
            </Text>
          </View>
        ) : null}

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Dados básicos da conta</Text>

          <Text style={styles.label}>Nome Completo</Text>
          <View style={styles.inputBox}>
            <User size={17} color={colors.textMuted} />
            <TextInput
              style={styles.input}
              value={profileData.nome}
              onChangeText={(v) => setCampo('nome', v)}
              placeholder="Seu nome completo"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <Text style={styles.label}>Telefone</Text>
          <View style={styles.paisRow}>
            {PAISES.map((code) => {
              const ativo = profileData.paisContacto === code;
              return (
                <TouchableOpacity
                  key={code}
                  style={[styles.paisChip, ativo && styles.paisChipActive]}
                  onPress={() => setCampo('paisContacto', code)}
                >
                  <Text
                    style={[styles.paisText, ativo && styles.paisTextActive]}
                  >
                    {code}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.inputBox}>
            <Phone size={17} color={colors.textMuted} />
            <TextInput
              style={styles.input}
              value={profileData.telefone}
              onChangeText={(v) => setCampo('telefone', v)}
              placeholder="84xxxxxxx"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
            />
          </View>

          <Text style={styles.label}>E-mail</Text>
          <View style={styles.inputBox}>
            <Mail size={17} color={colors.textMuted} />
            <TextInput
              style={styles.input}
              value={profileData.email}
              onChangeText={(v) => setCampo('email', v)}
              placeholder="seuemail@dominio.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <TouchableOpacity
            style={styles.collapseHeader}
            onPress={() => setMostrarSenhaBox((prev) => !prev)}
            activeOpacity={0.8}
          >
            <View style={styles.collapseLeft}>
              <Lock size={16} color={colors.text} />
              <Text style={styles.collapseTitle}>Alterar senha</Text>
            </View>
            {mostrarSenhaBox ? (
              <ChevronUp size={18} color={colors.textMuted} />
            ) : (
              <ChevronDown size={18} color={colors.textMuted} />
            )}
          </TouchableOpacity>

          {mostrarSenhaBox && (
            <View style={styles.passwordBox}>
              <TextInput
                style={styles.plainInput}
                value={profileData.senhaAtual}
                onChangeText={(v) => setCampo('senhaAtual', v)}
                placeholder="Senha antiga"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
              />
              <TextInput
                style={styles.plainInput}
                value={profileData.senha}
                onChangeText={(v) => setCampo('senha', v)}
                placeholder="Senha nova (mín. 6 caracteres)"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
              />
              <TextInput
                style={[
                  styles.plainInput,
                  senhasDiferentes && styles.inputErrorBorder,
                ]}
                value={profileData.confirmarSenha}
                onChangeText={(v) => setCampo('confirmarSenha', v)}
                placeholder="Confirmar senha nova"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
              />
              {senhasDiferentes && (
                <Text style={styles.errorInline}>As senhas não coincidem.</Text>
              )}
            </View>
          )}
        </View>

        {ehProfissional ? (
          <View style={[styles.sectionCard, styles.proCard]}>
            <Text style={styles.sectionTitle}>Dados do trabalhador</Text>

            <Text style={styles.label}>Área principal</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.areaChips}
            >
              {listaAreas.map((area) => {
                const ativa = profileData.profissao === area;
                return (
                  <TouchableOpacity
                    key={area}
                    style={[styles.areaChip, ativa && styles.areaChipActive]}
                    onPress={() => setCampo('profissao', area)}
                  >
                    <Text
                      style={[
                        styles.areaChipText,
                        ativa && styles.areaChipTextActive,
                      ]}
                    >
                      {area}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {profileData.profissao === 'Outro' && (
              <View style={styles.inputBox}>
                <Briefcase size={17} color={colors.textMuted} />
                <TextInput
                  style={styles.input}
                  value={profileData.outraAreaNome}
                  onChangeText={(v) => setCampo('outraAreaNome', v)}
                  placeholder="Especifique a sua área"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
            )}

            <Text style={styles.label}>WhatsApp (opcional)</Text>
            <View style={styles.inputBox}>
              <Phone size={17} color={colors.textMuted} />
              <TextInput
                style={styles.input}
                value={profileData.whatsapp}
                onChangeText={(v) => setCampo('whatsapp', v)}
                placeholder="84xxxxxxx"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
              />
            </View>

            <Text style={styles.label}>Localização (Bairro, Cidade)</Text>
            <View style={styles.inputBox}>
              <MapPin size={17} color={colors.textMuted} />
              <TextInput
                style={styles.input}
                value={profileData.localizacao}
                onChangeText={(v) => setCampo('localizacao', v)}
                placeholder="Ex: Coalane, Quelimane"
                placeholderTextColor={colors.textMuted}
              />
            </View>

            <Text style={styles.label}>Serviços que realiza</Text>
            <View style={styles.inputBox}>
              <Wrench size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.input, styles.multiline]}
                value={profileData.trabalho}
                onChangeText={(v) => setCampo('trabalho', v)}
                placeholder="Descreva os serviços prestados..."
                placeholderTextColor={colors.textMuted}
                multiline
              />
            </View>

            <Text style={styles.label}>Atende ao domicílio?</Text>
            <View style={styles.domicilioRow}>
              {['Sim', 'Não'].map((opcao) => {
                const ativa = profileData.domicilio === opcao;
                return (
                  <TouchableOpacity
                    key={opcao}
                    style={[
                      styles.domicilioBtn,
                      ativa && styles.domicilioBtnActive,
                    ]}
                    onPress={() => setCampo('domicilio', opcao)}
                  >
                    <Home
                      size={15}
                      color={ativa ? colors.primary : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.domicilioText,
                        ativa && styles.domicilioTextActive,
                      ]}
                    >
                      {opcao === 'Sim' ? 'Sim, ao domicílio' : 'Apenas oficina'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.upgradeCard}>
            <Text style={styles.upgradeTitle}>
              Quer prestar serviços em Quelimane?
            </Text>
            <Text style={styles.upgradeSub}>
              A promoção para trabalhador é avaliada e aprovada pelo
              administrador.
            </Text>

            {pedidoStatus === 'pendente' ? (
              <View style={styles.pendingBox}>
                <Clock size={16} color="#B45309" />
                <Text style={styles.pendingText}>
                  Pedido em análise pelo administrador.
                </Text>
              </View>
            ) : (
              <>
                {pedidoStatus === 'rejeitado' && (
                  <View style={styles.rejectedBox}>
                    <AlertCircle size={16} color="#BE123C" />
                    <Text style={styles.rejectedText}>
                      {profileData.pedido_promocao_obs
                        ? `Pedido rejeitado: ${profileData.pedido_promocao_obs}`
                        : 'O seu pedido anterior foi rejeitado. Pode enviar um novo pedido.'}
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={[
                    styles.upgradeBtn,
                    solicitandoPromocao && styles.btnDisabled,
                  ]}
                  onPress={handleSolicitarPromocao}
                  disabled={carregando || solicitandoPromocao}
                  activeOpacity={0.86}
                >
                  {solicitandoPromocao ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Briefcase size={17} color="#FFFFFF" />
                      <Text style={styles.upgradeBtnText}>
                        {pedidoStatus === 'rejeitado'
                          ? 'Reenviar Pedido de Trabalhador'
                          : 'Solicitar ser Trabalhador'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        <TouchableOpacity
          style={[styles.saveBtn, carregando && styles.btnDisabled]}
          onPress={handleGuardar}
          disabled={carregando}
          activeOpacity={0.86}
        >
          {carregando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Save size={18} color="#FFFFFF" />
              <Text style={styles.saveBtnText}>
                Guardar Alterações do Perfil
              </Text>
            </>
          )}
        </TouchableOpacity>

        {ehProfissional && (
          <View style={styles.sectionCard}>
            <View style={styles.reviewsHeader}>
              <View style={styles.reviewsLeft}>
                <Star size={18} color="#F59E0B" fill="#F59E0B" />
                <View>
                  <Text style={styles.sectionTitle}>Minhas Avaliações</Text>
                  <Text style={styles.reviewsSub}>
                    {avaliacoes.length} opiniões de clientes
                  </Text>
                </View>
              </View>
              <View style={styles.reviewsRight}>
                <Text style={styles.mediaValue}>{mediaGeral}</Text>
                <Text style={styles.mediaLabel}>Média</Text>
              </View>
            </View>

            {carregandoAvaliacoes ? (
              <Text style={styles.mutedCenter}>A carregar avaliações...</Text>
            ) : avaliacoes.length === 0 ? (
              <View style={styles.emptyReviews}>
                <MessageSquareQuote size={24} color="#94A3B8" />
                <Text style={styles.emptyReviewsTitle}>Sem avaliações ainda</Text>
                <Text style={styles.emptyReviewsSub}>
                  As opiniões dos clientes aparecerão aqui.
                </Text>
              </View>
            ) : (
              <View style={styles.reviewsList}>
                {avaliacoes.map((item, idx) => {
                  const est = estiloClassificacao(item?.classificacao);
                  const autor = item?.nome || item?.contacto || 'Anónimo';
                  const pontos = Number(item?.ponto);
                  const pontosFmt = Number.isFinite(pontos)
                    ? ` [${pontos > 0 ? `+${pontos}` : pontos}]`
                    : '';
                  return (
                    <View
                      key={String(item?.id ?? `av-${idx}`)}
                      style={styles.reviewCard}
                    >
                      <View style={styles.reviewTop}>
                        <Text style={styles.reviewAuthor}>{autor}</Text>
                        <View
                          style={[
                            styles.reviewBadge,
                            {
                              backgroundColor: est.bg,
                              borderColor: est.border,
                            },
                          ]}
                        >
                          <Text
                            style={[styles.reviewBadgeText, { color: est.text }]}
                          >
                            {(item?.classificacao || 'Avaliação') + pontosFmt}
                          </Text>
                        </View>
                      </View>
                      {item?.comentario ? (
                        <Text style={styles.reviewComment}>
                          “{item.comentario}”
                        </Text>
                      ) : null}
                      {item?.created_at ? (
                        <View style={styles.reviewDate}>
                          <Calendar size={11} color={colors.textMuted} />
                          <Text style={styles.reviewDateText}>
                            {new Date(item.created_at).toLocaleDateString(
                              'pt-PT'
                            )}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0B172A' },
  contextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 2,
  },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  backText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  contextTitle: {
    textAlign: 'center',
    color: colors.text,
    fontWeight: '800',
    fontSize: 15,
    marginTop: 2,
    marginBottom: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  logoutText: { color: '#BE123C', fontWeight: '700', fontSize: 12 },
  loadingBox: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: { color: colors.textMuted, fontSize: 13.5, fontWeight: '600' },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, gap: 12, paddingBottom: 34 },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarWrap: { position: 'relative' },
  avatarImg: { width: 60, height: 60, borderRadius: 18 },
  avatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#0B172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FCD34D', fontWeight: '900', fontSize: 20 },
  cameraBadge: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    backgroundColor: colors.primary,
    padding: 5,
    borderRadius: 10,
  },
  heroMeta: { flex: 1, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  nome: { fontSize: 17, fontWeight: '900', color: colors.text, flexShrink: 1 },
  subRole: { fontSize: 12.5, color: colors.textMuted, fontWeight: '600' },
  statusStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusLabel: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  statusToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusAvail: { backgroundColor: '#10B981' },
  statusBusy: { backgroundColor: '#F59E0B' },
  statusToggleText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiCard: {
    width: '48.7%',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 3,
  },
  kpiLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  kpiValue: { fontSize: 14.5, fontWeight: '900', color: colors.text },
  alertBox: { borderRadius: 14, padding: 12, borderWidth: 1 },
  alertSuccess: { backgroundColor: '#D1FAE5', borderColor: '#6EE7B7' },
  alertError: { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' },
  alertText: { fontSize: 12.5, fontWeight: '700', textAlign: 'center' },
  alertSuccessText: { color: '#065F46' },
  alertErrorText: { color: '#991B1B' },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 9,
  },
  proCard: { backgroundColor: '#F8FAFF', borderColor: '#DBEAFE' },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: colors.text },
  label: { fontSize: 12, fontWeight: '700', color: colors.text, marginTop: 2 },
  paisRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  paisChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  paisChipActive: { backgroundColor: '#0B172A', borderColor: '#0B172A' },
  paisText: { fontSize: 11.5, fontWeight: '700', color: colors.text },
  paisTextActive: { color: '#FFFFFF' },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 11,
  },
  input: { flex: 1, fontSize: 13.5, color: colors.text, paddingVertical: 10 },
  multiline: { minHeight: 68, textAlignVertical: 'top' },
  collapseHeader: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  collapseLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  collapseTitle: { fontSize: 13, fontWeight: '800', color: colors.text },
  passwordBox: { gap: 8 },
  plainInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: colors.text,
  },
  inputErrorBorder: { borderColor: '#FB7185' },
  errorInline: { fontSize: 11.5, color: '#BE123C', fontWeight: '700' },
  areaChips: { gap: 6, paddingVertical: 2 },
  areaChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  areaChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  areaChipText: { fontSize: 12, fontWeight: '700', color: colors.text },
  areaChipTextActive: { color: '#FFFFFF' },
  domicilioRow: { flexDirection: 'row', gap: 8 },
  domicilioBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  domicilioBtnActive: {
    backgroundColor: '#EFF6FF',
    borderColor: colors.primary,
  },
  domicilioText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  domicilioTextActive: { color: colors.primary },
  upgradeCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 8,
  },
  upgradeTitle: { fontSize: 15, fontWeight: '900', color: colors.text },
  upgradeSub: { fontSize: 12.5, color: colors.textMuted, lineHeight: 18 },
  pendingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  pendingText: {
    color: '#92400E',
    fontSize: 12.5,
    fontWeight: '800',
    flex: 1,
  },
  rejectedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFE4E6',
    borderColor: '#FDA4AF',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  rejectedText: {
    color: '#9F1239',
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
  },
  upgradeBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#16A34A',
    paddingVertical: 12,
    borderRadius: 12,
  },
  upgradeBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  btnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  reviewsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  reviewsLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reviewsSub: { fontSize: 11.5, color: colors.textMuted },
  reviewsRight: { alignItems: 'flex-end' },
  mediaValue: { fontSize: 18, fontWeight: '900', color: colors.text },
  mediaLabel: { fontSize: 10, color: colors.textMuted, textTransform: 'uppercase' },
  mutedCenter: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 12.5,
    paddingVertical: 12,
  },
  emptyReviews: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 18,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
  },
  emptyReviewsTitle: { fontSize: 13, fontWeight: '800', color: colors.text },
  emptyReviewsSub: { fontSize: 11.5, color: colors.textMuted },
  reviewsList: { gap: 8 },
  reviewCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  reviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewAuthor: { fontSize: 12.5, fontWeight: '800', color: colors.text, flex: 1 },
  reviewBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  reviewBadgeText: { fontSize: 10.5, fontWeight: '800' },
  reviewComment: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic' },
  reviewDate: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  reviewDateText: { fontSize: 10.5, color: colors.textMuted },
});
