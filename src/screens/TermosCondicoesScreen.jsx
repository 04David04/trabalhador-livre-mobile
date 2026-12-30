import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ShieldAlert,
  FileText,
  Eye,
  Handshake,
  BadgeDollarSign,
  UserCheck,
  MessageSquareWarning,
  HelpCircle,
  Info,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import AppHeader from '../components/AppHeader';

const SUPORTE_EMAIL = 'trabalhadorlivremz@gmail.com';
const SUPORTE_WHATSAPP_DIGITOS = '258847412240';

const CLAUSULAS = [
  {
    id: 'papel',
    icon: Eye,
    titulo: '1. Papel exclusivo da plataforma',
    texto:
      'O Trabalhador Livre atua estritamente como vitrine digital e meio de divulgação para trabalhadores independentes e locais. A plataforma não contrata serviços em nome de terceiros, não presta assistência técnica nem atua como agência, empregador ou fiador.',
  },
  {
    id: 'valores',
    icon: BadgeDollarSign,
    titulo: '2. Preços, orçamentos e pagamentos',
    texto:
      'Todos os valores, tabelas, taxas de deslocação, orçamentos, descontos, formas de pagamento e eventuais reembolsos são definidos livremente entre cliente e trabalhador. A plataforma não fixa preços, não intermedia cobranças nem retém comissões sobre as negociações.',
  },
  {
    id: 'comportamento',
    icon: Handshake,
    titulo: '3. Conduta e execução do serviço',
    texto:
      'A pontualidade, qualidade técnica, postura, ética de trabalho, segurança no local de trabalho e cumprimento do combinado são de inteira responsabilidade do trabalhador e do cliente. Qualquer conflito, dano material, atraso ou frustração deve ser tratado diretamente entre as partes.',
  },
  {
    id: 'perfis',
    icon: UserCheck,
    titulo: '4. Veracidade dos perfis e avaliações',
    texto:
      'Os trabalhadores são responsáveis pelas informações, fotos e áreas declaradas nos seus perfis. As avaliações refletem opiniões de utilizadores. Embora possamos remover conteúdos abusivos ou fraudulentos após análise, não garantimos certificação legal, licenciamento ou idoneidade absoluta de terceiros.',
  },
  {
    id: 'denuncias',
    icon: MessageSquareWarning,
    titulo: '5. Moderação, suspensão e alterações',
    texto:
      'Perfis que violem regras básicas de convivência, publiquem dados falsos ou pratiquem abusos podem ser ocultados ou removidos. Estes termos podem ser atualizados periodicamente; o uso contínuo do aplicativo implica concordância com a versão vigente.',
  },
];

