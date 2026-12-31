import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Linking,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  CheckCircle2,
  Key,
  Eye,
  EyeOff,
  Check,
  Circle,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import AppHeader from '../components/AppHeader';
import {
  verificarContaRecuperacao,
  solicitarRecuperacaoSenha,
  redefinirSenha,
} from '../services/api';

export default function RecuperarSenhaScreen({
  user = null,
  userName = '',
  isAuthenticated = false,
  isTrabalhador = false,
  onVoltar,
  onIrParaLogin,
  onNavigateHome,
  onNavigateTrabalhadores,
  onNavigateMeuPerfil,
  onNavigateEntrar,
  onNavigateCadastro,
  onNavigateSobre,
  onNavigateAjuda,
  onNavigateTermos,
}) {
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);

  // 'VERIFICAR' | 'ENVIAR' | 'REENVIAR' | 'CODIGO' | 'REDEFINIR' | 'CONCLUIDO'
  const [fase, setFase] = useState('VERIFICAR');
  const [carregando, setCarregando] = useState(false);
  const [notificacao, setNotificacao] = useState({ tipo: '', mensagem: '' });

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const validacaoSenha = useMemo(() => {
    const s = novaSenha || '';
    return {
      tamanhoMinimo: s.length >= 6,
      temMaiuscula: /[A-Z]/.test(s),
      temMinuscula: /[a-z]/.test(s),
    };
  }, [novaSenha]);

  const senhaValida = Object.values(validacaoSenha).every(Boolean);
  const senhasDiferentes =
    novaSenha !== '' && confirmarSenha !== '' && novaSenha !== confirmarSenha;

  const limparNotificacao = () => {
    setNotificacao({ tipo: '', mensagem: '' });
  };

  const handleEmailChange = (valor) => {
    setEmail(valor);
    limparNotificacao();
    if (fase !== 'VERIFICAR') {
      setFase('VERIFICAR');
      setCodigo('');
      setNovaSenha('');
      setConfirmarSenha('');
    }
  };

  const handleCodigoChange = (valor) => {
    setCodigo(valor);
    limparNotificacao();
  };

  const handleVerificarConta = async () => {
    const emailLimpo = email.trim().toLowerCase();
    if (!emailLimpo) {
      setNotificacao({ tipo: 'erro', mensagem: 'Insira o seu e-mail.' });
      return;
    }

    setCarregando(true);
    limparNotificacao();
    try {
      const dados = await verificarContaRecuperacao(emailLimpo);
      if (!mountedRef.current) return;

      const jaTemPedidoValido = Boolean(
        dados?.pedidoAtivo ?? dados?.codigoAtivo ?? dados?.tokenAtivo
      );

      if (jaTemPedidoValido) {
        setFase('REENVIAR');
        setNotificacao({
          tipo: 'info',
          mensagem:
            'Já existe um código válido de 30 minutos para esta conta. Insira o código recebido ou reenvie.',
        });
      } else {
        setFase('ENVIAR');
        setNotificacao({
          tipo: 'sucesso',
          mensagem:
            'Conta confirmada. Envie o código de recuperação para o seu e-mail.',
        });
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setNotificacao({
        tipo: 'erro',
        mensagem: err?.message || 'Erro ao verificar a conta.',
      });
    } finally {
      if (mountedRef.current) {
        setCarregando(false);
      }
    }
  };

  const handleEnviarCodigo = async () => {
    const emailLimpo = email.trim().toLowerCase();
    setCarregando(true);
    limparNotificacao();
    try {
      await solicitarRecuperacaoSenha(emailLimpo);
      if (!mountedRef.current) return;
      setFase('CODIGO');
      setNotificacao({
        tipo: 'sucesso',
        mensagem:
          'Código enviado! Verifique a caixa de entrada ou o spam e insira o código abaixo.',
      });
    } catch (err) {
      if (!mountedRef.current) return;
      setNotificacao({
        tipo: 'erro',
        mensagem: err?.message || 'Erro ao enviar código de recuperação.',
      });
    } finally {
      if (mountedRef.current) {
        setCarregando(false);
      }
    }
  };

  const handleConfirmarCodigo = () => {
    if (!codigo.trim()) {
      setNotificacao({
        tipo: 'erro',
        mensagem: 'Insira o código de recuperação recebido por e-mail.',
      });
      return;
    }
    limparNotificacao();
    setFase('REDEFINIR');
  };

  const handleRedefinirSenha = async () => {
    const codigoLimpo = codigo.trim();
    if (!codigoLimpo) {
      setNotificacao({ tipo: 'erro', mensagem: 'Código de recuperação ausente.' });
      setFase('CODIGO');
      return;
    }
    if (!senhaValida) {
      setNotificacao({
        tipo: 'erro',
        mensagem:
          'A palavra-passe deve ter 6+ caracteres, 1 maiúscula e 1 minúscula.',
      });
      return;
    }
    if (senhasDiferentes) {
      setNotificacao({
        tipo: 'erro',
        mensagem: 'As palavras-passe não coincidem.',
      });
      return;
    }

    setCarregando(true);
    limparNotificacao();
    try {
      await redefinirSenha({
        email: email.trim().toLowerCase(),
        codigo: codigoLimpo,
        novaSenha,
      });
      if (!mountedRef.current) return;
      setCodigo('');
      setNovaSenha('');
      setConfirmarSenha('');
      setFase('CONCLUIDO');
      setNotificacao({
        tipo: 'sucesso',
        mensagem: 'Palavra-passe redefinida com sucesso! Já pode iniciar sessão.',
      });
    } catch (err) {
      if (!mountedRef.current) return;
      setNotificacao({
        tipo: 'erro',
        mensagem: err?.message || 'Código inválido ou expirado.',
      });
    } finally {
      if (mountedRef.current) {
        setCarregando(false);
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader
        activeRoute="recuperar"
        isAuthenticated={Boolean(isAuthenticated || user)}
        isTrabalhador={isTrabalhador}
        userName={userName}
        user={user}
        onNavigateHome={onNavigateHome || onVoltar}
        onNavigateTrabalhadores={onNavigateTrabalhadores}
        onNavigateMeuPerfil={onNavigateMeuPerfil}
        onNavigateEntrar={onNavigateEntrar || onIrParaLogin || onVoltar}
        onNavigateCadastro={onNavigateCadastro}
        onNavigateSobre={onNavigateSobre}
        onNavigateAjuda={onNavigateAjuda}
        onNavigateTermos={onNavigateTermos}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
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

          {user ? (
            <View style={styles.loggedCard}>
              <CheckCircle2 size={24} color="#059669" />
              <Text style={styles.loggedTitle}>Olá, {user.nome}!</Text>
              <Text style={styles.loggedSub}>
                Você está logado e pode continuar a sua gestão.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.brandBox}>
                <View style={styles.tlBadge}>
                  <Text style={styles.tlText}>TL</Text>
                </View>
                <Text style={styles.brandTitle}>
                  Trabalhador <Text style={{ color: colors.primary }}>Livre</Text>
                </Text>
                <Text style={styles.subtitle}>Recuperação de Acesso por código</Text>
              </View>

              <View style={styles.card}>
                <Text style={styles.label}>Insira o seu e-mail</Text>
                <View style={styles.inputBox}>
                  <Mail size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="seuemail@gmail.com"
                    placeholderTextColor={colors.textMuted}
                    value={email}
                    onChangeText={handleEmailChange}
                    editable={!carregando && fase !== 'CONCLUIDO'}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                {(fase === 'CODIGO' || fase === 'REDEFINIR' || fase === 'REENVIAR') && (
                  <>
                    <Text style={styles.label}>Código de recuperação</Text>
                    <View style={styles.inputBox}>
                      <Key size={18} color={colors.textMuted} />
                      <TextInput
                        style={styles.input}
                        placeholder="Ex: 482910"
                        placeholderTextColor={colors.textMuted}
                        value={codigo}
                        onChangeText={handleCodigoChange}
                        editable={!carregando && fase !== 'CONCLUIDO'}
                        keyboardType="number-pad"
                        maxLength={6}
                      />
                    </View>
                  </>
                )}

                {fase === 'REDEFINIR' && (
                  <>
                    <Text style={styles.label}>Nova palavra-passe</Text>
                    <View style={styles.inputBox}>
                      <Key size={18} color={colors.textMuted} />
                      <TextInput
                        style={styles.input}
                        placeholder="Digite a nova palavra-passe"
                        placeholderTextColor={colors.textMuted}
                        secureTextEntry={!mostrarSenha}
                        value={novaSenha}
                        onChangeText={(v) => {
                          setNovaSenha(v);
                          limparNotificacao();
                        }}
                      />
                      <TouchableOpacity
                        onPress={() => setMostrarSenha((prev) => !prev)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        {mostrarSenha ? (
                          <EyeOff size={18} color={colors.textMuted} />
                        ) : (
                          <Eye size={18} color={colors.textMuted} />
                        )}
                      </TouchableOpacity>
                    </View>

                    {novaSenha !== '' && (
                      <View style={styles.criteriaBox}>
                        {[
                          { ok: validacaoSenha.tamanhoMinimo, text: 'Mínimo de 6 caracteres' },
                          { ok: validacaoSenha.temMaiuscula, text: 'Pelo menos uma letra maiúscula' },
                          { ok: validacaoSenha.temMinuscula, text: 'Pelo menos uma letra minúscula' },
                        ].map((item) => (
                          <View key={item.text} style={styles.criteriaRow}>
                            {item.ok ? (
                              <Check size={13} color="#16A34A" />
                            ) : (
                              <Circle size={12} color={colors.textMuted} />
                            )}
                            <Text style={[styles.criteriaText, item.ok && styles.criteriaOk]}>
                              {item.text}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}

                    <Text style={styles.label}>Confirmar palavra-passe</Text>
                    <View style={styles.inputBox}>
                      <Key size={18} color={colors.textMuted} />
                      <TextInput
                        style={styles.input}
                        placeholder="Repita a nova palavra-passe"
                        placeholderTextColor={colors.textMuted}
                        secureTextEntry={!mostrarSenha}
                        value={confirmarSenha}
                        onChangeText={(v) => {
                          setConfirmarSenha(v);
                          limparNotificacao();
                        }}
                      />
                    </View>
                    {senhasDiferentes && (
                      <Text style={styles.inlineError}>As palavras-passe não coincidem.</Text>
                    )}
                  </>
                )}

                {notificacao.mensagem ? (
                  <View
                    style={[
                      styles.noticeBox,
                      notificacao.tipo === 'sucesso'
                        ? styles.noticeSuccess
                        : notificacao.tipo === 'info'
                          ? styles.noticeInfo
                          : styles.noticeError,
                    ]}
                  >
                    {notificacao.tipo === 'sucesso' && (
                      <CheckCircle size={16} color="#065F46" />
                    )}
                    {notificacao.tipo === 'info' && (
                      <RefreshCw size={16} color="#92400E" />
                    )}
                    {notificacao.tipo === 'erro' && (
                      <AlertCircle size={16} color="#B91C1C" />
                    )}
                    <Text
                      style={[
                        styles.noticeText,
                        notificacao.tipo === 'sucesso'
                          ? styles.textSuccess
                          : notificacao.tipo === 'info'
                            ? styles.textInfo
                            : styles.textError,
                      ]}
                    >
                      {notificacao.mensagem}
                    </Text>
                  </View>
                ) : null}

                {fase === 'VERIFICAR' && (
                  <TouchableOpacity
                    style={[styles.primaryBtn, carregando && styles.disabled]}
                    onPress={handleVerificarConta}
                    disabled={carregando}
                    activeOpacity={0.86}
                  >
                    {carregando ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Text style={styles.primaryBtnText}>Verificar conta</Text>
                        <ArrowRight size={17} color="#FFFFFF" />
                      </>
                    )}
                  </TouchableOpacity>
                )}

                {fase === 'ENVIAR' && (
                  <TouchableOpacity
                    style={[styles.primaryBtn, carregando && styles.disabled]}
                    onPress={handleEnviarCodigo}
                    disabled={carregando}
                    activeOpacity={0.86}
                  >
                    {carregando ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Mail size={17} color="#FFFFFF" />
                        <Text style={styles.primaryBtnText}>Enviar código</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}

                {fase === 'REENVIAR' && (
                  <View style={styles.stackActions}>
                    <TouchableOpacity
                      style={[styles.primaryBtn, carregando && styles.disabled]}
                      onPress={handleConfirmarCodigo}
                      disabled={carregando}
                      activeOpacity={0.86}
                    >
                      <Text style={styles.primaryBtnText}>Continuar com código</Text>
                      <ArrowRight size={17} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.amberBtn, carregando && styles.disabled]}
                      onPress={handleEnviarCodigo}
                      disabled={carregando}
                      activeOpacity={0.86}
                    >
                      <RefreshCw size={16} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>Reenviar código</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {fase === 'CODIGO' && (
                  <View style={styles.stackActions}>
                    <TouchableOpacity
                      style={[styles.primaryBtn, carregando && styles.disabled]}
                      onPress={handleConfirmarCodigo}
                      disabled={carregando}
                      activeOpacity={0.86}
                    >
                      <Text style={styles.primaryBtnText}>Validar código</Text>
                      <ArrowRight size={17} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.secondaryBtn}
                      onPress={handleEnviarCodigo}
                      disabled={carregando}
                    >
                      <Text style={styles.secondaryBtnText}>Reenviar código</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {fase === 'REDEFINIR' && (
                  <TouchableOpacity
                    style={[styles.primaryBtn, carregando && styles.disabled]}
                    onPress={handleRedefinirSenha}
                    disabled={carregando}
                    activeOpacity={0.86}
                  >
                    {carregando ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Text style={styles.primaryBtnText}>Alterar palavra-passe</Text>
                        <ArrowRight size={17} color="#FFFFFF" />
                      </>
                    )}
                  </TouchableOpacity>
                )}

                {fase === 'CONCLUIDO' && (
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={onIrParaLogin || onVoltar}
                    activeOpacity={0.86}
                  >
                    <Text style={styles.primaryBtnText}>Ir para o login</Text>
                    <ArrowRight size={17} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.supportBox}>
                <Text style={styles.supportText}>Precisa de ajuda com a sua conta?</Text>
                <TouchableOpacity
                  onPress={() => Linking.openURL('https://wa.me/258847412240')}
                >
                  <Text style={styles.supportLink}>Fale com o suporte no WhatsApp</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0B172A' },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, gap: 14, paddingBottom: 34 },
  backRow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  backText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  brandBox: { alignItems: 'center', gap: 4, marginTop: 4 },
  tlBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tlText: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  brandTitle: { fontSize: 22, fontWeight: '900', color: colors.text },
  subtitle: { fontSize: 12.5, color: colors.textMuted, fontWeight: '600' },
  loggedCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    gap: 5,
  },
  loggedTitle: { fontSize: 17, fontWeight: '900', color: '#065F46' },
  loggedSub: { fontSize: 12.5, color: '#047857', textAlign: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  label: { fontSize: 12, fontWeight: '700', color: colors.text, marginTop: 2 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  input: { flex: 1, fontSize: 14, color: colors.text, paddingVertical: 11 },
  criteriaBox: { gap: 4, paddingLeft: 4 },
  criteriaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  criteriaText: { fontSize: 11.5, color: colors.textMuted },
  criteriaOk: { color: '#16A34A', fontWeight: '600' },
  inlineError: { fontSize: 12, color: '#B91C1C', fontWeight: '700' },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 13,
    borderWidth: 1,
  },
  noticeSuccess: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  noticeInfo: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
  noticeError: { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' },
  noticeText: { flex: 1, fontSize: 12, fontWeight: '600', lineHeight: 17 },
  textSuccess: { color: '#065F46' },
  textInfo: { color: '#92400E' },
  textError: { color: '#B91C1C' },
  stackActions: { gap: 8, marginTop: 2 },
  primaryBtn: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  amberBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#D97706',
    paddingVertical: 13,
    borderRadius: 14,
  },
  secondaryBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  secondaryBtnText: { color: colors.text, fontWeight: '800', fontSize: 13 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14.5 },
  disabled: { opacity: 0.65 },
  supportBox: { alignItems: 'center', gap: 2, marginTop: 2 },
  supportText: { fontSize: 12, color: colors.textMuted },
  supportLink: { fontSize: 12.5, color: colors.primary, fontWeight: '700' },
});
