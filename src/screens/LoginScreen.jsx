import React, { useEffect, useRef, useState } from 'react';
import { sanitizarErroUsuario } from '../utils/errorMessages';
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
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Check,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import AppHeader from '../components/AppHeader';
import * as apiModule from '../services/api';

export default function LoginScreen({
  user = null,
  userName = '',
  isAuthenticated = false,
  isTrabalhador = false,
  motivoBloqueio = '',
  onVoltar,
  onIrParaCadastro,
  onIrParaRecuperarSenha,
  onLoginSucesso,
  onNavigateHome,
  onNavigateTrabalhadores,
  onNavigateMeuPerfil,
  onNavigateEntrar,
  onNavigateCadastro,
  onNavigateSobre,
  onNavigateAjuda,
  onNavigateTermos,
}) {
  const [formData, setFormData] = useState({ login: '', senha: '' });
  const [lembrar, setLembrar] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState({ error: '', tipo: '' });

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleRecuperarSenha = () => {
    if (typeof onIrParaRecuperarSenha === 'function') {
      onIrParaRecuperarSenha();
      return;
    }
    Alert.alert(
      'Recuperar senha',
      'O ecrã de recuperação de senha ainda não foi ligado no App.js.'
    );
  };

  const handleSubmit = async () => {
    setCarregando(true);
    setErro({ error: '', tipo: '' });

    const loginLimpo = formData.login.trim();
    if (!loginLimpo) {
      setErro({ error: 'Informe o telemóvel ou e-mail.', tipo: '1' });
      setCarregando(false);
      return;
    }
    if (!formData.senha) {
      setErro({ error: 'Informe a palavra-passe.', tipo: '2' });
      setCarregando(false);
      return;
    }

    try {
      const loginFn =
        apiModule.loginUsuario ||
        apiModule.entrarConta ||
        apiModule.login;

      if (typeof loginFn === 'function') {
        const dados = await loginFn({
          login: loginLimpo,
          senha: formData.senha,
        });
        if (!mountedRef.current) return;

        const conta =
          dados?.usuario || dados?.user || dados?.profissional || dados || {};
        const roleBruto = String(
          conta?.role ||
            conta?.tipo ||
            conta?.tipo_conta ||
            conta?.perfil ||
            ''
        )
          .trim()
          .toLowerCase();

        const isAdmin =
          roleBruto === 'admin' ||
          Boolean(conta?.isAdmin) ||
          Boolean(conta?.is_admin);

        const isTrab = Boolean(
          isAdmin ||
            conta?.isTrabalhador ||
            conta?.trabalhador_ativo ||
            conta?.is_trabalhador ||
            ['profissional', 'trabalhador', 'worker', 'pro'].includes(
              roleBruto
            ) ||
            String(conta?.pedido_promocao || '').toLowerCase() === 'aprovado'
        );

        const roleNormalizado = isAdmin
          ? 'admin'
          : isTrab
            ? 'profissional'
            : 'cliente';

        onLoginSucesso &&
          onLoginSucesso(
            {
              ...conta,
              id: conta?.id || `user-${Date.now()}`,
              nome: conta?.nome || loginLimpo,
              contacto: conta?.email || conta?.telefone || loginLimpo,
              role: roleNormalizado,
              pedido_promocao: isTrab
                ? 'aprovado'
                : conta?.pedido_promocao || 'nenhum',
              isTrabalhador: isTrab,
              trabalhadorPerfil: conta?.trabalhadorPerfil || null,
            },
            dados?.token || dados?.accessToken || null,
            lembrar
          );
        return;
      }

      if (!mountedRef.current) return;
      const nomeDerivado = loginLimpo.includes('@')
        ? loginLimpo.split('@')[0]
        : loginLimpo;

      onLoginSucesso &&
        onLoginSucesso(
          {
            id: `local-${Date.now()}`,
            nome: nomeDerivado,
            contacto: loginLimpo,
            role: 'cliente',
            isTrabalhador: false,
            trabalhadorPerfil: null,
          },
          null,
          lembrar
        );
    } catch (err) {
      if (!mountedRef.current) return;
      if (__DEV__) {
        console.warn('[LOGIN ERR]', err);
      }
      setErro({
        error: sanitizarErroUsuario(
          err,
          'Não foi possível iniciar sessão. Verifique os dados ou tente mais tarde.'
        ),
        tipo: err?.tipo || '0',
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
        activeRoute="login"
        isAuthenticated={Boolean(isAuthenticated || user)}
        isTrabalhador={isTrabalhador}
        userName={userName}
        user={user}
        onNavigateHome={onNavigateHome || onVoltar}
        onNavigateTrabalhadores={onNavigateTrabalhadores}
        onNavigateMeuPerfil={onNavigateMeuPerfil}
        onNavigateEntrar={onNavigateEntrar}
        onNavigateCadastro={onNavigateCadastro || onIrParaCadastro}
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
                <Text style={styles.subtitle}>
                  Aceda à sua conta para gerir o seu perfil e ver contactos diretos.
                </Text>
              </View>

              {motivoBloqueio ? (
                <View style={styles.noticeBox}>
                  <Text style={styles.noticeText}>
                    É necessário ter uma conta ativa para {motivoBloqueio}.
                  </Text>
                </View>
              ) : null}

              {erro?.error && erro.tipo === '0' ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{erro.error}</Text>
                </View>
              ) : null}

              <View style={styles.card}>
                <Text style={styles.label}>Número de Telemóvel ou E-mail</Text>
                <View style={styles.inputBox}>
                  <Phone size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="Ex: +258 84 000 0000"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    value={formData.login}
                    onChangeText={(v) => {
                      setFormData((p) => ({ ...p, login: v }));
                      if (erro.tipo === '1' || erro.tipo === '0') {
                        setErro({ error: '', tipo: '' });
                      }
                    }}
                  />
                </View>
                {erro?.tipo === '1' ? (
                  <Text style={styles.inlineError}>{erro.error}</Text>
                ) : null}

                <View style={styles.passwordLabelRow}>
                  <Text style={styles.label}>Palavra-passe</Text>
                  <TouchableOpacity
                    onPress={handleRecuperarSenha}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.forgotLink}>Esqueceu?</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.inputBox}>
                  <Lock size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!mostrarSenha}
                    value={formData.senha}
                    onChangeText={(v) => {
                      setFormData((p) => ({ ...p, senha: v }));
                      if (erro.tipo === '2' || erro.tipo === '0') {
                        setErro({ error: '', tipo: '' });
                      }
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
                {erro?.tipo === '2' ? (
                  <Text style={styles.inlineError}>{erro.error}</Text>
                ) : null}

                <TouchableOpacity
                  style={styles.rememberRow}
                  onPress={() => setLembrar((prev) => !prev)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.checkbox, lembrar && styles.checkboxActive]}>
                    {lembrar ? <Check size={12} color="#FFFFFF" /> : null}
                  </View>
                  <Text style={styles.rememberText}>Manter sessão iniciada</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.primaryBtn, carregando && styles.btnDisabled]}
                  onPress={handleSubmit}
                  disabled={carregando}
                  activeOpacity={0.86}
                >
                  {carregando ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.primaryBtnText}>Entrar</Text>
                      <ArrowRight size={17} color="#FFFFFF" />
                    </>
                  )}
                </TouchableOpacity>

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>Ainda não tem conta?</Text>
                  <View style={styles.dividerLine} />
                </View>

                <TouchableOpacity
                  style={styles.registerBtn}
                  onPress={onIrParaCadastro || onNavigateCadastro}
                  activeOpacity={0.85}
                >
                  <Text style={styles.registerBtnText}>Criar conta de cliente</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.supportBox}>
                <Text style={styles.supportText}>Precisa de ajuda com o seu cadastro?</Text>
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
  content: { padding: 18, gap: 12, paddingBottom: 34 },
  backRow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  backText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  brandBox: { alignItems: 'center', gap: 4, marginBottom: 4 },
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
  subtitle: { fontSize: 12.5, color: colors.textMuted, textAlign: 'center', lineHeight: 18 },
  loggedCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    gap: 4,
  },
  loggedTitle: { fontSize: 17, fontWeight: '900', color: '#065F46' },
  loggedSub: { fontSize: 12.5, color: '#047857', textAlign: 'center' },
  noticeBox: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 14,
    padding: 12,
  },
  noticeText: { color: '#1E40AF', fontSize: 12.5, fontWeight: '700', textAlign: 'center' },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    padding: 12,
  },
  errorText: { color: '#B91C1C', fontSize: 12.5, fontWeight: '700', textAlign: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 9,
  },
  label: { fontSize: 12, fontWeight: '700', color: colors.text, marginTop: 2 },
  passwordLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  forgotLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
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
  inlineError: { fontSize: 12, color: '#B91C1C', fontWeight: '700' },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  rememberText: { fontSize: 12.5, color: colors.textMuted, fontWeight: '600' },
  primaryBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14.5 },
  btnDisabled: { opacity: 0.7 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 12, color: colors.textMuted },
  registerBtn: {
    backgroundColor: '#ECFEFF',
    borderWidth: 1,
    borderColor: '#A5F3FC',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  registerBtnText: { color: '#0E7490', fontWeight: '800', fontSize: 13 },
  supportBox: { alignItems: 'center', gap: 2, marginTop: 4 },
  supportText: { fontSize: 12, color: colors.textMuted },
  supportLink: { fontSize: 12.5, color: colors.primary, fontWeight: '700' },
});
