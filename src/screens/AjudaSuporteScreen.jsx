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
  MessageCircle,
  Phone,
  Mail,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  FileText,
  Clock,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import AppHeader from '../components/AppHeader';

const SUPORTE_TELEFONE = '+258847412240';
const SUPORTE_WHATSAPP_DIGITOS = '258847412240';
const SUPORTE_EMAIL = 'trabalhadorlivremz@gmail.com';
const HORARIO_ATENDIMENTO = 'Seg–Sáb, 08:00 – 18:00 (CAT)';

const FAQ_ITENS = [
  {
    id: 'contacto',
    pergunta: 'Como contacto um trabalhador?',
    resposta:
      'Abra o perfil do trabalhador na lista e utilize os botões de chamada ou WhatsApp. Toda a combinação de visita e preço é feita diretamente entre vocês.',
  },
  {
    id: 'comissao',
    pergunta: 'O Trabalhador Livre cobra comissão?',
    resposta:
      'Não. A plataforma foca-se na visibilidade de trabalhadores locais e independentes e não cobra percentagem sobre o valor combinado entre cliente e trabalhador.',
  },
  {
    id: 'promocao',
    pergunta: 'Como posso aparecer como trabalhador?',
    resposta:
      'Crie uma conta, entre em "Meu perfil" e envie o pedido de promoção para trabalhador. Após análise, o seu perfil passa a integrar o catálogo.',
  },
  {
    id: 'senha',
    pergunta: 'Esqueci a minha palavra-passe, o que faço?',
    resposta:
      'No ecrã de login, toque em recuperar palavra-passe e siga os passos enviados para o e-mail associado à sua conta.',
  },
  {
    id: 'avaliacao',
    pergunta: 'Como avalio um serviço?',
    resposta:
      'Inicie sessão na sua conta, abra o perfil do trabalhador com quem negociou e registe a sua avaliação para ajudar outros moradores em Quelimane.',
  },
  {
    id: 'denuncia',
    pergunta: 'Tive um problema com um perfil ou anúncio, como reporto?',
    resposta:
      'Use os cartões de WhatsApp ou e-mail acima indicando o nome do perfil e um breve resumo do ocorrido para que a equipa possa analisar.',
  },
];

const DICAS_SEGURANCA = [
  'Confirme o âmbito do serviço e o valor estimado antes do início.',
  'Prefira registar acordos importantes por mensagem no WhatsApp.',
  'Consulte as avaliações e a área de atuação antes de agendar.',
];

