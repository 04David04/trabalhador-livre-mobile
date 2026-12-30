import React, { useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Users,
  ShieldCheck,
  PhoneCall,
  Briefcase,
  CheckCircle2,
  HeartHandshake,
  Target,
  ArrowRight,
  ArrowLeft,
  UserPlus,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import AppHeader from '../components/AppHeader';

const ESTATISTICAS = [
  { numero: '+15', rotulo: 'Áreas', desc: 'Do básico a TI' },
  { numero: '100%', rotulo: 'Direto', desc: 'Sem comissões' },
  { numero: 'QLM', rotulo: 'Foco local', desc: 'Quelimane' },
];

const PILARES = [
  {
    id: 'visibilidade',
    icon: Users,
    titulo: 'Visibilidade para todos',
    desc: 'Dá palco a eletricistas, pedreiros, técnicos e manicures para além do boca a boca.',
  },
  {
    id: 'contacto',
    icon: PhoneCall,
    titulo: 'Ligação sem intermediários',
    desc: 'WhatsApp ou chamada direta, sem taxas de intermediação por pedido.',
  },
  {
    id: 'confianca',
    icon: ShieldCheck,
    titulo: 'Confiança e reputação',
    desc: 'Perfis claros, trabalhos anteriores e avaliações de clientes locais.',
  },
];

const VALORES = [
  'Inclusão e acessibilidade digital',
  'Valorização do trabalho autónomo',
  'Transparência em cada contacto',
  'Desenvolvimento local',
];

export default function SobreNosScreen({
  isAuthenticated = false,
  isTrabalhador = false,
  userName = '',
  user = null,
  onVoltar,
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader
        activeRoute="sobre"
        isAuthenticated={isAuthenticated}
        isTrabalhador={isTrabalhador}
        userName={userName}
        user={user}
        onNavigateHome={onNavigateHome}
        onNavigateTrabalhadores={onNavigateTrabalhadores}
        onNavigateMeuPerfil={onNavigateMeuPerfil}
        onNavigateEntrar={onNavigateEntrar}
        onNavigateCadastro={onNavigateCadastro}
        onNavigateSobre={
          onNavigateSobre ||
          (() => scrollRef.current?.scrollTo({ y: 0, animated: true }))
        }
        onNavigateAjuda={onNavigateAjuda}
        onNavigateTermos={onNavigateTermos}
      />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.heroSurface}>
          {onVoltar ? (
            <TouchableOpacity
              style={styles.backRow}
              onPress={onVoltar}
              activeOpacity={0.8}
            >
              <ArrowLeft size={16} color="#93C5FD" />
              <Text style={styles.backText}>Voltar</Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.badge}>
            <Text style={styles.badgeText}>QUEM SOMOS</Text>
          </View>

          <Text style={styles.heroTitle}>
            Talentos locais ligados à comunidade.
          </Text>
          <Text style={styles.heroSubtitle}>
            O Trabalhador Livre aproxima trabalhadores independentes de
            Quelimane de quem precisa de serviço rápido e direto.
          </Text>
        </View>

        {/* Estatísticas compactas */}
        <View style={styles.statsRow}>
          {ESTATISTICAS.map((item) => (
            <View key={item.rotulo} style={styles.statCard}>
              <Text style={styles.statNumber}>{item.numero}</Text>
              <Text style={styles.statLabel}>{item.rotulo}</Text>
              <Text style={styles.statDesc} numberOfLines={1}>
                {item.desc}
              </Text>
            </View>
          ))}
        </View>

        {/* Origem & Valores */}
        <View style={styles.section}>
          <View style={styles.card}>
            <Text style={styles.eyebrow}>NOSSA ORIGEM</Text>
            <Text style={styles.cardTitle}>Porquê o Trabalhador Livre?</Text>
            <Text style={styles.bodyText}>
              Encontrar um bom trabalhador dependia quase sempre da sorte ou de
              indicações, enquanto muitos técnicos perdiam clientes por falta de
              montra digital.
            </Text>

            <View style={styles.valuesWrap}>
              {VALORES.map((valor) => (
                <View key={valor} style={styles.valueRow}>
                  <CheckCircle2 size={15} color="#10B981" />
                  <Text style={styles.valueText}>{valor}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Missão & Compromisso Social */}
          <View style={styles.missionCard}>
            <View style={styles.missionHeader}>
              <View style={styles.missionIconBox}>
                <Target size={20} color="#FFFFFF" />
              </View>
              <Text style={styles.missionTitle}>Nossa missão</Text>
            </View>

            <Text style={styles.missionText}>
              Fortalecer o trabalho autónomo em Quelimane com acesso simples,
              dignidade de trabalhador e oportunidades contínuas.
            </Text>

            <View style={styles.commitmentBox}>
              <View style={styles.commitmentRow}>
                <HeartHandshake size={15} color="#FCD34D" />
                <Text style={styles.commitmentLabel}>Compromisso social</Text>
              </View>
              <Text style={styles.commitmentText}>
                Zero comissão sobre o combinado: o valor fica 100% com quem
                executa.
              </Text>
            </View>
          </View>
        </View>

        {/* Pilares */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Como diferenciamos o serviço</Text>

          {PILARES.map((pilar) => {
            const Icon = pilar.icon;
            return (
              <View key={pilar.id} style={styles.pilarCard}>
                <View style={styles.pilarIconBox}>
                  <Icon size={19} color={colors.primary} />
                </View>
                <View style={styles.pilarBody}>
                  <Text style={styles.pilarTitle}>{pilar.titulo}</Text>
                  <Text style={styles.pilarDesc}>{pilar.desc}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* CTA */}
        <View style={styles.section}>
          <View style={styles.ctaCard}>
            <Text style={styles.ctaTitle}>
              Precisa de ajuda ou quer divulgar o seu trabalho?
            </Text>
            <Text style={styles.ctaDesc}>
              Explore as categorias disponíveis ou crie o seu perfil em minutos.
            </Text>

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={onNavigateTrabalhadores}
              activeOpacity={0.86}
            >
              <Briefcase size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Explorar serviços</Text>
              <ArrowRight size={17} color="#DBEAFE" />
            </TouchableOpacity>

            {!isAuthenticated && onNavigateCadastro ? (
              <TouchableOpacity
                style={styles.accentBtn}
                onPress={onNavigateCadastro}
                activeOpacity={0.86}
              >
                <UserPlus size={18} color="#0B172A" />
                <Text style={styles.accentBtnText}>Criar conta grátis</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0B172A' },
  scroll: { flex: 1, backgroundColor: colors.background },
  container: { paddingBottom: 36 },
  heroSurface: {
    backgroundColor: '#0B172A',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: 8,
  },
  backRow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  backText: { color: '#93C5FD', fontSize: 13, fontWeight: '700' },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: '#0B172A',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '900',
    lineHeight: 29,
  },
  heroSubtitle: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  statNumber: { color: colors.primary, fontSize: 20, fontWeight: '900' },
  statLabel: { color: colors.text, fontSize: 12, fontWeight: '800' },
  statDesc: { color: colors.textMuted, fontSize: 11 },
  section: { paddingHorizontal: 16, marginTop: 16, gap: 10 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '900' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '900' },
  bodyText: { color: colors.textMuted, fontSize: 13, lineHeight: 20 },
  valuesWrap: { gap: 6, marginTop: 4 },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  valueText: { color: colors.text, fontSize: 12, fontWeight: '700' },
  missionCard: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 18,
    gap: 10,
  },
  missionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  missionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  missionTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  missionText: { color: '#EFF6FF', fontSize: 13, lineHeight: 19 },
  commitmentBox: {
    backgroundColor: 'rgba(11, 23, 42, 0.28)',
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  commitmentRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  commitmentLabel: {
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  commitmentText: { color: '#FFFFFF', fontSize: 12, lineHeight: 17 },
  pilarCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pilarIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pilarBody: { flex: 1, gap: 3 },
  pilarTitle: { color: colors.text, fontSize: 15, fontWeight: '800' },
  pilarDesc: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  ctaCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  ctaTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  ctaDesc: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  primaryBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  accentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    paddingVertical: 14,
    borderRadius: 14,
  },
  accentBtnText: { color: '#0B172A', fontSize: 14, fontWeight: '900' },
});