export default function TermosCondicoesScreen({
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
  const [aceiteLocal, setAceiteLocal] = useState(false);

  const contactarEquipa = async (canal) => {
    const url =
      canal === 'whatsapp'
        ? `https://wa.me/${SUPORTE_WHATSAPP_DIGITOS}?text=${encodeURIComponent(
            'Olá, gostaria de falar sobre os Termos e Condições do Trabalhador Livre.'
          )}`
        : `mailto:${SUPORTE_EMAIL}?subject=${encodeURIComponent(
            'Termos e Condições — Trabalhador Livre'
          )}`;

    try {
      const ok = await Linking.canOpenURL(url);
      if (!ok) {
        Alert.alert('Canal indisponível', 'Não foi possível abrir este contacto.');
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Erro', 'Não foi possível iniciar o contacto.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader
        activeRoute="termos"
        isAuthenticated={isAuthenticated}
        isTrabalhador={isTrabalhador}
        userName={userName}
        user={user}
        onNavigateHome={onNavigateHome}
        onNavigateTrabalhadores={onNavigateTrabalhadores}
        onNavigateMeuPerfil={onNavigateMeuPerfil}
        onNavigateEntrar={onNavigateEntrar}
        onNavigateCadastro={onNavigateCadastro}
        onNavigateSobre={onNavigateSobre}
        onNavigateAjuda={onNavigateAjuda}
        onNavigateTermos={
          onNavigateTermos ||
          (() => scrollRef.current?.scrollTo({ y: 0, animated: true }))
        }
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
            <Text style={styles.badgeText}>TERMOS E CONDIÇÕES</Text>
          </View>

          <Text style={styles.heroTitle}>Regras de uso e isenção.</Text>
          <Text style={styles.heroSubtitle}>
            Atualizado para Quelimane • Uso direto entre cliente e trabalhador.
          </Text>
        </View>

        {/* Destaque principal de isenção de responsabilidade */}
        <View style={styles.section}>
          <View style={styles.disclaimerCard}>
            <View style={styles.disclaimerHeader}>
              <ShieldAlert size={20} color="#FCD34D" />
              <Text style={styles.disclaimerTitle}>
                Isenção total de responsabilidade
              </Text>
            </View>
            <Text style={styles.disclaimerLead}>
              O único papel do Trabalhador Livre é promover a visibilidade de
              trabalhadores locais e independentes.
            </Text>
            <Text style={styles.disclaimerBody}>
              Não assumimos qualquer responsabilidade pelo comportamento,
              idoneidade, competência, pontualidade, valores, preços, orçamentos
              ou resultados de qualquer serviço. Tudo o que é acordado ou
              executado é de inteira e exclusiva responsabilidade do cliente e do
              trabalhador.
            </Text>
          </View>
        </View>

        {/* Cláusulas */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cláusulas principais</Text>

          {CLAUSULAS.map((item) => {
            const Icon = item.icon;
            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.iconBox}>
                    <Icon size={18} color={colors.primary} />
                  </View>
                  <Text style={styles.cardTitle}>{item.titulo}</Text>
                </View>
                <Text style={styles.cardText}>{item.texto}</Text>
              </View>
            );
          })}
        </View>

        {/* Confirmação visual + atalhos */}
        <View style={styles.section}>
          <View style={styles.footerCard}>
            <TouchableOpacity
              style={styles.checkRow}
              onPress={() => setAceiteLocal((v) => !v)}
              activeOpacity={0.8}
            >
              <View
                style={[styles.checkbox, aceiteLocal && styles.checkboxActive]}
              >
                {aceiteLocal ? <Text style={styles.checkMark}>✓</Text> : null}
              </View>
              <Text style={styles.checkText}>
                Compreendo que a plataforma apenas divulga perfis e não se
                responsabiliza por preços, conduta ou acordos.
              </Text>
            </TouchableOpacity>

            <View style={styles.actionsRow}>
              {onNavigateAjuda ? (
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={onNavigateAjuda}
                  activeOpacity={0.85}
                >
                  <HelpCircle size={17} color={colors.primary} />
                  <Text style={styles.secondaryBtnText}>Ajuda e Suporte</Text>
                </TouchableOpacity>
              ) : null}

              {onNavigateSobre ? (
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={onNavigateSobre}
                  activeOpacity={0.85}
                >
                  <Info size={17} color={colors.primary} />
                  <Text style={styles.secondaryBtnText}>Sobre nós</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.contactRow}>
              <TouchableOpacity
                style={styles.ghostLink}
                onPress={() => contactarEquipa('whatsapp')}
              >
                <FileText size={15} color={colors.textMuted} />
                <Text style={styles.ghostLinkText}>Reportar via WhatsApp</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.ghostLink}
                onPress={() => contactarEquipa('email')}
              >
                <Text style={styles.ghostLinkText}>{SUPORTE_EMAIL}</Text>
              </TouchableOpacity>
            </View>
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
  heroTitle: { color: '#FFFFFF', fontSize: 23, fontWeight: '900', lineHeight: 29 },
  heroSubtitle: { color: '#CBD5E1', fontSize: 13, lineHeight: 20 },
  section: { paddingHorizontal: 16, marginTop: 16, gap: 10 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '900' },
  disclaimerCard: {
    backgroundColor: '#0B172A',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: colors.accent,
    gap: 8,
  },
  disclaimerHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  disclaimerTitle: { color: '#FDE68A', fontSize: 16, fontWeight: '900' },
  disclaimerLead: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', lineHeight: 20 },
  disclaimerBody: { color: '#E2E8F0', fontSize: 13, lineHeight: 20 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '800' },
  cardText: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  footerCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxActive: { backgroundColor: colors.primary },
  checkMark: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  checkText: { flex: 1, color: colors.text, fontSize: 12, lineHeight: 18 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 12,
    borderRadius: 14,
  },
  secondaryBtnText: { color: colors.primary, fontSize: 12, fontWeight: '800' },
  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  ghostLink: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4 },
  ghostLinkText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
});


