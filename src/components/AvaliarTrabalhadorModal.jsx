import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Linking,
  Alert,
  StyleSheet,
  Platform,
  ActivityIndicator,
  AppState,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import {
  Download,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react-native';
import { colors } from '../theme/colors';

export default function AtualizacaoAppModal({
  visible = false,
  obrigatoria = false,
  versaoNome = '',
  titulo = '',
  mensagem = '',
  apkUrl = '',
  onIgnorar,
  onConcluido,
}) {
  // 'idle' | 'baixando' | 'pronto' | 'instalando' | 'concluido' | 'erro'
  const [estado, setEstado] = useState('idle');
  const [progresso, setProgresso] = useState(0);
  const [arquivoLocalUri, setArquivoLocalUri] = useState('');
  const [erroMsg, setErroMsg] = useState('');

  const downloadResumableRef = useRef(null);
  const timeoutFecharRef = useRef(null);
  const aguardandoRetornoInstalacaoRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);

  const limparTimerFecho = () => {
    if (timeoutFecharRef.current) {
      clearTimeout(timeoutFecharRef.current);
      timeoutFecharRef.current = null;
    }
  };

  useEffect(() => {
    if (!visible) {
      limparTimerFecho();
      aguardandoRetornoInstalacaoRef.current = false;
      setEstado('idle');
      setProgresso(0);
      setArquivoLocalUri('');
      setErroMsg('');
      downloadResumableRef.current = null;
    }
  }, [visible]);

  useEffect(() => {
    return () => limparTimerFecho();
  }, []);

  // Quando o utilizador volta do instalador nativo do Android para o app
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;

      if (
        aguardandoRetornoInstalacaoRef.current &&
        (prev === 'background' || prev === 'inactive') &&
        nextState === 'active'
      ) {
        aguardandoRetornoInstalacaoRef.current = false;
        setEstado('concluido');
      }
    });

    return () => sub.remove();
  }, []);

  const abrirLinkExterno = async (url) => {
    try {
      const suportado = await Linking.canOpenURL(url);
      if (!suportado) {
        Alert.alert(
          'Link inválido',
          'Não foi possível abrir o endereço de download.'
        );
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Erro', 'Não foi possível iniciar o download da atualização.');
    }
  };

  const handleBaixar = async () => {
    const url = String(apkUrl || '').trim();
    if (!url) {
      Alert.alert(
        'Link indisponível',
        'O endereço da atualização ainda não foi configurado.'
      );
      return;
    }

    if (Platform.OS !== 'android') {
      await abrirLinkExterno(url);
      return;
    }

    limparTimerFecho();
    setErroMsg('');
    setProgresso(0);
    setEstado('baixando');

    try {
      const nomeLimpo = String(versaoNome || 'completa').replace(
        /[^a-zA-Z0-9._-]/g,
        '_'
      );
      const destino = `${FileSystem.cacheDirectory}trabalhador-livre-${nomeLimpo}.apk`;

      const info = await FileSystem.getInfoAsync(destino);
      if (info.exists) {
        await FileSystem.deleteAsync(destino, { idempotent: true });
      }

      const downloadResumable = FileSystem.createDownloadResumable(
        url,
        destino,
        {},
        (downloadProgress) => {
          const total = downloadProgress.totalBytesExpectedToWrite;
          const escrito = downloadProgress.totalBytesWritten;
          if (total > 0) {
            setProgresso(Math.min(100, Math.round((escrito / total) * 100)));
          }
        }
      );
      downloadResumableRef.current = downloadResumable;

      const resultado = await downloadResumable.downloadAsync();
      if (!resultado?.uri) {
        throw new Error('Download interrompido.');
      }

      setArquivoLocalUri(resultado.uri);
      setProgresso(100);
      setEstado('pronto');
    } catch (err) {
      setErroMsg(
        err?.message ||
          'Não foi possível descarregar o APK completo. Tenta novamente.'
      );
      setEstado('erro');
    }
  };

  const handleInstalar = async () => {
    const url = String(apkUrl || '').trim();
    if (!arquivoLocalUri) {
      if (url) await abrirLinkExterno(url);
      return;
    }

    setEstado('instalando');
    aguardandoRetornoInstalacaoRef.current = true;

    try {
      const IntentLauncher = await import('expo-intent-launcher');
      const contentUri = await FileSystem.getContentUriAsync(arquivoLocalUri);

      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: contentUri,
        flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
        type: 'application/vnd.android.package-archive',
      });

      // Se o instalador retornar sem backgroundar (ex.: diálogo cancelado/concluído)
      if (aguardandoRetornoInstalacaoRef.current) {
        aguardandoRetornoInstalacaoRef.current = false;
        setEstado('concluido');
      }
    } catch {
      aguardandoRetornoInstalacaoRef.current = false;
      setEstado('pronto');
      Alert.alert(
        'Abrir pelo navegador',
        'Não foi possível abrir o instalador automático. Deseja baixar/instalar pelo navegador?',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Abrir', onPress: () => abrirLinkExterno(url) },
        ]
      );
    }
  };

  const handleCancelarDownload = async () => {
    try {
      if (downloadResumableRef.current) {
        await downloadResumableRef.current.pauseAsync();
      }
    } catch {
      // Ignora falha ao pausar
    }
    setEstado('idle');
    setProgresso(0);
  };

  const handleOkConcluido = () => {
    limparTimerFecho();
    // Fecho curto após o clique em OK (a app nova já terá substituído o processo se instalou)
    timeoutFecharRef.current = setTimeout(() => {
      if (typeof onConcluido === 'function') {
        onConcluido();
      } else if (typeof onIgnorar === 'function') {
        onIgnorar();
      }
    }, 300);
  };

  const bloqueadoParaFechar =
    obrigatoria || estado === 'baixando' || estado === 'instalando';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!bloqueadoParaFechar && typeof onIgnorar === 'function') {
          onIgnorar();
        }
      }}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View
            style={[
              styles.iconWrap,
              obrigatoria &&
                estado !== 'pronto' &&
                estado !== 'concluido' &&
                styles.iconWrapWarn,
              (estado === 'pronto' || estado === 'concluido') &&
                styles.iconWrapSuccess,
            ]}
          >
            {estado === 'pronto' || estado === 'concluido' ? (
              <CheckCircle2 size={28} color="#15803D" />
            ) : obrigatoria ? (
              <AlertTriangle size={28} color="#B45309" />
            ) : (
              <Sparkles size={28} color={colors.primary} />
            )}
          </View>

          <Text style={styles.title}>
            {estado === 'concluido'
              ? 'Atualizado com sucesso'
              : estado === 'instalando'
                ? 'A instalar...'
                : estado === 'pronto'
                  ? 'Pronto para instalar'
                  : titulo ||
                    (obrigatoria
                      ? 'Atualização obrigatória'
                      : 'Nova versão disponível')}
          </Text>

          {versaoNome ? (
            <View style={styles.versionPill}>
              <Text style={styles.versionText}>APK completo · v{versaoNome}</Text>
            </View>
          ) : null}

          <Text style={styles.message}>
            {estado === 'concluido'
              ? 'Processo concluído. Toque em OK para fechar.'
              : estado === 'instalando'
                ? 'Conclua a instalação no ecrã do Android para atualizar o aplicativo.'
                : estado === 'pronto'
                  ? 'Download concluído. Toque em «Instalar» para substituir pela nova versão completa.'
                  : estado === 'erro'
                    ? erroMsg
                    : mensagem ||
                      (obrigatoria
                        ? 'Esta versão deixou de ser suportada. Baixe o APK completo para continuar.'
                        : 'Há uma nova versão completa disponível.')}
          </Text>

          {estado === 'baixando' && (
            <View style={styles.progressWrap}>
              <View style={styles.progressHeader}>
                <View style={styles.progressLeft}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.progressLabel}>A descarregar APK...</Text>
                </View>
                <Text style={styles.progressPct}>{progresso}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progresso}%` }]} />
              </View>
            </View>
          )}

          {estado === 'instalando' && (
            <View style={styles.statusRow}>
              <ActivityIndicator size="small" color="#15803D" />
              <Text style={styles.statusText}>A aguardar instalador do Android...</Text>
            </View>
          )}

          {estado === 'idle' && (
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleBaixar}
              activeOpacity={0.86}
            >
              <Download size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Baixar nova versão</Text>
            </TouchableOpacity>
          )}

          {estado === 'baixando' && (
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={handleCancelarDownload}
              activeOpacity={0.8}
            >
              <Text style={styles.secondaryBtnText}>Cancelar</Text>
            </TouchableOpacity>
          )}

          {estado === 'pronto' && (
            <TouchableOpacity
              style={[styles.primaryBtn, styles.installBtn]}
              onPress={handleInstalar}
              activeOpacity={0.86}
            >
              <CheckCircle2 size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Instalar</Text>
            </TouchableOpacity>
          )}

          {estado === 'concluido' && (
            <TouchableOpacity
              style={[styles.primaryBtn, styles.installBtn]}
              onPress={handleOkConcluido}
              activeOpacity={0.86}
            >
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          )}

          {estado === 'erro' && (
            <>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleBaixar}
                activeOpacity={0.86}
              >
                <RefreshCw size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Tentar novamente</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => abrirLinkExterno(String(apkUrl || '').trim())}
                activeOpacity={0.8}
              >
                <Text style={styles.secondaryBtnText}>Baixar pelo navegador</Text>
              </TouchableOpacity>
            </>
          )}

          {!bloqueadoParaFechar &&
          estado !== 'concluido' &&
          typeof onIgnorar === 'function' ? (
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={onIgnorar}
              activeOpacity={0.8}
            >
              <Text style={styles.secondaryBtnText}>Mais tarde</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 23, 42, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    gap: 10,
    elevation: 10,
  },
  iconWrap: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  iconWrapWarn: {
    backgroundColor: '#FEF3C7',
  },
  iconWrapSuccess: {
    backgroundColor: '#DCFCE7',
  },
  title: {
    fontSize: 19,
    fontWeight: '900',
    color: colors.text,
    textAlign: 'center',
  },
  versionPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  versionText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  message: {
    fontSize: 13.5,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginVertical: 4,
  },
  progressWrap: {
    width: '100%',
    marginTop: 6,
    gap: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  progressPct: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.primary,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#15803D',
  },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
  },
  installBtn: {
    backgroundColor: '#15803D',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14.5,
  },
  secondaryBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  secondaryBtnText: {
    color: colors.textMuted,
    fontWeight: '700',
    fontSize: 13,
  },
});