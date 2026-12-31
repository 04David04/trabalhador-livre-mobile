import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  ImageBackground,
  Linking,
  Alert,
  PanResponder,
  AppState,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NetInfo from '@react-native-community/netinfo';
import {
  Search,
  Wrench,
  AlertCircle,
  Users,
  RotateCcw,
  X,
  UserPlus,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import AppHeader from '../components/AppHeader';
import * as apiModule from '../services/api';
import {
  lerAnunciosOffline,
  guardarAnunciosOffline,
  lerAreasOffline,
  guardarAreasOffline,
} from '../services/offlineCache';

const HERO_BANNER_URL =
  'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=70';

const AREAS_PADRAO = [
  {
    id: 'eletricista',
    nome: 'Eletricista',
    tag: 'Emergência & Instalação',
    oque_faz:
      'Instalações elétricas residenciais e comerciais, quadros, iluminação e manutenção preventiva.',
    quando_chamar:
      'Quedas constantes de disjuntor, tomadas a aquecer, curtos-circuitos ou novas ligações.',
    foto: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=70',
  },
  {
    id: 'pedreiro',
    nome: 'Pedreiro',
    tag: 'Obras & Acabamentos',
    oque_faz:
      'Alvenaria, reboco, assentamento de blocos, pisos, muros e pequenas reformas estruturais.',
    quando_chamar:
      'Fissuras em paredes, ampliação de divisões, recuperação de calçadas ou acabamentos.',
    foto: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=70',
  },
  {
    id: 'encanador',
    nome: 'Encanador',
    tag: 'Água & Esgotos',
    oque_faz:
      'Canalização de água fria e quente, esgotos, torneiras, autoclismos e bombas.',
    quando_chamar:
      'Infiltrações, pressão fraca, entupimentos ou substituição de tubagens.',
    foto: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=900&q=70',
  },
  {
    id: 'frio',
    nome: 'Técnico de Frio',
    tag: 'AVAC & Refrigeração',
    oque_faz:
      'Montagem, limpeza, recarga de gás e reparação de ar condicionado e geleiras.',
    quando_chamar:
      'Aparelho sem arrefecer, pinga água no interior, ruídos anormais ou manutenção anual.',
    foto: 'https://images.unsplash.com/photo-1631545806609-410e4427de0a?auto=format&fit=crop&w=900&q=70',
  },
  {
    id: 'ti',
    nome: 'Informático (TI)',
    tag: 'Suporte & Redes',
    oque_faz:
      'Formatação, remoção de vírus, montagem de PCs, redes Wi-Fi e suporte técnico.',
    quando_chamar:
      'Computador lento, falha no sistema, internet instável ou configuração de escritórios.',
    foto: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=70',
  },
];

// Fallback apenas caso não exista cache nem resposta da API
const ANUNCIOS_PADRAO = [
  {
    id: 'anuncio-1',
    badge: 'PATROCINADO',
    titulo: 'Materiais Elétricos em Quelimane',
    desc: 'Cabos, disjuntores e iluminação com entrega rápida.',
    foto: HERO_BANNER_URL,
    url: 'https://trabalhadorlivre.vercel.app',
    ctaLabel: 'Abrir link',
  },
  {
    id: 'anuncio-2',
    badge: 'DESTAQUE',
    titulo: 'Contacto Direto Sem Comissões',
    desc: 'Combine valores no WhatsApp direto com o trabalhador.',
    foto: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=70',
    url: null,
  },
  {
    id: 'anuncio-3',
    badge: 'PARCEIRO',
    titulo: 'Ferramentas e Equipamentos',
    desc: 'Soluções para obras, refrigeração e manutenção.',
    foto: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1000&q=70',
    url: 'https://trabalhadorlivre.vercel.app/profissionais',
    ctaLabel: 'Acessar',
  },
];

function normalizarAnuncioBD(item, idx) {
  const foto =
    String(item?.imagem_url ?? item?.foto ?? '').trim() || HERO_BANNER_URL;
  const urlRaw = String(item?.link_destino ?? item?.url ?? '').trim();
  const url = urlRaw
    ? /^https?:\/\//i.test(urlRaw)
      ? urlRaw
      : `https://${urlRaw}`
    : null;

  return {
    id: item?.id ?? `anuncio-${idx}`,
    badge: String(item?.badge || 'ANÚNCIO').toUpperCase(),
    titulo: String(item?.titulo || 'Destaque').trim(),
    desc: String(item?.subtitulo ?? item?.desc ?? '').trim(),
    foto,
    url,
    ctaLabel: item?.ctaLabel || 'Abrir link',
    ordem: Number(item?.ordem) || 0,
  };
}

function extrairLista(dados) {
  if (Array.isArray(dados)) return dados;
  if (Array.isArray(dados?.data)) return dados.data;
  if (Array.isArray(dados?.items)) return dados.items;
  return [];
}

export default function HomeScreen({
  areas: areasProp,
  anuncios: anunciosProp,
  autoplayAnuncios = true,
  intervaloAnunciosMs = 4500,
  isAuthenticated = false,
  isTrabalhador = false,
  userName = '',
  user = null,
  onCategoriaSelecionada,
  onAbrirTrabalhadores,
  onAbrirCadastro,
  onAbrirLogin,
  onAbrirMeuPerfil,
  onAbrirSobre,
  onAbrirAjuda,
  onAbrirTermos,
}) {
  const [texto, setTexto] = useState('');
  const [slideIdx, setSlideIdx] = useState(0);
  const [pausarAutoplay, setPausarAutoplay] = useState(false);
  const [anunciosCache, setAnunciosCache] = useState(null);
  const [areasCache, setAreasCache] = useState(null);

  const scrollRef = useRef(null);
  const mountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const syncInFlightRef = useRef(false);
  const wasOfflineRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Persiste áreas recebidas por prop quando válidas
  useEffect(() => {
    if (Array.isArray(areasProp) && areasProp.length > 0) {
      setAreasCache(areasProp);
      guardarAreasOffline(areasProp);
    }
  }, [areasProp]);

  // Persiste anúncios recebidos por prop quando válidos
  useEffect(() => {
    if (Array.isArray(anunciosProp) && anunciosProp.length > 0) {
      const ordenados = [...anunciosProp]
        .sort((a, b) => (Number(a?.ordem) || 0) - (Number(b?.ordem) || 0))
        .map(normalizarAnuncioBD);
      setAnunciosCache(ordenados);
      guardarAnunciosOffline(ordenados);
    }
  }, [anunciosProp]);

  const sincronizarCatalogo = useCallback(async () => {
    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    const seq = ++requestSeqRef.current;

    try {
      const buscarAreasFn =
        apiModule.buscarAreas ||
        apiModule.listarAreas ||
        apiModule.buscarCategorias;

      const tarefas = [];

      if (typeof apiModule.buscarAnuncios === 'function') {
        tarefas.push(
          apiModule
            .buscarAnuncios()
            .then((dados) => ({ tipo: 'anuncios', dados }))
            .catch(() => null)
        );
      }

      if (typeof buscarAreasFn === 'function') {
        tarefas.push(
          buscarAreasFn()
            .then((dados) => ({ tipo: 'areas', dados }))
            .catch(() => null)
        );
      }

      if (tarefas.length === 0) return;

      const resultados = await Promise.all(tarefas);
      if (!mountedRef.current || seq !== requestSeqRef.current) return;

      for (const res of resultados) {
        if (!res) continue;

        if (res.tipo === 'anuncios') {
          const lista = extrairLista(res.dados);
          if (lista.length > 0) {
            const ordenados = [...lista]
              .sort((a, b) => (Number(a?.ordem) || 0) - (Number(b?.ordem) || 0))
              .map(normalizarAnuncioBD);
            setAnunciosCache(ordenados);
            await guardarAnunciosOffline(ordenados);
          }
        }

        if (res.tipo === 'areas') {
          const lista = extrairLista(res.dados);
          if (lista.length > 0) {
            setAreasCache(lista);
            await guardarAreasOffline(lista);
          }
        }
      }
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  // 1. Hidrata cache local no arranque e 2. Dispara revalidação autónoma
  useEffect(() => {
    let cancelado = false;

    (async () => {
      const [cachedAnuncios, cachedAreas] = await Promise.all([
        lerAnunciosOffline(),
        lerAreasOffline(),
      ]);

      if (cancelado || !mountedRef.current) return;

      if (cachedAnuncios?.items?.length > 0) {
        const ordenados = [...cachedAnuncios.items]
          .sort((a, b) => (Number(a?.ordem) || 0) - (Number(b?.ordem) || 0))
          .map(normalizarAnuncioBD);
        setAnunciosCache((atual) => atual ?? ordenados);
      }

      if (Array.isArray(cachedAreas) && cachedAreas.length > 0) {
        setAreasCache((atual) => atual ?? cachedAreas);
      }

      sincronizarCatalogo();
    })();

    return () => {
      cancelado = true;
    };
  }, [sincronizarCatalogo]);

  // Revalidação autónoma quando a ligação volta (NetInfo) ou a app volta ao foreground (AppState)
  useEffect(() => {
    const unsubNet = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      if (!online) {
        wasOfflineRef.current = true;
        return;
      }
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        sincronizarCatalogo();
      }
    });

    const subAppState = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (
        (prevState === 'background' || prevState === 'inactive') &&
        nextState === 'active'
      ) {
        sincronizarCatalogo();
      }
    });

    return () => {
      unsubNet();
      subAppState.remove();
    };
  }, [sincronizarCatalogo]);

  const bruto = useMemo(() => {
    if (Array.isArray(areasProp) && areasProp.length > 0) return areasProp;
    if (Array.isArray(areasCache) && areasCache.length > 0) return areasCache;
    return AREAS_PADRAO;
  }, [areasProp, areasCache]);

  const anuncios = useMemo(() => {
    if (Array.isArray(anunciosProp) && anunciosProp.length > 0) {
      return [...anunciosProp]
        .sort((a, b) => (Number(a?.ordem) || 0) - (Number(b?.ordem) || 0))
        .map(normalizarAnuncioBD);
    }
    if (Array.isArray(anunciosCache) && anunciosCache.length > 0) {
      return anunciosCache;
    }
    return ANUNCIOS_PADRAO;
  }, [anunciosProp, anunciosCache]);

  const totalAnuncios = anuncios.length;

  useEffect(() => {
    if (slideIdx >= totalAnuncios) {
      setSlideIdx(0);
    }
  }, [slideIdx, totalAnuncios]);

  const anuncioAtual = anuncios[slideIdx % totalAnuncios];
  const urlExterna =
    typeof anuncioAtual?.url === 'string' ? anuncioAtual.url.trim() : '';

  const avancarSlide = useCallback(() => {
    if (totalAnuncios <= 1) return;
    setSlideIdx((prev) => (prev + 1) % totalAnuncios);
  }, [totalAnuncios]);

  const voltarSlide = useCallback(() => {
    if (totalAnuncios <= 1) return;
    setSlideIdx((prev) => (prev - 1 + totalAnuncios) % totalAnuncios);
  }, [totalAnuncios]);

  useEffect(() => {
    if (!autoplayAnuncios || totalAnuncios <= 1 || pausarAutoplay) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % totalAnuncios);
    }, intervaloAnunciosMs);
    return () => clearInterval(timer);
  }, [autoplayAnuncios, totalAnuncios, pausarAutoplay, intervaloAnunciosMs]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) =>
          Math.abs(gestureState.dx) > 18 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.3,
        onPanResponderGrant: () => setPausarAutoplay(true),
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dx <= -35) {
            avancarSlide();
          } else if (gestureState.dx >= 35) {
            voltarSlide();
          }
          setPausarAutoplay(false);
        },
        onPanResponderTerminate: () => setPausarAutoplay(false),
      }),
    [avancarSlide, voltarSlide]
  );

  const areasFiltradas = useMemo(() => {
    const q = texto.trim().toLowerCase();
    if (!q) return bruto;
    return bruto.filter(
      (area) =>
        String(area.nome || '').toLowerCase().includes(q) ||
        String(area.oque_faz || '').toLowerCase().includes(q) ||
        String(area.quando_chamar || '').toLowerCase().includes(q)
    );
  }, [bruto, texto]);

  const selecionarArea = (nomeArea) => {
    if (onCategoriaSelecionada) onCategoriaSelecionada(nomeArea);
    if (onAbrirTrabalhadores)
      onAbrirTrabalhadores(nomeArea === 'Todas' ? '' : nomeArea);
  };

  const abrirLinkExterno = async () => {
    if (!urlExterna) return;
    try {
      const suportado = await Linking.canOpenURL(urlExterna);
      if (!suportado) {
        Alert.alert('Link inválido', 'Não foi possível abrir este endereço.');
        return;
      }
      await Linking.openURL(urlExterna);
    } catch {
      Alert.alert('Erro', 'Não foi possível abrir o anúncio externo.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader
        activeRoute="home"
        isAuthenticated={isAuthenticated}
        isTrabalhador={isTrabalhador}
        userName={userName}
        user={user}
        onNavigateHome={() =>
          scrollRef.current?.scrollTo({ y: 0, animated: true })
        }
        onNavigateTrabalhadores={() => selecionarArea('Todas')}
        onNavigateMeuPerfil={onAbrirMeuPerfil}
        onNavigateEntrar={onAbrirLogin}
        onNavigateCadastro={onAbrirCadastro}
        onNavigateSobre={onAbrirSobre}
        onNavigateAjuda={onAbrirAjuda}
        onNavigateTermos={onAbrirTermos}
      />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero nativo com superfície escura de apoio */}
        <View style={styles.heroSurface}>
          <Text style={styles.heroTitle}>
            Ache o trabalhador certo em minutos.
          </Text>
          <Text style={styles.heroSubtitle}>
            Conectamos pessoas a trabalhadores independentes qualificados.
          </Text>

          {/* Card único de anúncio alternando conteúdo em loop (1 <-> último) */}
          <View style={styles.bannerFrame} {...panResponder.panHandlers}>
            <ImageBackground
              source={{ uri: anuncioAtual.foto || HERO_BANNER_URL }}
              style={styles.banner}
              imageStyle={styles.bannerImage}
            >
              <View style={styles.bannerOverlay}>
                <View style={styles.bannerTopBar}>
                  <View style={styles.destaqueBadge}>
                    <Text style={styles.destaqueText}>
                      {anuncioAtual.badge || 'ANÚNCIO'}
                    </Text>
                  </View>

                  {totalAnuncios > 1 && (
                    <View style={styles.arrowsRow}>
                      <TouchableOpacity
                        style={styles.arrowBtn}
                        onPress={voltarSlide}
                        accessibilityLabel="Anúncio anterior"
                      >
                        <ChevronLeft size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.arrowBtn}
                        onPress={avancarSlide}
                        accessibilityLabel="Próximo anúncio"
                      >
                        <ChevronRight size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                <View style={styles.bannerBottomRow}>
                  <View style={styles.bannerTextBlock}>
                    <Text style={styles.bannerTitle}>{anuncioAtual.titulo}</Text>
                    <Text style={styles.bannerDesc}>{anuncioAtual.desc}</Text>
                  </View>

                  {urlExterna ? (
                    <TouchableOpacity
                      style={styles.linkBtn}
                      onPress={abrirLinkExterno}
                      activeOpacity={0.85}
                    >
                      <ExternalLink size={14} color="#0B172A" />
                      <Text style={styles.linkBtnText}>
                        {anuncioAtual.ctaLabel || 'Abrir link'}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </ImageBackground>
          </View>

          <View style={styles.dotsRow}>
            {anuncios.map((item, idx) => (
              <TouchableOpacity
                key={item.id || idx}
                onPress={() => setSlideIdx(idx)}
                style={[styles.dot, idx === slideIdx && styles.dotActive]}
              />
            ))}
          </View>

          <View style={styles.searchBox}>
            <Search size={18} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              value={texto}
              onChangeText={setTexto}
              placeholder="Buscar área, avaria ou serviço..."
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
            />
            {texto !== '' && (
              <TouchableOpacity
                onPress={() => setTexto('')}
                accessibilityLabel="Limpar campo de busca"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Áreas de atuação */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Nossas áreas de atuação</Text>
            <Text style={styles.countBadge}>{areasFiltradas.length}</Text>
          </View>

          {texto.trim() !== '' && (
            <Text style={styles.searchingFor}>
              <Text style={styles.bold}>Filtro ativo: </Text>
              {texto.trim()}
            </Text>
          )}

          {areasFiltradas.length > 0 ? (
            areasFiltradas.map((area) => (
              <View key={area.id} style={styles.areaCard}>
                <View style={styles.mediaWrap}>
                  {area.foto ? (
                    <Image
                      source={{ uri: area.foto }}
                      style={styles.areaImage}
                      resizeMode="cover"
                    />
                  ) : null}
                  {area.tag ? (
                    <View style={styles.areaTagPill}>
                      <Text style={styles.areaTagText}>{area.tag}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.areaBody}>
                  <Text style={styles.areaTitle}>{area.nome}</Text>

                  <View style={styles.infoBox}>
                    <Wrench
                      size={17}
                      color={colors.primary}
                      style={styles.infoIcon}
                    />
                    <Text style={styles.infoText}>
                      <Text style={styles.infoLabel}>O que faz: </Text>
                      {area.oque_faz}
                    </Text>
                  </View>

                  <View style={[styles.infoBox, styles.infoBoxWarn]}>
                    <AlertCircle
                      size={17}
                      color={colors.accent}
                      style={styles.infoIcon}
                    />
                    <Text style={styles.infoText}>
                      <Text style={styles.infoLabel}>Quando chamar: </Text>
                      {area.quando_chamar}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={() => selecionarArea(area.nome)}
                    activeOpacity={0.86}
                  >
                    <Users size={18} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>Ver {area.nome}s</Text>
                    <ChevronRight size={18} color="#DBEAFE" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          ) : (
            texto.trim() !== '' && (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  Nenhuma área encontrada para essa busca.
                </Text>
                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={() => setTexto('')}
                  activeOpacity={0.85}
                >
                  <RotateCcw size={15} color="#FFFFFF" />
                  <Text style={styles.resetBtnText}>Limpar pesquisa</Text>
                </TouchableOpacity>
              </View>
            )
          )}
        </View>

        {/* Bloco "Ver Todos" */}
        <View style={styles.allCard}>
          <Text style={styles.allTitle}>
            Não encontrou o trabalhador que precisa?
          </Text>
          <Text style={styles.allDesc}>
            Mecânicos, eletrodomésticos, montadores e outros serviços em
            Quelimane.
          </Text>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => selecionarArea('Todas')}
            activeOpacity={0.85}
          >
            <Users size={18} color={colors.primary} />
            <Text style={styles.secondaryBtnText}>
              Ver Todos os Trabalhadores
            </Text>
          </TouchableOpacity>
        </View>

        {/* Como Funciona */}
        <View style={styles.howCard}>
          <Text style={styles.howTitle}>Como funciona</Text>
          <Text style={styles.howSubtitle}>
            Três passos simples para resolver sem intermediários.
          </Text>

          {[
            {
              n: '01',
              titulo: 'Escolha a área',
              texto: 'Filtre por categoria ou descreva o serviço que precisa.',
            },
            {
              n: '02',
              titulo: 'Compare perfis',
              texto: 'Veja bairro, disponibilidade, trabalhos e avaliações.',
            },
            {
              n: '03',
              titulo: 'Contacte direto',
              texto: 'Combine no WhatsApp ou chamada sem comissões.',
            },
          ].map((passo) => (
            <View key={passo.n} style={styles.stepRow}>
              <View style={styles.stepNumBox}>
                <Text style={styles.stepNum}>{passo.n}</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>{passo.titulo}</Text>
                <Text style={styles.stepText}>{passo.texto}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* CTA Final */}
        <View style={styles.ctaBox}>
          <Text style={styles.ctaQuote}>
            “É um trabalhador independente qualificado em Quelimane? Ganhe mais
            visibilidade e novos clientes.”
          </Text>
          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={onAbrirCadastro}
            activeOpacity={0.86}
          >
            <UserPlus size={18} color="#0B172A" />
            <Text style={styles.ctaBtnText}>
              Cadastre-se no Trabalhador Livre
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0B172A' },
  scroll: { flex: 1, backgroundColor: colors.background },
  container: { paddingBottom: 40 },
  heroSurface: {
    backgroundColor: '#0B172A',
    paddingTop: 10,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 30,
    paddingHorizontal: 16,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
    marginBottom: 14,
    paddingHorizontal: 16,
  },
  bannerFrame: {
    marginHorizontal: 16,
    padding: 3,
    borderRadius: 21,
    backgroundColor: '#1E293B',
    borderWidth: 1.5,
    borderColor: '#38BDF8',
    elevation: 6,
  },
  banner: { height: 174, borderRadius: 18, overflow: 'hidden' },
  bannerImage: { borderRadius: 18 },
  bannerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 23, 42, 0.36)',
    padding: 14,
    justifyContent: 'space-between',
  },
  bannerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  destaqueBadge: {
    backgroundColor: colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  destaqueText: {
    color: '#0B172A',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  arrowsRow: { flexDirection: 'row', gap: 6 },
  arrowBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(11, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  bannerBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  bannerTextBlock: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 21,
    textShadowColor: 'rgba(2, 6, 23, 0.92)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 7,
  },
  bannerDesc: {
    color: '#F1F5F9',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
    textShadowColor: 'rgba(2, 6, 23, 0.92)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 7,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    elevation: 3,
  },
  linkBtnText: {
    color: '#0B172A',
    fontSize: 12,
    fontWeight: '800',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginVertical: 12,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#334155' },
  dotActive: { width: 22, backgroundColor: colors.accent },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 3,
    gap: 8,
    marginHorizontal: 16,
    elevation: 3,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.text, paddingVertical: 10 },
  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 20, fontWeight: '900', color: colors.text },
  countBadge: {
    backgroundColor: '#DBEAFE',
    color: colors.primary,
    fontWeight: '800',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  searchingFor: { fontSize: 13, color: colors.textMuted, marginBottom: 12 },
  bold: { fontWeight: '800', color: colors.text },
  areaCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 2,
  },
  mediaWrap: { position: 'relative' },
  areaImage: { width: '100%', height: 170 },
  areaTagPill: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    backgroundColor: 'rgba(11, 23, 42, 0.86)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  areaTagText: { color: '#F8FAFC', fontSize: 11, fontWeight: '700' },
  areaBody: { padding: 16, gap: 10 },
  areaTitle: { fontSize: 19, fontWeight: '900', color: colors.text },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#F8FAFC',
    padding: 11,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  infoBoxWarn: { borderLeftColor: colors.accent },
  infoIcon: { marginTop: 2 },
  infoText: { flex: 1, fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  infoLabel: { fontWeight: '800', color: colors.text },
  primaryBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  emptyText: { fontSize: 14, color: colors.textMuted },
  resetBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0B172A',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  resetBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  allCard: {
    marginHorizontal: 16,
    marginTop: 4,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  allTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  allDesc: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  secondaryBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 13,
    borderRadius: 14,
  },
  secondaryBtnText: { color: colors.primary, fontWeight: '800', fontSize: 14 },
  howCard: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  howTitle: { fontSize: 19, fontWeight: '900', color: colors.text },
  howSubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 3,
    marginBottom: 14,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepNumBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#0B172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: { color: '#FCD34D', fontWeight: '900', fontSize: 13 },
  stepContent: { flex: 1 },
  stepTitle: { fontSize: 14, fontWeight: '800', color: colors.text },
  stepText: { fontSize: 12, color: colors.textMuted, marginTop: 2, lineHeight: 17 },
  ctaBox: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: '#0B172A',
    borderRadius: 22,
    padding: 20,
    gap: 14,
  },
  ctaQuote: {
    color: '#E2E8F0',
    fontStyle: 'italic',
    fontWeight: '700',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    paddingVertical: 14,
    borderRadius: 14,
  },
  ctaBtnText: { color: '#0B172A', fontWeight: '900', fontSize: 14 },
});