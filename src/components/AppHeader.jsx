import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
} from 'react-native';
import {
  Menu,
  X,
  Home,
  Users,
  UserCheck,
  LogIn,
  UserPlus,
  Info,
  HelpCircle,
  FileText,
  ChevronRight,
} from 'lucide-react-native';
import { colors } from '../theme/colors';

function extrairNomeUsuario(userName, user) {
  const bruto =
    typeof userName === 'string' && userName.trim()
      ? userName
      : user?.nome || user?.name || user?.full_name || user?.username || '';
  return String(bruto || '').trim();
}

export default function AppHeader({
  activeRoute = 'home',
  isAuthenticated = false,
  isTrabalhador = false,
  userName = '',
  user = null,
  onNavigateHome,
  onNavigateTrabalhadores,
  onNavigateMeuPerfil,
  onNavigateEntrar,
  onNavigateCadastro,
  onNavigateSobre,
  onNavigateAjuda,
  onNavigateTermos,
}) {
  const [menuAberto, setMenuAberto] = useState(false);

  const nomeUsuario = extrairNomeUsuario(userName, user);
  const subtituloMarca =
    isAuthenticated && nomeUsuario ? nomeUsuario.toUpperCase() : 'QUELIMANE';

  const irPara = (acao) => {
    setMenuAberto(false);
    if (acao) acao();
  };

  return (
    <>
      <View style={styles.topbar}>
        <TouchableOpacity
          style={styles.brandRow}
          onPress={() => irPara(onNavigateHome)}
          activeOpacity={0.85}
        >
          <View style={styles.tlBadge}>
            <Text style={styles.tlText}>TL</Text>
          </View>
          <View style={styles.brandTextWrap}>
            <Text style={styles.brandName} numberOfLines={1}>
              Trabalhador Livre
            </Text>
            <Text style={styles.brandCity} numberOfLines={1}>
              {subtituloMarca}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setMenuAberto(true)}
          accessibilityLabel="Abrir menu"
          activeOpacity={0.8}
        >
          <Menu size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <Modal
        visible={menuAberto}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuAberto(false)}
      >
        <View style={styles.backdrop}>
          <Pressable
            style={styles.backdropTouch}
            onPress={() => setMenuAberto(false)}
          />

          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle}>Navegação</Text>

              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setMenuAberto(false)}
                accessibilityLabel="Fechar menu"
              >
                <X size={20} color="#E2E8F0" />
              </TouchableOpacity>
            </View>

            <View style={styles.drawerList}>
              {/* 1. Navegação principal */}
              <DrawerItem
                icon={Home}
                label="Início"
                active={activeRoute === 'home'}
                onPress={() => irPara(onNavigateHome)}
              />
              <DrawerItem
                icon={Users}
                label="Trabalhadores"
                active={activeRoute === 'trabalhadores'}
                onPress={() => irPara(onNavigateTrabalhadores)}
              />

              <View style={styles.divider} />

              {/* 2. Conta */}
              {isAuthenticated ? (
                <DrawerItem
                  icon={UserCheck}
                  label={isTrabalhador ? 'Meu perfil de trabalhador' : 'Meu perfil'}
                  active={activeRoute === 'perfil'}
                  onPress={() => irPara(onNavigateMeuPerfil)}
                />
              ) : (
                <>
                  <DrawerItem
                    icon={LogIn}
                    label="Entrar"
                    active={activeRoute === 'login'}
                    onPress={() => irPara(onNavigateEntrar)}
                  />
                  <TouchableOpacity
                    style={styles.ctaItem}
                    onPress={() => irPara(onNavigateCadastro)}
                    activeOpacity={0.85}
                  >
                    <UserPlus size={18} color="#FFFFFF" />
                    <Text style={styles.ctaText}>Criar conta grátis</Text>
                  </TouchableOpacity>
                </>
              )}

              <View style={styles.divider} />

              {/* 3. Institucional, Suporte e Legal */}
              <DrawerItem
                icon={Info}
                label="Sobre nós"
                active={activeRoute === 'sobre'}
                onPress={() => irPara(onNavigateSobre)}
              />
              <DrawerItem
                icon={HelpCircle}
                label="Ajuda e Suporte"
                active={activeRoute === 'ajuda'}
                onPress={() => irPara(onNavigateAjuda)}
              />
              <DrawerItem
                icon={FileText}
                label="Termos e Condições"
                active={activeRoute === 'termos'}
                onPress={() => irPara(onNavigateTermos)}
              />
            </View>

            <Text style={styles.footerNote}>
              Contacto direto • Sem intermediários
            </Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

function DrawerItem({ icon: Icon, label, active, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.drawerItem, active && styles.drawerItemActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.drawerItemLeft}>
        <Icon size={18} color={active ? '#93C5FD' : '#CBD5E1'} />
        <Text style={[styles.drawerItemText, active && styles.drawerItemTextActive]}>
          {label}
        </Text>
      </View>
      <ChevronRight size={16} color="#64748B" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  topbar: {
    backgroundColor: '#0B172A',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  brandRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandTextWrap: { flex: 1 },
  tlBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tlText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13, letterSpacing: 0.5 },
  brandName: { color: '#FFFFFF', fontWeight: '800', fontSize: 15, lineHeight: 17 },
  brandCity: { color: '#94A3B8', fontWeight: '700', fontSize: 10, letterSpacing: 1.2, marginTop: 1 },
  menuBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  backdrop: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(2, 6, 23, 0.6)' },
  backdropTouch: { flex: 1 },
  drawer: {
    width: '78%',
    maxWidth: 300,
    backgroundColor: '#0B172A',
    paddingTop: 52,
    paddingBottom: 24,
    paddingHorizontal: 18,
    justifyContent: 'space-between',
    borderLeftWidth: 1,
    borderLeftColor: '#1E293B',
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  drawerTitle: { color: '#F8FAFC', fontSize: 16, fontWeight: '800' },
  closeBtn: { padding: 7, borderRadius: 8, backgroundColor: '#1E293B' },
  drawerList: { marginTop: 14, gap: 6, flex: 1 },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  drawerItemActive: { backgroundColor: 'rgba(37, 99, 235, 0.2)' },
  drawerItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  drawerItemText: { color: '#E2E8F0', fontSize: 15, fontWeight: '600' },
  drawerItemTextActive: { color: '#FFFFFF', fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#1E293B', marginVertical: 12 },
  ctaItem: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    paddingVertical: 13,
    borderRadius: 12,
  },
  ctaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  footerNote: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
});