export default function AjudaSuporteScreen({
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
  const [abertoId, setAbertoId] = useState(FAQ_ITENS[0].id);

  const toggleFaq = (id) => {
    setAbertoId((atual) => (atual === id ? null : id));
  };

  const abrirLink = async (url, erroTitulo, erroMsg) => {
    try {
      const suportado = await Linking.canOpenURL(url);
      if (!suportado) {
        Alert.alert(erroTitulo, erroMsg);
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert(erroTitulo, erroMsg);
    }
  };

  const abrirWhatsApp = () => {
    const texto = encodeURIComponent(
      'Olá, preciso de ajuda no Trabalhador Livre.'
    );
    abrirLink(
      `https://wa.me/${SUPORTE_WHATSAPP_DIGITOS}?text=${texto}`,
      'WhatsApp indisponível',
      'Não foi possível abrir o WhatsApp neste dispositivo.'
    );
  };

  const abrirChamada = () => {
    abrirLink(
      `tel:${SUPORTE_TELEFONE}`,
      'Chamada indisponível',
      'Não foi possível iniciar a chamada telefónica.'
    );
  };

  const abrirEmail = () => {
    const assunto = encodeURIComponent('Suporte — Trabalhador Livre');
    abrirLink(
      `mailto:${SUPORTE_EMAIL}?subject=${assunto}`,
      'E-mail indisponível',
      'Não foi possível abrir o aplicativo de e-mail.'
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader
        activeRoute="ajuda"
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
        onNavigateAjuda={
          onNavigateAjuda ||
          (() => scrollRef.current?.scrollTo({ y: 0, animated: true }))
        }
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
            <Text style={styles.badgeText}>AJUDA E SUPORTE</Text>
          </View>

          <Text style={styles.heroTitle}>Como podemos ajudar?</Text>
          <Text style={styles.heroSubtitle}>
            Respostas rápidas e canais oficiais do Trabalhador Livre em
            Quelimane.
          </Text>

          <View style={styles.schedulePill}>
            <Clock size={14} color="#FCD34D" />
            <Text style={styles.scheduleText}>{HORARIO_ATENDIMENTO}</Text>
          </View>
        </View>

        {/* Contactos diretos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Falar com a equipa</Text>

          <TouchableOpacity
            style={styles.contactPrimaryCard}
            onPress={abrirWhatsApp}
            activeOpacity={0.86}
          >
            <View style={styles.whatsappIconBox}>
              <MessageCircle size={20} color="#0B172A" />
            </View>
            <View style={styles.contactBody}>
              <Text style={styles.contactPrimaryTitle}>WhatsApp de suporte</Text>
              <Text style={styles.contactPrimarySub}>{SUPORTE_TELEFONE}</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.contactRow}>
            <TouchableOpacity
              style={styles.contactCard}
              onPress={abrirChamada}
              activeOpacity={0.85}
            >
              <Phone size={18} color={colors.primary} />
              <Text style={styles.contactLabel}>Ligar</Text>
              <Text style={styles.contactMeta} numberOfLines={1}>
                {SUPORTE_TELEFONE}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.contactCard}
              onPress={abrirEmail}
              activeOpacity={0.85}
            >
              <Mail size={18} color={colors.primary} />
              <Text style={styles.contactLabel}>E-mail</Text>
              <Text style={styles.contactMeta} numberOfLines={1}>
                {SUPORTE_EMAIL}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* FAQ */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Perguntas frequentes</Text>

          {FAQ_ITENS.map((item) => {
            const aberta = abertoId === item.id;
            return (
              <View key={item.id} style={styles.faqCard}>
                <TouchableOpacity
                  style={styles.faqHeader}
                  onPress={() => toggleFaq(item.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.faqQuestion}>{item.pergunta}</Text>
                  {aberta ? (
                    <ChevronUp size={18} color={colors.primary} />
                  ) : (
                    <ChevronDown size={18} color={colors.textMuted} />
                  )}
                </TouchableOpacity>

                {aberta ? (
                  <Text style={styles.faqAnswer}>{item.resposta}</Text>
                ) : null}
              </View>
            );
          })}
        </View>

        {/* Segurança & Legal */}
        <View style={styles.section}>
          <View style={styles.safetyCard}>
            <View style={styles.safetyHeader}>
              <ShieldAlert size={18} color="#B45309" />
              <Text style={styles.safetyTitle}>Dicas rápidas de segurança</Text>
            </View>

            {DICAS_SEGURANCA.map((dica) => (
              <Text key={dica} style={styles.safetyItem}>
                • {dica}
              </Text>
            ))}

            {onNavigateTermos ? (
              <TouchableOpacity
                style={styles.termsBtn}
                onPress={onNavigateTermos}
                activeOpacity={0.85}
              >
                <FileText size={17} color={colors.primary} />
                <Text style={styles.termsBtnText}>Ler Termos e Condições</Text>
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
  schedulePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  scheduleText: { color: '#F8FAFC', fontSize: 12, fontWeight: '700' },
  section: { paddingHorizontal: 16, marginTop: 18, gap: 10 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '900' },
  contactPrimaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.accent,
    borderRadius: 18,
    padding: 15,
  },
  whatsappIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(11, 23, 42, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactBody: { flex: 1 },
  contactPrimaryTitle: { color: '#0B172A', fontSize: 15, fontWeight: '900' },
  contactPrimarySub: { color: '#0F172A', fontSize: 13, fontWeight: '700' },
  contactRow: { flexDirection: 'row', gap: 10 },
  contactCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  contactLabel: { color: colors.text, fontSize: 14, fontWeight: '800' },
  contactMeta: { color: colors.textMuted, fontSize: 11 },
  faqCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  faqQuestion: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '800' },
  faqAnswer: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  safetyCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  safetyHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  safetyTitle: { color: colors.text, fontSize: 15, fontWeight: '800' },
  safetyItem: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  termsBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 12,
    borderRadius: 14,
  },
  termsBtnText: { color: colors.primary, fontSize: 13, fontWeight: '800' },
});
