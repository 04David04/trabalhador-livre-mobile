import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  MapPin,
  CheckCircle2,
  Star,
  Clock,
  Briefcase,
  Phone,
  MessageCircle,
  Lock,
  Award,
  Calendar,
  MessageSquareQuote,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import AppHeader from '../components/AppHeader';
import * as apiModule from '../services/api';
import {
  guardarDetalheTrabalhadorOffline,
  guardarAvaliacoesOffline,
  lerAvaliacoesOffline,
} from '../services/offlineCache';

const MENSAGEM_LOGIN_AVALIACAO =
  'deve iniciar sessão para submeter avaliação do trabalhador';

function obterApiBase() {
  const raw =
    apiModule.API_URL ||
    process.env.EXPO_PUBLIC_API_URL ||
    'https://trabalhador-livre-api.onrender.com';
  return String(raw).replace(/\/+$/, '');
}

function estiloClassificacao(classificacao) {
  switch (classificacao) {
    case 'Excelente':
      return { bg: '#FEF3C7', border: '#FDE68A', text: '#92400E' };
    case 'Bom':
      return { bg: '#DCFCE7', border: '#BBF7D0', text: '#15803D' };
    case 'Normal':
      return { bg: '#DBEAFE', border: '#BFDBFE', text: '#1D4ED8' };
    case 'Péssimo':
      return { bg: '#FFE4E6', border: '#FECDD3', text: '#BE123C' };
    default:
      return { bg: '#F1F5F9', border: '#E2E8F0', text: '#334155' };
  }
}

