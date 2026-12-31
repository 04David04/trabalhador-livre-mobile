import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Linking,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NetInfo from '@react-native-community/netinfo';
import {
  Search,
  MapPin,
  Phone,
  MessageCircle,
  CheckCircle2,
  RotateCcw,
  X,
  Star,
  Clock,
  Lock,
  ChevronRight,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import AppHeader from '../components/AppHeader';
import * as apiModule from '../services/api';
import {
  guardarTrabalhadoresOffline,
  lerTrabalhadoresOffline,
} from '../services/offlineCache';

const CATEGORIAS_FALLBACK = [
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

function normalizarNumero(valor, codigoPais = '258') {
  const digitos = String(valor || '').replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.startsWith('258')) return digitos;
  const pais = String(codigoPais || '258').replace(/\D/g, '') || '258';
  return `${pais}${digitos}`;
}

function normalizarLista(payload) {
  const lista = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.trabalhadores)
        ? payload.trabalhadores
        : Array.isArray(payload?.profissionais)
          ? payload.profissionais
          : [];

  return lista.map((item, idx) => {
    const statusRaw = String(item.status ?? '').toLowerCase();
    const disponivel =
      item.disponivel !== undefined
        ? Boolean(item.disponivel)
        : statusRaw
          ? statusRaw.includes('dispon')
          : true;

    const domicilioRaw = item.domicilio;
    const domicilio =
      typeof domicilioRaw === 'boolean'
        ? domicilioRaw
        : String(domicilioRaw ?? '').toLowerCase() === 'sim';

    const telefoneLimpo = normalizarNumero(
      item.telefone ?? item.phone,
      item.paisContacto
    );
    const whatsappLimpo = normalizarNumero(
      item.whatsapp ?? item.telefone ?? item.phone,
      item.paisWhat ?? item.paisContacto
    );

    return {
      id: String(item.id ?? item._id ?? `trab-${idx}`),
      nome: String(item.nome ?? item.name ?? 'Trabalhador').trim(),
      area: String(item.area ?? item.profissao ?? item.categoria ?? 'Geral').trim(),
      bairro: String(item.bairro ?? item.localizacao ?? 'Quelimane').trim(),
      foto: item.foto || '',
      disponivel,
      domicilio,
      verificado: Boolean(item.verificado ?? item.verified ?? false),
      avaliacao: Number(item.avaliacao ?? item.rating ?? 0) || null,
      total_avaliacoes:
        Number(
          item.total_avaliacoes ??
            item.trabalhos_realizados ??
            item.reviews_count ??
            0
        ) || 0,
      telefone: telefoneLimpo,
      whatsapp: whatsappLimpo,
      resumo: String(
        item.resumo ?? item.trabalho ?? item.descricao ?? item.bio ?? ''
      ).trim(),
    };
  });
}

