import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { X, Check, Send } from 'lucide-react-native';
import { colors } from '../theme/colors';
import * as apiModule from '../services/api';

const MENSAGEM_LOGIN_AVALIACAO =
  'deve iniciar sessão para submeter avaliação do trabalhador';

const OPCOES_CLASSIFICACAO = [
  { nome: 'Péssimo', pontos: -1 },
  { nome: 'Normal', pontos: 2 },
  { nome: 'Bom', pontos: 3 },
  { nome: 'Excelente', pontos: 4 },
];

const AUTO_CLOSE_MS = 1600;

function obterApiBase() {
  const raw =
    apiModule.API_URL ||
    process.env.EXPO_PUBLIC_API_URL ||
    'https://trabalhador-livre-api.onrender.com';
  return String(raw).replace(/\/+$/, '');
}

export default function AvaliarTrabalhadorModal({
  visible = false,
  trabalhador = null,
  usuario = null,
  token = null,
  isAuthenticated = false,
  onClose,
  onSolicitarLogin,
  onAvaliacaoEnviada,
}) {
  const [opcaoSelecionada, setOpcaoSelecionada] = useState(null);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState('');
  const [mensagemErro, setMensagemErro] = useState('');

  const fecharTimerRef = useRef(null);
  const mountedRef = useRef(true);

  const trabalhadorId = useMemo(
    () => trabalhador?.id ?? trabalhador?._id ?? null,
    [trabalhador]
  );

  const limparTimerFecho = () => {
    if (fecharTimerRef.current) {
      clearTimeout(fecharTimerRef.current);
      fecharTimerRef.current = null;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      limparTimerFecho();
    };
  }, []);

  useEffect(() => {
    if (visible) {
      limparTimerFecho();
      setMensagemSucesso('');
      setMensagemErro('');
    }
    return () => {
      limparTimerFecho();
    };
  }, [visible]);

  const handleFecharManual = () => {
    limparTimerFecho();
    onClose?.();
  };

  const alternarOpcao = (opcao) => {
    setMensagemErro('');
    setOpcaoSelecionada((atual) =>
      atual?.nome === opcao.nome ? null : opcao
    );
  };

  const handleSubmeter = async () => {
    limparTimerFecho();
    setMensagemSucesso('');
    setMensagemErro('');

    if (!isAuthenticated) {
      onClose?.();
      onSolicitarLogin?.(MENSAGEM_LOGIN_AVALIACAO);
      return;
    }

    if (!trabalhadorId) {
      setMensagemErro('Trabalhador inválido para avaliação.');
      return;
    }

    if (!opcaoSelecionada) {
      setMensagemErro('Selecione uma classificação antes de submeter.');
      return;
    }

    const comentarioLimpo = comentario.trim();
    if (!comentarioLimpo) {
      setMensagemErro('Escreva um breve comentário sobre o serviço.');
      return;
    }

    const payload = {
      classificacao: opcaoSelecionada.nome,
      ponto: opcaoSelecionada.pontos,
      comentario: comentarioLimpo,
      profissional: trabalhadorId,
      trabalhador_id: trabalhadorId,
      nome: usuario?.nome || usuario?.name || '',
      email: usuario?.email || '',
      contacto: usuario?.telefone || usuario?.phone || '',
    };

    setEnviando(true);
    try {
      let dados = null;

      if (typeof apiModule.enviarAvaliacao === 'function') {
        dados = await apiModule.enviarAvaliacao(payload, token);
      } else {
        const apiBase = obterApiBase();
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch(`${apiBase}/api/avaliacoes`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        dados = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            dados?.error ||
              dados?.mensagem ||
              'Não foi possível enviar a avaliação.'
          );
        }
      }

      if (!mountedRef.current) return;

      setMensagemSucesso(
        'Obrigado pelo seu feedback. A sua avaliação ajuda outros clientes.'
      );
      setOpcaoSelecionada(null);
      setComentario('');

      onAvaliacaoEnviada?.(dados, trabalhador);

      fecharTimerRef.current = setTimeout(() => {
        fecharTimerRef.current = null;
        if (mountedRef.current) {
          onClose?.();
        }
      }, AUTO_CLOSE_MS);
    } catch (err) {
      if (!mountedRef.current) return;
      const msgOffline = err?.isOffline
        ? 'Sem ligação à internet. O seu comentário foi mantido para tentar novamente.'
        : null;
      setMensagemErro(
        msgOffline ||
          err?.message ||
          'Ocorreu uma falha ao submeter a avaliação.'
      );
    } finally {
      if (mountedRef.current) {
        setEnviando(false);
      }
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleFecharManual}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title} numberOfLines={1}>
                Avaliar {trabalhador?.nome || 'trabalhador'}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {trabalhador?.area || trabalhador?.profissao || 'Serviço local'}
                {trabalhador?.bairro ? ` • ${trabalhador.bairro}` : ''}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={handleFecharManual}
              accessibilityLabel="Fechar avaliação"
            >
              <X size={20} color="#E2E8F0" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {mensagemSucesso ? (
              <View style={styles.alertSuccess}>
                <Text style={styles.alertSuccessText}>{mensagemSucesso}</Text>
              </View>
            ) : null}

            {mensagemErro ? (
              <View style={styles.alertError}>
                <Text style={styles.alertErrorText}>{mensagemErro}</Text>
              </View>
            ) : null}

            <Text style={styles.sectionLabel}>
              Como classifica este trabalhador?
            </Text>
            <View style={styles.optionsGrid}>
              {OPCOES_CLASSIFICACAO.map((opcao) => {
                const marcada = opcaoSelecionada?.nome === opcao.nome;
                const pontoFmt =
                  opcao.pontos > 0 ? `+${opcao.pontos}` : `${opcao.pontos}`;
                return (
                  <TouchableOpacity
                    key={opcao.nome}
                    style={[
                      styles.optionCard,
                      marcada && styles.optionCardActive,
                    ]}
                    onPress={() => alternarOpcao(opcao)}
                    activeOpacity={0.85}
                  >
                    <View
                      style={[
                        styles.checkCircle,
                        marcada && styles.checkCircleActive,
                      ]}
                    >
                      {marcada ? <Check size={13} color="#FFFFFF" /> : null}
                    </View>
                    <View style={styles.optionTextWrap}>
                      <Text
                        style={[
                          styles.optionTitle,
                          marcada && styles.optionTitleActive,
                        ]}
                      >
                        {opcao.nome}
                      </Text>
                      <Text style={styles.optionPoints}>{pontoFmt} pts</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Comentário sobre o serviço</Text>
            <TextInput
              style={styles.textArea}
              value={comentario}
              onChangeText={setComentario}
              placeholder="Descreva pontualidade, acabamento e atendimento..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={[styles.submitBtn, enviando && styles.submitBtnDisabled]}
              onPress={handleSubmeter}
              disabled={enviando || Boolean(mensagemSucesso)}
              activeOpacity={0.88}
            >
              {enviando ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Send size={16} color="#FFFFFF" />
              )}
              <Text style={styles.submitBtnText}>
                {enviando ? 'A enviar...' : 'Submeter avaliação'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '86%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  header: {
    backgroundColor: '#0B172A',
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTextWrap: { flex: 1 },
  title: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  subtitle: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { backgroundColor: colors.background },
  bodyContent: { padding: 18, paddingBottom: 32, gap: 12 },
  alertSuccess: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 12,
    padding: 12,
  },
  alertSuccessText: { color: '#166534', fontSize: 12.5, fontWeight: '700' },
  alertError: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 12,
    padding: 12,
  },
  alertErrorText: { color: '#991B1B', fontSize: 12.5, fontWeight: '700' },
  sectionLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.text,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionCard: {
    width: '48.6%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 10,
  },
  optionCardActive: {
    backgroundColor: '#EFF6FF',
    borderColor: colors.primary,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionTextWrap: { flex: 1 },
  optionTitle: { fontSize: 12.5, fontWeight: '800', color: colors.text },
  optionTitleActive: { color: colors.primary },
  optionPoints: { fontSize: 10.5, color: colors.textMuted, fontWeight: '600' },
  textArea: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    minHeight: 104,
    fontSize: 13.5,
    color: colors.text,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: 14,
    marginTop: 4,
  },
  submitBtnDisabled: { opacity: 0.65 },
  submitBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