export default function DetalheTrabalhadorScreen({
  trabalhador,
  token = null,
  refreshKey = 0,
  isAuthenticated = false,
  isTrabalhador = false,
  userName = '',
  user = null,
  onVoltar,
  onSolicitarLogin,
  onAvaliarTrabalhador,
  onNavigateHome,
  onNavigateTrabalhadores,
  onNavigateMeuPerfil,
  onNavigateEntrar,
  onNavigateCadastro,
  onNavigateSobre,
  onNavigateAjuda,
  onNavigateTermos,
}) {
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [carregandoAvaliacoes, setCarregandoAvaliacoes] = useState(false);
  const [avisoCache, setAvisoCache] = useState('');

  const trabalhadorId = trabalhador?.id ?? trabalhador?._id ?? null;

  useEffect(() => {
    if (!trabalhadorId || !trabalhador) return;
    guardarDetalheTrabalhadorOffline(trabalhadorId, trabalhador);
  }, [trabalhadorId, trabalhador]);

  const carregarAvaliacoes = useCallback(async () => {
    if (!trabalhadorId) {
      setAvaliacoes([]);
      setAvisoCache('');
      return;
    }

    setCarregandoAvaliacoes(true);
    setAvisoCache('');

    const aplicarCache = async (motivo) => {
      const cached = await lerAvaliacoesOffline(trabalhadorId);
      if (cached?.items?.length) {
        setAvaliacoes(cached.items);
        const hora = cached.updatedAt
          ? new Date(cached.updatedAt).toLocaleTimeString('pt-PT', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : '';
        setAvisoCache(
          hora
            ? `${motivo} — avaliações guardadas às ${hora}.`
            : `${motivo} — avaliações guardadas.`
        );
      } else {
        setAvaliacoes([]);
      }
    };

    try {
      if (typeof apiModule.buscarAvaliacoes === 'function') {
        const dados = await apiModule.buscarAvaliacoes(trabalhadorId, token);
        const lista = Array.isArray(dados)
          ? dados
          : Array.isArray(dados?.data)
            ? dados.data
            : [];
        setAvaliacoes(lista);
        await guardarAvaliacoesOffline(trabalhadorId, lista);
        return;
      }

      const apiBase = obterApiBase();
      const res = await fetch(
        `${apiBase}/api/profissionais/${trabalhadorId}/avaliacoes`,
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );
      if (!res.ok) {
        await aplicarCache('Sem resposta do servidor');
        return;
      }
      const dados = await res.json();
      const lista = Array.isArray(dados) ? dados : dados?.data || [];
      setAvaliacoes(lista);
      await guardarAvaliacoesOffline(trabalhadorId, lista);
    } catch {
      await aplicarCache('Sem ligação');
    } finally {
      setCarregandoAvaliacoes(false);
    }
  }, [trabalhadorId, token]);

  useEffect(() => {
    carregarAvaliacoes();
  }, [carregarAvaliacoes, refreshKey]);

  const renderAppHeader = () => (
    <AppHeader
      activeRoute="trabalhadores"
      isAuthenticated={isAuthenticated}
      isTrabalhador={isTrabalhador}
      userName={userName}
      user={user}
      onNavigateHome={onNavigateHome}
      onNavigateTrabalhadores={onNavigateTrabalhadores || onVoltar}
      onNavigateMeuPerfil={onNavigateMeuPerfil}
      onNavigateEntrar={onNavigateEntrar}
      onNavigateCadastro={onNavigateCadastro}
      onNavigateSobre={onNavigateSobre}
      onNavigateAjuda={onNavigateAjuda}
      onNavigateTermos={onNavigateTermos}
    />
  );

  const renderContextBar = () => (
    <View style={styles.contextRow}>
      {onVoltar ? (
        <TouchableOpacity
          style={styles.backRow}
          onPress={onVoltar}
          activeOpacity={0.8}
        >
          <ArrowLeft size={16} color={colors.primary} />
          <Text style={styles.backText}>Voltar</Text>
        </TouchableOpacity>
      ) : null}

      <Text style={styles.contextTitle} numberOfLines={1}>
        Perfil do trabalhador
      </Text>
    </View>
  );


  if (!trabalhador) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {renderAppHeader()}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.emptyScrollContent}
        >
          {renderContextBar()}
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Trabalhador não encontrado</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={onVoltar}>
              <Text style={styles.primaryBtnText}>Voltar ao catálogo</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const iniciais = String(trabalhador.nome || 'TL')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const galeria = Array.isArray(trabalhador.galeria)
    ? trabalhador.galeria.filter(Boolean)
    : [];

  const exigirSessao = (acao, mensagemExata = null) => {
    if (isAuthenticated) return true;
    const texto = mensagemExata || `É necessário ter uma conta ativa para ${acao}.`;
    if (onSolicitarLogin) {
      onSolicitarLogin(texto);
    } else {
      Alert.alert('Inicie sessão', texto);
    }
    return false;
  };

  const abrirAvaliacao = () => {
    if (
      !exigirSessao('submeter avaliação do trabalhador', MENSAGEM_LOGIN_AVALIACAO)
    ) {
      return;
    }
    onAvaliarTrabalhador?.(trabalhador);
  };

  const abrirWhatsApp = async () => {
    if (!exigirSessao('ver os contactos deste trabalhador')) return;
    const numero = String(
      trabalhador.whatsapp || trabalhador.telefone || ''
    ).replace(/\D/g, '');
    if (!numero) {
      Alert.alert(
        'Sem WhatsApp',
        'Este trabalhador ainda não cadastrou WhatsApp.'
      );
      return;
    }
    const msg = encodeURIComponent(
      `Olá ${trabalhador.nome}, vi o seu perfil no Trabalhador Livre em Quelimane.`
    );
    try {
      await Linking.openURL(`https://wa.me/${numero}?text=${msg}`);
    } catch {
      Alert.alert('Erro', 'Não foi possível abrir o WhatsApp.');
    }
  };

  const abrirChamada = async () => {
    if (!exigirSessao('ver os contactos deste trabalhador')) return;
    const numero = String(
      trabalhador.telefone || trabalhador.whatsapp || ''
    ).replace(/\D/g, '');
    if (!numero) {
      Alert.alert(
        'Sem telefone',
        'Este trabalhador ainda não cadastrou número.'
      );
      return;
    }
    try {
      await Linking.openURL(`tel:${numero}`);
    } catch {
      Alert.alert('Erro', 'Não foi possível iniciar a chamada.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {renderAppHeader()}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {renderContextBar()}

        {/* Cabeçalho do perfil */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            {trabalhador.foto ? (
              <Image
                source={{ uri: trabalhador.foto }}
                style={styles.avatarImg}
              />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarText}>{iniciais || 'TL'}</Text>
              </View>
            )}

            <View style={styles.heroInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.nome}>{trabalhador.nome}</Text>
                {trabalhador.verificado && (
                  <CheckCircle2 size={18} color={colors.primary} />
                )}
              </View>

              <View style={styles.areaRow}>
                <Briefcase size={14} color={colors.primary} />
                <Text style={styles.areaText}>
                  {trabalhador.area || 'Trabalhador'}
                </Text>
              </View>

              <View style={styles.bairroRow}>
                <MapPin size={14} color={colors.textMuted} />
                <Text style={styles.bairroText}>
                  {trabalhador.bairro || 'Quelimane'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.badgesRow}>
            <View
              style={[
                styles.statusBadge,
                trabalhador.disponivel ? styles.statusOn : styles.statusOff,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  trabalhador.disponivel
                    ? styles.statusTextOn
                    : styles.statusTextOff,
                ]}
              >
                {trabalhador.disponivel ? 'Disponível agora' : 'Ocupado'}
              </Text>
            </View>

            <View style={styles.infoPill}>
              <Clock size={13} color={colors.textMuted} />
              <Text style={styles.infoPillText}>
                {trabalhador.domicilio
                  ? 'Atende ao domicílio'
                  : 'Sem domicílio'}
              </Text>
            </View>
          </View>
        </View>

        {/* Métricas */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Star size={18} color={colors.accent} fill={colors.accent} />
            <Text style={styles.metricValue}>
              {trabalhador.avaliacao
                ? Number(trabalhador.avaliacao).toFixed(1)
                : '—'}
            </Text>
            <Text style={styles.metricLabel}>Avaliação</Text>
          </View>

          <View style={styles.metricCard}>
            <Award size={18} color={colors.primary} />
            <Text style={styles.metricValue}>
              {trabalhador.total_avaliacoes ?? avaliacoes.length}
            </Text>
            <Text style={styles.metricLabel}>Trabalhos</Text>
          </View>
        </View>

        {/* Sobre os serviços */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Serviços e experiência</Text>
          <Text style={styles.bodyText}>
            {trabalhador.resumo ||
              'Trabalhador independente disponível para atendimento direto em Quelimane.'}
          </Text>
        </View>

        {/* Galeria de trabalhos (quando existir) */}
        {galeria.length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Trabalhos recentes</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.galleryRow}
            >
              {galeria.map((uri, idx) => (
                <Image
                  key={`${uri}-${idx}`}
                  source={{ uri }}
                  style={styles.galleryImg}
                  resizeMode="cover"
                />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Avaliação */}
        {onAvaliarTrabalhador && (
          <TouchableOpacity
            style={styles.reviewBtn}
            onPress={abrirAvaliacao}
            activeOpacity={0.85}
          >
            <Text style={styles.reviewBtnText}>Avaliar este trabalhador</Text>
          </TouchableOpacity>
        )}

        {/* Avaliações feitas a este trabalhador */}
        <View style={styles.sectionCard}>
          <View style={styles.reviewsHeader}>
            <Star size={16} color={colors.accent} fill={colors.accent} />
            <Text style={styles.sectionTitle}>
              Avaliações de clientes ({avaliacoes.length})
            </Text>
          </View>

          {avisoCache ? (
            <View style={styles.cacheBanner}>
              <Text style={styles.cacheBannerText}>{avisoCache}</Text>
            </View>
          ) : null}

          {carregandoAvaliacoes ? (
            <View style={styles.reviewsEmpty}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.reviewsEmptyText}>A carregar avaliações...</Text>
            </View>
          ) : avaliacoes.length === 0 ? (
            <View style={styles.reviewsEmpty}>
              <MessageSquareQuote size={24} color="#94A3B8" />
              <Text style={styles.reviewsEmptyText}>
                Ainda não existem avaliações para este trabalhador.
              </Text>
            </View>
          ) : (
            <View style={styles.reviewsList}>
              {avaliacoes.map((item, idx) => {
                const autor = item?.nome || item?.contacto || 'Cliente';
                const badge = estiloClassificacao(item?.classificacao);
                const pontos = Number(item?.ponto);
                const pontosLabel = Number.isFinite(pontos)
                  ? ` [${pontos > 0 ? `+${pontos}` : pontos}]`
                  : '';

                return (
                  <View
                    key={String(item?.id ?? `av-${idx}`)}
                    style={styles.reviewCard}
                  >
                    <View style={styles.reviewTop}>
                      <Text style={styles.reviewAuthor} numberOfLines={1}>
                        {autor}
                      </Text>
                      <View
                        style={[
                          styles.reviewBadge,
                          {
                            backgroundColor: badge.bg,
                            borderColor: badge.border,
                          },
                        ]}
                      >
                        <Text
                          style={[styles.reviewBadgeText, { color: badge.text }]}
                        >
                          {(item?.classificacao || 'Avaliação') + pontosLabel}
                        </Text>
                      </View>
                    </View>

                    {item?.comentario ? (
                      <Text style={styles.reviewComment}>
                        “{item.comentario}”
                      </Text>
                    ) : null}

                    {item?.created_at ? (
                      <View style={styles.reviewDateRow}>
                        <Calendar size={11} color="#94A3B8" />
                        <Text style={styles.reviewDate}>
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
      </ScrollView>

      {/* Barra fixa inferior de contacto */}
      <View style={styles.bottomBar}>
        {isAuthenticated ? (
          <>
            <TouchableOpacity
              style={styles.whatsappBtn}
              onPress={abrirWhatsApp}
              activeOpacity={0.86}
            >
              <MessageCircle size={18} color="#FFFFFF" />
              <Text style={styles.whatsappText}>WhatsApp</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.callBtn}
              onPress={abrirChamada}
              activeOpacity={0.86}
            >
              <Phone size={18} color={colors.text} />
              <Text style={styles.callText}>Ligar</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={styles.lockedBtn}
            onPress={() =>
              exigirSessao('ver os contactos deste trabalhador')
            }
            activeOpacity={0.86}
          >
            <Lock size={17} color="#FFFFFF" />
            <Text style={styles.lockedText}>Entrar para ver contactos</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0B172A' },
  contextBar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 68,
  },
  backText: { color: colors.primary, fontWeight: '700', fontSize: 13.5 },
  contextTitle: {
    flex: 1,
    textAlign: 'center',
    color: colors.text,
    fontWeight: '800',
    fontSize: 14.5,
  },
  sideSlot: { minWidth: 68 },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 28, gap: 14 },
  emptyScrollContent: { flexGrow: 1, padding: 16, gap: 14 },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarImg: { width: 68, height: 68, borderRadius: 20 },
  avatarFallback: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: '#0B172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FCD34D', fontWeight: '900', fontSize: 22 },
  heroInfo: { flex: 1, gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nome: {
    fontSize: 19,
    fontWeight: '900',
    color: colors.text,
    flexShrink: 1,
  },
  areaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  areaText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  bairroRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  bairroText: { fontSize: 13, color: colors.textMuted },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusOn: { backgroundColor: '#DCFCE7' },
  statusOff: { backgroundColor: '#FEE2E2' },
  statusText: { fontSize: 12, fontWeight: '800' },
  statusTextOn: { color: '#15803D' },
  statusTextOff: { color: '#B91C1C' },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  infoPillText: { fontSize: 12, fontWeight: '600', color: colors.text },
  metricsRow: { flexDirection: 'row', gap: 12 },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 4,
  },
  metricValue: { fontSize: 20, fontWeight: '900', color: colors.text },
  metricLabel: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  bodyText: { fontSize: 14, color: colors.textMuted, lineHeight: 21 },
  galleryRow: { gap: 10, paddingTop: 4 },
  galleryImg: { width: 170, height: 115, borderRadius: 14 },
  reviewBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  reviewBtnText: { color: colors.primary, fontWeight: '800', fontSize: 14 },
  reviewsHeader: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  cacheBanner: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  cacheBannerText: {
    color: '#92400E',
    fontSize: 11.5,
    fontWeight: '600',
  },
  reviewsEmpty: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    gap: 6,
  },
  reviewsEmptyText: {
    fontSize: 12.5,
    color: colors.textMuted,
    textAlign: 'center',
  },
  reviewsList: { gap: 10, marginTop: 2 },
  reviewCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  reviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewAuthor: { fontSize: 13, fontWeight: '800', color: colors.text, flex: 1 },
  reviewBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  reviewBadgeText: { fontSize: 10.5, fontWeight: '800' },
  reviewComment: {
    fontSize: 12.5,
    color: colors.textMuted,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  reviewDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  reviewDate: { fontSize: 10.5, color: '#94A3B8' },
  bottomBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 10,
  },
  whatsappBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#16A34A',
    paddingVertical: 13,
    borderRadius: 14,
  },
  whatsappText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 14,
  },
  callText: { color: colors.text, fontWeight: '800', fontSize: 14 },
  lockedBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  lockedText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  emptyBox: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  primaryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
});