function formatarAvisoOffline(cache, semFetcher = false) {
  if (!cache?.items?.length) {
    return semFetcher
      ? 'Catálogo indisponível e sem dados guardados offline.'
      : 'Sem ligação ao servidor e sem dados guardados offline.';
  }
  const hora = cache.updatedAt
    ? new Date(cache.updatedAt).toLocaleTimeString('pt-PT', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';
  return hora
    ? `Sem ligação — a mostrar lista guardada às ${hora}.`
    : 'Sem ligação — a mostrar lista guardada.';
}

export default function TrabalhadoresScreen({
  categoriaInicial = 'Todas',
  areas = [],
  areasDetalhe = [],
  token = null,
  user = null,
  userName = '',
  isAuthenticated = false,
  isTrabalhador = false,
  onSolicitarLogin,
  onNavigateHome,
  onNavigateTrabalhadores,
  onNavigateMeuPerfil,
  onNavigateEntrar,
  onNavigateCadastro,
  onNavigateSobre,
  onNavigateAjuda,
  onNavigateTermos,
  onAbrirDetalhe,
  onAvaliarTrabalhador,
}) {
  const [categoria, setCategoria] = useState(
    categoriaInicial && categoriaInicial.trim() ? categoriaInicial.trim() : 'Todas'
  );
  const [busca, setBusca] = useState('');
  const [apenasDisponiveis, setApenasDisponiveis] = useState(false);
  const [trabalhadores, setTrabalhadores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [avisoRede, setAvisoRede] = useState('');

  useEffect(() => {
    if (categoriaInicial !== undefined) {
      setCategoria(
        categoriaInicial && categoriaInicial.trim() ? categoriaInicial.trim() : 'Todas'
      );
    }
  }, [categoriaInicial]);

  const listaCategorias = useMemo(() => {
    const base =
      Array.isArray(areas) && areas.length > 0
        ? areas.filter((c) => c && c !== 'Todas')
        : Array.isArray(areasDetalhe) && areasDetalhe.length > 0
          ? areasDetalhe.map((a) => a.nome).filter(Boolean)
          : CATEGORIAS_FALLBACK;

    return ['Todas', ...base];
  }, [areas, areasDetalhe]);

  const carregarTrabalhadores = useCallback(
    async (modoRefresh = false) => {
      if (modoRefresh) {
        setAtualizando(true);
      } else {
        setCarregando(true);
      }
      setAvisoRede('');

      try {
        const fetcher =
          apiModule.buscarTrabalhadores || apiModule.buscarProfissionais;

        if (typeof fetcher !== 'function') {
          const cached = await lerTrabalhadoresOffline();
          setTrabalhadores(cached?.items ?? []);
          setAvisoRede(formatarAvisoOffline(cached, true));
          return;
        }

        const dados = await fetcher(token);
        const normalizados = normalizarLista(dados);
        setTrabalhadores(normalizados);
        await guardarTrabalhadoresOffline(normalizados);
      } catch {
        const cached = await lerTrabalhadoresOffline();
        setTrabalhadores(cached?.items ?? []);
        setAvisoRede(formatarAvisoOffline(cached, false));
      } finally {
        setCarregando(false);
        setAtualizando(false);
      }
    },
    [token]
  );

  useEffect(() => {
    carregarTrabalhadores(false);
  }, [carregarTrabalhadores]);

  useEffect(() => {
    let estavaOffline = false;
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = Boolean(
        state.isConnected && state.isInternetReachable !== false
      );
      if (online && estavaOffline) {
        carregarTrabalhadores(true);
      }
      estavaOffline = !online;
    });
    return () => unsubscribe();
  }, [carregarTrabalhadores]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return trabalhadores.filter((t) => {
      const bateCategoria =
        categoria === 'Todas' ||
        t.area.toLowerCase().includes(categoria.toLowerCase());
      const bateDisponivel = !apenasDisponiveis || t.disponivel;
      const bateBusca =
        !q ||
        t.nome.toLowerCase().includes(q) ||
        t.area.toLowerCase().includes(q) ||
        t.bairro.toLowerCase().includes(q) ||
        t.resumo.toLowerCase().includes(q);

      return bateCategoria && bateDisponivel && bateBusca;
    });
  }, [trabalhadores, categoria, apenasDisponiveis, busca]);

  const limparFiltros = () => {
    setCategoria('Todas');
    setBusca('');
    setApenasDisponiveis(false);
  };

  const exigirSessao = (acao) => {
    if (isAuthenticated) return true;
    if (onSolicitarLogin) {
      onSolicitarLogin(acao);
    } else if (onNavigateEntrar) {
      onNavigateEntrar();
    } else {
      Alert.alert(
        'Inicie sessão',
        `É necessário ter uma conta ativa para ${acao}.`
      );
    }
    return false;
  };

  const abrirWhatsApp = async (trab) => {
    if (!exigirSessao('ver os contactos deste trabalhador')) return;
    if (!trab.whatsapp) {
      Alert.alert('Sem WhatsApp', 'Este trabalhador ainda não cadastrou WhatsApp.');
      return;
    }
    const msg = encodeURIComponent(
      `Olá ${trab.nome}, encontrei o seu contacto no Trabalhador Livre.`
    );
    try {
      await Linking.openURL(`https://wa.me/${trab.whatsapp}?text=${msg}`);
    } catch {
      Alert.alert('Erro', 'Não foi possível abrir o WhatsApp.');
    }
  };

  const abrirChamada = async (trab) => {
    if (!exigirSessao('ver os contactos deste trabalhador')) return;
    if (!trab.telefone) {
      Alert.alert('Sem telefone', 'Este trabalhador ainda não cadastrou número.');
      return;
    }
    try {
      await Linking.openURL(`tel:+${trab.telefone}`);
    } catch {
      Alert.alert('Erro', 'Não foi possível iniciar a chamada.');
    }
  };

  const renderCard = ({ item }) => {
    const iniciais = item.nome
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.92}
        onPress={() => onAbrirDetalhe && onAbrirDetalhe(item)}
      >
        <View style={styles.cardTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{iniciais || 'TL'}</Text>
          </View>

          <View style={styles.cardMeta}>
            <View style={styles.nameRow}>
              <Text style={styles.nome} numberOfLines={1}>
                {item.nome}
              </Text>
              {item.verificado && <CheckCircle2 size={15} color={colors.primary} />}
            </View>

            <View style={styles.subRow}>
              <Text style={styles.areaPill}>{item.area}</Text>
              <View style={styles.bairroRow}>
                <MapPin size={12} color={colors.textMuted} />
                <Text style={styles.bairroText}>{item.bairro}</Text>
              </View>
            </View>
          </View>

          <ChevronRight size={18} color={colors.textMuted} />
        </View>

        {item.resumo ? (
          <Text style={styles.resumo} numberOfLines={2}>
            {item.resumo}
          </Text>
        ) : null}

        <View style={styles.metaStrip}>
          <View style={styles.metaGroup}>
            <View
              style={[
                styles.statusBadge,
                item.disponivel ? styles.statusOn : styles.statusOff,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  item.disponivel ? styles.statusTextOn : styles.statusTextOff,
                ]}
              >
                {item.disponivel ? 'Disponível' : 'Ocupado'}
              </Text>
            </View>

            {item.avaliacao ? (
              <View style={styles.ratingRow}>
                <Star size={13} color={colors.accent} fill={colors.accent} />
                <Text style={styles.ratingText}>
                  {item.avaliacao.toFixed(1)}
                  {item.total_avaliacoes ? ` (${item.total_avaliacoes})` : ''}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.domicilioRow}>
            <Clock size={12} color={colors.textMuted} />
            <Text style={styles.domicilioText}>
              {item.domicilio ? 'Ao domicílio' : 'Sem domicílio'}
            </Text>
          </View>
        </View>

        {isAuthenticated ? (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.whatsappBtn}
              onPress={() => abrirWhatsApp(item)}
              activeOpacity={0.85}
            >
              <MessageCircle size={15} color="#FFFFFF" />
              <Text style={styles.whatsappText}>WhatsApp</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.callBtn}
              onPress={() => abrirChamada(item)}
              activeOpacity={0.85}
            >
              <Phone size={15} color={colors.text} />
              <Text style={styles.callText}>Ligar</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.lockedContactBtn}
            onPress={() => exigirSessao('ver os contactos deste trabalhador')}
            activeOpacity={0.85}
          >
            <Lock size={14} color={colors.text} />
            <Text style={styles.lockedContactText}>Ver contactos</Text>
          </TouchableOpacity>
        )}

        {onAvaliarTrabalhador ? (
          <TouchableOpacity
            style={styles.reviewBtn}
            onPress={() => onAvaliarTrabalhador(item)}
            activeOpacity={0.85}
          >
            <Text style={styles.reviewBtnText}>Avaliar</Text>
          </TouchableOpacity>
        ) : null}
      </TouchableOpacity>
    );
  };

  const temFiltroAtivo =
    categoria !== 'Todas' || busca.trim() !== '' || apenasDisponiveis;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader
        activeRoute="trabalhadores"
        isAuthenticated={isAuthenticated}
        isTrabalhador={isTrabalhador}
        userName={userName}
        user={user}
        onNavigateHome={onNavigateHome}
        onNavigateTrabalhadores={() => {
          limparFiltros();
          onNavigateTrabalhadores && onNavigateTrabalhadores();
        }}
        onNavigateMeuPerfil={onNavigateMeuPerfil}
        onNavigateEntrar={onNavigateEntrar}
        onNavigateCadastro={onNavigateCadastro}
        onNavigateSobre={onNavigateSobre || onNavigateHome}
        onNavigateAjuda={onNavigateAjuda}
        onNavigateTermos={onNavigateTermos}
      />

      <View style={styles.filterHeader}>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Search size={16} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              value={busca}
              onChangeText={setBusca}
              placeholder="Área, trabalhador, bairro..."
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
            />
            {busca !== '' && (
              <TouchableOpacity
                onPress={() => setBusca('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={15} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.availBtn,
              apenasDisponiveis && styles.availBtnActive,
            ]}
            onPress={() => setApenasDisponiveis((prev) => !prev)}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.availBtnText,
                apenasDisponiveis && styles.availBtnTextActive,
              ]}
            >
              Disp.
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.chipsLine}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {listaCategorias.map((cat) => {
              const ativo = categoria.toLowerCase() === cat.toLowerCase();
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, ativo && styles.chipActive]}
                  onPress={() => setCategoria(cat)}
                >
                  <Text style={[styles.chipText, ativo && styles.chipTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {temFiltroAtivo ? (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={limparFiltros}
              accessibilityLabel="Limpar filtros"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <RotateCcw size={14} color="#CBD5E1" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {avisoRede ? (
        <View style={styles.noticeBanner}>
          <Text style={styles.noticeText}>{avisoRede}</Text>
        </View>
      ) : null}

      {carregando ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>A carregar trabalhadores...</Text>
        </View>
      ) : (
        <FlatList
          data={filtrados}
          keyExtractor={(item) => item.id}
          renderItem={renderCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={() => carregarTrabalhadores(true)}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Nenhum trabalhador encontrado</Text>
              <Text style={styles.emptySub}>
                Tente alterar a área, o bairro ou remover o filtro de disponibilidade.
              </Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={limparFiltros}>
                <RotateCcw size={15} color="#FFFFFF" />
                <Text style={styles.emptyBtnText}>Mostrar todos</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0B172A' },
  filterHeader: {
    backgroundColor: '#0B172A',
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    gap: 8,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 10,
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 13, color: colors.text, paddingVertical: 7 },
  availBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  availBtnActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderColor: colors.accent,
  },
  availBtnText: { color: '#CBD5E1', fontSize: 12, fontWeight: '700' },
  availBtnTextActive: { color: '#FCD34D' },
  chipsLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chipsRow: { gap: 6, paddingRight: 6 },
  chip: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#334155',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: '#CBD5E1', fontSize: 11, fontWeight: '700' },
  chipTextActive: { color: '#FFFFFF' },
  clearBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeBanner: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
  },
  noticeText: { color: '#92400E', fontSize: 11, fontWeight: '600' },
  centerBox: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: { color: colors.textMuted, fontSize: 13 },
  listContent: {
    padding: 14,
    paddingBottom: 32,
    backgroundColor: colors.background,
    flexGrow: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    elevation: 2,
    gap: 9,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#0B172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FCD34D', fontWeight: '900', fontSize: 14 },
  cardMeta: { flex: 1, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  nome: { fontSize: 15, fontWeight: '800', color: colors.text, flexShrink: 1 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  areaPill: {
    backgroundColor: '#EFF6FF',
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  bairroRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  bairroText: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  resumo: { fontSize: 12.5, color: colors.textMuted, lineHeight: 17 },
  metaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 2,
  },
  metaGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 999 },
  statusOn: { backgroundColor: '#DCFCE7' },
  statusOff: { backgroundColor: '#FEE2E2' },
  statusText: { fontSize: 11, fontWeight: '800' },
  statusTextOn: { color: '#15803D' },
  statusTextOff: { color: '#B91C1C' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontSize: 12, fontWeight: '700', color: colors.text },
  domicilioRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  domicilioText: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  actionsRow: { flexDirection: 'row', gap: 8 },
  whatsappBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#16A34A',
    paddingVertical: 10,
    borderRadius: 11,
  },
  whatsappText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 11,
  },
  callText: { color: colors.text, fontWeight: '700', fontSize: 12.5 },
  lockedContactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    borderRadius: 11,
  },
  lockedContactText: { color: colors.text, fontWeight: '700', fontSize: 12.5 },
  reviewBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#0891B2',
  },
  reviewBtnText: { color: '#0891B2', fontWeight: '800', fontSize: 12.5 },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 9,
    marginTop: 10,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  emptySub: { fontSize: 12.5, color: colors.textMuted, textAlign: 'center' },
  emptyBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 11,
  },
  emptyBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 },
});
