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
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  Check,
  Circle,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import AppHeader from '../components/AppHeader';
import * as apiModule from '../services/api';

const CODIGOS_PAIS = ['+258', '+27', '+265', '+255'];
const REDIRECT_DELAY_MS = 900;

export default function CadastroClienteScreen({
  usuarioLogado = null,
  user = null,
  userName = '',
  isAuthenticated = false,
  isTrabalhador = false,
  onVoltar,
  onIrParaLogin,
  onCadastroSucesso,
  onNavigateHome,
  onNavigateTrabalhadores,
  onNavigateMeuPerfil,
  onNavigateEntrar,
  onNavigateCadastro,
  onNavigateSobre,
  onNavigateAjuda,
  onNavigateTermos,
}) {
  const sessaoUsuario = usuarioLogado || user;
  const redirectTimerRef = useRef(null);
  const mountedRef = useRef(true);

  const [formData, setFormData] = useState({
    nome: '',
    paisContacto: '+258',
    telefone: '',
    email: '',
    senha: '',
    confirmarSenha: '',
  });

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmar, setMostrarConfirmar] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState('');
  const [mensagemErro, setMensagemErro] = useState('');
  const [erroSenhaFraca, setErroSenhaFraca] = useState(false);

  const limparRedirectTimer = () => {
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      limparRedirectTimer();
    };
  }, []);

  const setCampo = (campo, valor) => {
    setFormData((prev) => ({ ...prev, [campo]: valor }));
  };

  const validacaoSenha = useMemo(() => {
    const s = formData.senha || '';
    return {
      tamanhoMinimo: s.length >= 6,
      temMaiuscula: /[A-Z]/.test(s),
      temMinuscula: /[a-z]/.test(s),
    };
  }, [formData.senha]);

  const senhaForte = Object.values(validacaoSenha).every(Boolean);
  const senhasDiferentes =
    formData.senha !== '' &&
    formData.confirmarSenha !== '' &&
    formData.senha !== formData.confirmarSenha;

  const agendarConclusaoCadastro = (payloadSessao) => {
    limparRedirectTimer();
    redirectTimerRef.current = setTimeout(() => {
      redirectTimerRef.current = null;
      if (!mountedRef.current) return;
      if (onCadastroSucesso) {
        onCadastroSucesso(payloadSessao);
      } else if (onIrParaLogin) {
        onIrParaLogin();
      }
    }, REDIRECT_DELAY_MS);
  };

  const handleCadastrar = async () => {
    limparRedirectTimer();
    setMensagemSucesso('');
    setMensagemErro('');
    setErroSenhaFraca(false);

    const nomeLimpo = formData.nome.trim();
    const telefoneLimpo = formData.telefone.trim();
    const emailLimpo = formData.email.trim();

    if (nomeLimpo.length < 2) {
      setMensagemErro('Informe o seu nome completo.');
      return;
    }
    if (!telefoneLimpo && !emailLimpo) {
      setMensagemErro('Informe pelo menos um contacto (telemóvel ou e-mail).');
      return;
    }
    if (!senhaForte) {
      setErroSenhaFraca(true);
      setMensagemErro('A palavra-passe não atende aos critérios de segurança.');
      return;
    }
    if (formData.senha !== formData.confirmarSenha) {
      setMensagemErro('As senhas não coincidem.');
      return;
    }

    const payload = {
      nome: nomeLimpo,
      paisContacto: formData.paisContacto,
      telefone: telefoneLimpo,
      email: emailLimpo,
      senha: formData.senha,
      role: 'cliente',
    };

    setCarregando(true);
    try {
      const registerFn =
        apiModule.cadastrarCliente ||
        apiModule.registrarUsuario ||
        apiModule.cadastrarProfissional ||
        apiModule.cadastrar;

      if (typeof registerFn === 'function') {
        const dados = await registerFn(payload);
        if (!mountedRef.current) return;

        const usuario =
          dados?.usuario || dados?.user || dados?.profissional || {};
        setMensagemSucesso(
          'Conta de cliente criada com sucesso. Pode ativar o perfil de trabalhador em Meu perfil.'
        );

        setFormData({
          nome: '',
          paisContacto: '+258',
          telefone: '',
          email: '',
          senha: '',
          confirmarSenha: '',
        });

        agendarConclusaoCadastro({
          token: dados?.token || null,
          usuario: {
            id: usuario?.id || `cli-${Date.now()}`,
            nome: usuario?.nome || nomeLimpo,
            contacto:
              usuario?.email ||
              usuario?.telefone ||
              emailLimpo ||
              telefoneLimpo,
            telefone: usuario?.telefone || telefoneLimpo,
            paisContacto: usuario?.paisContacto || formData.paisContacto,
            email: usuario?.email || emailLimpo,
            role: 'cliente',
            isTrabalhador: false,
            trabalhadorPerfil: null,
          },
        });
        return;
      }

      if (!mountedRef.current) return;
      setMensagemSucesso('Conta de cliente criada localmente.');
      agendarConclusaoCadastro({
        token: null,
        usuario: {
          id: `local-${Date.now()}`,
          nome: nomeLimpo,
          contacto: emailLimpo || telefoneLimpo,
          telefone: telefoneLimpo,
          paisContacto: formData.paisContacto,
          email: emailLimpo,
          role: 'cliente',
          isTrabalhador: false,
          trabalhadorPerfil: null,
        },
      });
    } catch (e) {
      if (!mountedRef.current) return;
      setMensagemErro(e?.message || 'Ocorreu um erro ao realizar o cadastro.');
    } finally {
      if (mountedRef.current) {
        setCarregando(false);
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader
        activeRoute="cadastro"
        isAuthenticated={Boolean(isAuthenticated || sessaoUsuario)}
        isTrabalhador={isTrabalhador}
        userName={userName}
        user={sessaoUsuario}
        onNavigateHome={onNavigateHome || onVoltar}
        onNavigateTrabalhadores={onNavigateTrabalhadores}
        onNavigateMeuPerfil={onNavigateMeuPerfil}
        onNavigateEntrar={onNavigateEntrar || onIrParaLogin}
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
              onPress={() => {
                limparRedirectTimer();
                onVoltar();
              }}
              activeOpacity={0.8}
            >
              <ArrowLeft size={16} color={colors.primary} />
              <Text style={styles.backText}>Voltar</Text>
            </TouchableOpacity>
          ) : null}

          {sessaoUsuario ? (
            <View style={styles.loggedCard}>
              <Text style={styles.loggedTitle}>Olá, {sessaoUsuario.nome}!</Text>
              <Text style={styles.loggedSub}>
                Você já está logado e pode continuar a sua gestão em Meu perfil.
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
                  Crie a sua conta de cliente grátis. Depois de entrar, poderá ativar o perfil de trabalhador em Meu perfil.
                </Text>
              </View>

              {mensagemSucesso ? (
                <View style={styles.successBox}>
                  <Text style={styles.successText}>{mensagemSucesso}</Text>
                </View>
              ) : null}

              {mensagemErro ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{mensagemErro}</Text>
                </View>
              ) : null}

              <View style={styles.card}>
                <Text style={styles.label}>Nome Completo</Text>
                <View style={styles.inputBox}>
                  <User size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="Ex: Joana Martins"
                    placeholderTextColor={colors.textMuted}
                    value={formData.nome}
                    onChangeText={(v) => setCampo('nome', v)}
                  />
                </View>

                <Text style={styles.label}>Contacto</Text>
                <View style={styles.phoneRow}>
                  <View style={styles.countryChips}>
                    {CODIGOS_PAIS.map((code) => {
                      const ativo = formData.paisContacto === code;
                      return (
                        <TouchableOpacity
                          key={code}
                          style={[styles.codeChip, ativo && styles.codeChipActive]}
                          onPress={() => setCampo('paisContacto', code)}
                        >
                          <Text style={[styles.codeText, ativo && styles.codeTextActive]}>
                            {code}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={[styles.inputBox, styles.phoneInputWrap]}>
                    <Phone size={17} color={colors.textMuted} />
                    <TextInput
                      style={styles.input}
                      placeholder="84xxxxxxx"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="phone-pad"
                      value={formData.telefone}
                      onChangeText={(v) => setCampo('telefone', v)}
                    />
                  </View>
                </View>

                <Text style={styles.label}>E-mail</Text>
                <View style={styles.inputBox}>
                  <Mail size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="Ex: seuemail@dominio.com"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={formData.email}
                    onChangeText={(v) => setCampo('email', v)}
                  />
                </View>

                <Text style={styles.label}>Palavra-passe</Text>
                <View style={styles.inputBox}>
                  <Lock size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!mostrarSenha}
                    value={formData.senha}
                    onChangeText={(v) => setCampo('senha', v)}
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

                {formData.senha !== '' && (
                  <View style={styles.criteriaBox}>
                    {[
                      { ok: validacaoSenha.tamanhoMinimo, text: 'Mínimo de 6 caracteres' },
                      { ok: validacaoSenha.temMaiuscula, text: 'Pelo menos uma letra maiúscula' },
                      { ok: validacaoSenha.temMinuscula, text: 'Pelo menos uma letra minúscula' },
                    ].map((c) => (
                      <View key={c.text} style={styles.criteriaRow}>
                        {c.ok ? (
                          <Check size={13} color="#16A34A" />
                        ) : (
                          <Circle size={12} color={colors.textMuted} />
                        )}
                        <Text style={[styles.criteriaText, c.ok && styles.criteriaOk]}>
                          {c.text}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                <Text style={styles.label}>Confirmar Palavra-passe</Text>
                <View style={styles.inputBox}>
                  <Lock size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!mostrarConfirmar}
                    value={formData.confirmarSenha}
                    onChangeText={(v) => setCampo('confirmarSenha', v)}
                  />
                  <TouchableOpacity
                    onPress={() => setMostrarConfirmar((prev) => !prev)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    {mostrarConfirmar ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                </View>

                {senhasDiferentes ? (
                  <Text style={styles.inlineError}>As senhas não coincidem</Text>
                ) : null}
                {erroSenhaFraca ? (
                  <Text style={styles.inlineError}>
                    A palavra-passe não atende aos critérios de segurança.
                  </Text>
                ) : null}

                <TouchableOpacity
                  style={[styles.primaryBtn, carregando && styles.btnDisabled]}
                  onPress={handleCadastrar}
                  disabled={carregando}
                  activeOpacity={0.86}
                >
                  {carregando ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <UserPlus size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>Concluir Cadastro</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>Já tem uma conta?</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  limparRedirectTimer();
                  (onIrParaLogin || onNavigateEntrar)?.();
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.secondaryBtnText}>Fazer Login</Text>
              </TouchableOpacity>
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
  content: { padding: 16, gap: 12, paddingBottom: 34 },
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
  subtitle: {
    fontSize: 12.5,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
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
  successBox: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 14,
    padding: 12,
  },
  successText: {
    color: '#065F46',
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    padding: 12,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 9,
  },
  label: { fontSize: 12, fontWeight: '700', color: colors.text, marginTop: 2 },
  phoneRow: { gap: 8 },
  countryChips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  codeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  codeChipActive: { backgroundColor: '#0B172A', borderColor: '#0B172A' },
  codeText: { fontSize: 12, fontWeight: '700', color: colors.text },
  codeTextActive: { color: '#FFFFFF' },
  phoneInputWrap: { flex: 1 },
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
  criteriaBox: { gap: 4, paddingLeft: 4, paddingVertical: 2 },
  criteriaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  criteriaText: { fontSize: 11.5, color: colors.textMuted },
  criteriaOk: { color: '#16A34A', fontWeight: '600' },
  inlineError: { fontSize: 12, color: '#B91C1C', fontWeight: '700' },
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
  secondaryBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  secondaryBtnText: { color: colors.text, fontWeight: '800', fontSize: 13 },
});
