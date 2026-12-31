import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Linking,
  Alert,
  StyleSheet,
} from 'react-native';
import { Download, AlertTriangle, Sparkles } from 'lucide-react-native';
import { colors } from '../theme/colors';

export default function AtualizacaoAppModal({
  visible = false,
  obrigatoria = false,
  versaoNome = '',
  titulo = '',
  mensagem = '',
  apkUrl = '',
  onIgnorar,
}) {
  const handleBaixar = async () => {
    const url = String(apkUrl || '').trim();
    if (!url) {
      Alert.alert(
        'Link indisponível',
        'O endereço da atualização ainda não foi configurado.'
      );
      return;
    }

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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!obrigatoria && typeof onIgnorar === 'function') {
          onIgnorar();
        }
      }}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.iconWrap, obrigatoria && styles.iconWrapWarn]}>
            {obrigatoria ? (
              <AlertTriangle size={28} color="#B45309" />
            ) : (
              <Sparkles size={28} color={colors.primary} />
            )}
          </View>

          <Text style={styles.title}>
            {titulo ||
              (obrigatoria ? 'Atualização obrigatória' : 'Nova versão disponível')}
          </Text>

          {versaoNome ? (
            <View style={styles.versionPill}>
              <Text style={styles.versionText}>Versão {versaoNome}</Text>
            </View>
          ) : null}

          <Text style={styles.message}>
            {mensagem ||
              (obrigatoria
                ? 'Esta versão deixou de ser suportada. Descarregue e instale a nova versão para continuar a usar o Trabalhador Livre.'
                : 'Há uma nova versão com melhorias e correções. Recomendamos atualizar.')}
          </Text>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleBaixar}
            activeOpacity={0.86}
          >
            <Download size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Baixar nova versão</Text>
          </TouchableOpacity>

          {!obrigatoria && typeof onIgnorar === 'function' ? (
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