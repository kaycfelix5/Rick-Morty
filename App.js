
import { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

// API
const API_URL = 'https://rickandmortyapi.com/api/character';

// CORES
const COLORS = {
  background: '#0B1220',
  surface: '#121D2D',
  surfaceLight: '#1B2A3F',
  border: '#293B52',
  text: '#F4F7FC',
  muted: '#98A7BE',
  green: '#55D6A2',
  blue: '#62C6F1',
  red: '#FF637D',
};

// FILTROS
const FILTERS = [
  { label: 'Todos', value: 'all' },
  { label: 'Vivos', value: 'alive' },
  { label: 'Mortos', value: 'dead' },
  { label: 'Desconhecidos', value: 'unknown' },
];

// TRADUZ STATUS
function translateStatus(status) {
  switch (status?.toLowerCase()) {
    case 'alive':
      return 'Vivo';
    case 'dead':
      return 'Morto';
    default:
      return 'Desconhecido';
  }
}

// COR DO STATUS
function getStatusColor(status) {
  switch (status?.toLowerCase()) {
    case 'alive':
      return COLORS.green;
    case 'dead':
      return COLORS.red;
    default:
      return COLORS.muted;
  }
}

export default function App() {
  // ESTADOS
  const [characters, setCharacters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');
  const [nextPage, setNextPage] = useState(null);

  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');

  const [status, setStatus] = useState('all');
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedCharacter, setSelectedCharacter] = useState(null);

  // PESQUISA COM INTERVALO
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchText.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [searchText]);

  // BUSCAR PERSONAGENS
  useEffect(() => {
    let active = true;

    async function loadCharacters() {
      setLoading(true);
      setError('');

      const params = [];

      if (search) {
        params.push(`name=${encodeURIComponent(search)}`);
      }

      if (status !== 'all') {
        params.push(`status=${status}`);
      }

      const url = params.length
        ? `${API_URL}?${params.join('&')}`
        : API_URL;

      try {
        const response = await fetch(url);
        const data = await response.json();

        if (response.status === 404) {
          if (active) {
            setCharacters([]);
            setNextPage(null);
          }
          return;
        }

        if (!response.ok) {
          throw new Error(
            data.error || 'Não foi possível consultar a API.'
          );
        }

        if (active) {
          setCharacters(data.results || []);
          setNextPage(data.info?.next || null);
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || 'Erro ao carregar os personagens.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    loadCharacters();

    return () => {
      active = false;
    };
  }, [search, status, reloadKey]);

  // CARREGAR MAIS PERSONAGENS
  async function loadMore() {
    if (!nextPage || loadingMore) {
      return;
    }

    setLoadingMore(true);
    setError('');

    try {
      const response = await fetch(nextPage);
      const data = await response.json();

      if (!response.ok) {
        throw new Error('Erro ao carregar mais personagens.');
      }

      setCharacters((previous) => [
        ...previous,
        ...(data.results || []),
      ]);

      setNextPage(data.info?.next || null);
    } catch (err) {
      setError(err.message || 'Erro ao carregar mais personagens.');
    } finally {
      setLoadingMore(false);
    }
  }

  // ATUALIZAR LISTA
  function refreshList() {
    setRefreshing(true);
    setReloadKey((value) => value + 1);
  }

  // CARD DO PERSONAGEM
  function renderCharacter({ item, index }) {
    return (
      <Pressable
        style={({ pressed }) => [
          styles.characterCard,
          pressed && styles.cardPressed,
        ]}
        onPress={() => setSelectedCharacter(item)}
      >
        <Image
          source={{ uri: item.image }}
          style={styles.characterImage}
          resizeMode="cover"
        />

        <View style={styles.characterInfo}>
          <Text style={styles.characterNumber}>
            PERSONAGEM #{index + 1}
          </Text>

          <Text style={styles.characterName} numberOfLines={2}>
            {item.name}
          </Text>

          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: getStatusColor(item.status) },
              ]}
            />

            <Text style={styles.statusText}>
              {translateStatus(item.status)}
            </Text>
          </View>

          <Text style={styles.speciesText} numberOfLines={1}>
            {item.species}
          </Text>

          <Text style={styles.genderText} numberOfLines={1}>
            {item.gender}
          </Text>

          <Text style={styles.locationText} numberOfLines={2}>
            {item.location?.name || 'Localização desconhecida'}
          </Text>
        </View>
      </Pressable>
    );
  }

  // CARREGAMENTO, ERRO E LISTA VAZIA
  function renderMessage() {
    if (loading && characters.length === 0) {
      return (
        <View style={styles.messageContainer}>
          <ActivityIndicator
            size="large"
            color={COLORS.green}
          />

          <Text style={styles.messageTitle}>
            Explorando dimensões...
          </Text>

          <Text style={styles.messageDescription}>
            Buscando personagens na API.
          </Text>
        </View>
      );
    }

    if (error && characters.length === 0) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.messageIcon}>!</Text>

          <Text style={styles.messageTitle}>
            Ops! Algo deu errado.
          </Text>

          <Text style={styles.messageDescription}>
            {error}
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={refreshList}
          >
            <Text style={styles.retryText}>
              Tentar novamente
            </Text>
          </Pressable>
        </View>
      );
    }

    if (!loading && characters.length === 0) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.messageIcon}>?</Text>

          <Text style={styles.messageTitle}>
            Nenhum personagem encontrado.
          </Text>

          <Text style={styles.messageDescription}>
            Tente outro nome ou selecione outro filtro.
          </Text>
        </View>
      );
    }

    return null;
  }

  // DETALHES DO PERSONAGEM
  function renderDetail() {
    if (!selectedCharacter) {
      return null;
    }

    const character = selectedCharacter;

    return (
      <Modal
        visible={!!selectedCharacter}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedCharacter(null)}
      >
        <View style={styles.modalBackground}>
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.modalCard}>
              <Pressable
                style={styles.closeButton}
                onPress={() => setSelectedCharacter(null)}
              >
                <Text style={styles.closeText}>✕</Text>
              </Pressable>

              <Image
                source={{ uri: character.image }}
                style={styles.modalImage}
              />

              <Text style={styles.modalName}>
                {character.name}
              </Text>

              <View style={styles.modalStatus}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: getStatusColor(character.status),
                    },
                  ]}
                />

                <Text style={styles.modalStatusText}>
                  {translateStatus(character.status)}
                </Text>
              </View>

              <View style={styles.detailDivider} />

              <Text style={styles.detailText}>ESPÉCIE</Text>
              <Text style={styles.detailValue}>
                {character.species}
              </Text>

              <Text style={styles.detailText}>GÊNERO</Text>
              <Text style={styles.detailValue}>
                {character.gender}
              </Text>

              <Text style={styles.detailText}>ORIGEM</Text>
              <Text style={styles.detailValue}>
                {character.origin?.name || 'Desconhecida'}
              </Text>

              <Text style={styles.detailText}>
                ÚLTIMA LOCALIZAÇÃO
              </Text>
              <Text style={styles.detailValue}>
                {character.location?.name || 'Desconhecida'}
              </Text>

              <Text style={styles.detailText}>EPISÓDIOS</Text>
              <Text style={styles.detailValue}>
                {character.episode?.length || 0}
              </Text>

              <Pressable
                style={styles.closeModalButton}
                onPress={() => setSelectedCharacter(null)}
              >
                <Text style={styles.closeModalText}>
                  Voltar ao catálogo
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor={COLORS.background}
        barStyle="light-content"
      />

      {/* CABEÇALHO */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>R&M</Text>
          </View>

          <View style={styles.brandInfo}>
            <Text style={styles.brandName}>
              RICK & MORTY
            </Text>

            <Text style={styles.brandSubtitle}>
              DIMENSIONAL EXPLORER
            </Text>
          </View>

          <View style={styles.onlineBadge}>
            <View style={styles.onlineDot} />

            <Text style={styles.onlineText}>
              API
            </Text>
          </View>
        </View>

        {/* APRESENTAÇÃO */}
        <View style={styles.introduction}>
          <Text style={styles.eyebrow}>
            MULTIVERSO · ARQUIVO CENTRAL
          </Text>

          {/* TÍTULO SEPARADO PARA EVITAR TEXTO ANINHADO */}
          <View style={styles.titleBlock}>
            <Text style={styles.title}>
              Explore o
            </Text>

            <Text style={styles.titleAccent}>
              multiverso.
            </Text>
          </View>

          <Text style={styles.description}>
            Descubra personagens, espécies e dimensões.
          </Text>
        </View>

        {/* PESQUISA */}
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Buscar personagem..."
            placeholderTextColor={COLORS.muted}
            value={searchText}
            onChangeText={setSearchText}
            returnKeyType="search"
            autoCapitalize="none"
          />

          {searchText.length > 0 && (
            <Pressable
              onPress={() => setSearchText('')}
            >
              <Text style={styles.clearSearch}>✕</Text>
            </Pressable>
          )}
        </View>

        {/* FILTROS */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContent}
          keyboardShouldPersistTaps="handled"
        >
          {FILTERS.map((filter) => {
            const selected = status === filter.value;

            return (
              <Pressable
                key={filter.value}
                onPress={() => setStatus(filter.value)}
                style={[
                  styles.filterButton,
                  selected && styles.filterSelected,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    selected && styles.filterTextSelected,
                  ]}
                >
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* CONTAGEM */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Personagens
            </Text>

            <Text style={styles.sectionSubtitle}>
              DADOS DA API
            </Text>
          </View>

          <View style={styles.counter}>
            <Text style={styles.counterValue}>
              {characters.length}
            </Text>

            <Text style={styles.counterLabel}>
              EXIBIDOS
            </Text>
          </View>
        </View>
      </View>

      {/* ERRO DURANTE PAGINAÇÃO */}
      {error && characters.length > 0 && (
        <Text style={styles.warning}>
          {error}
        </Text>
      )}

      {/* LISTA DE PERSONAGENS */}
      {renderMessage() || (
        <FlatList
          data={characters}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderCharacter}
          numColumns={2}
          columnWrapperStyle={styles.column}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refreshList}
              tintColor={COLORS.green}
              colors={[COLORS.green]}
            />
          }
          ListFooterComponent={
            nextPage ? (
              <Pressable
                style={styles.loadMoreButton}
                onPress={loadMore}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <ActivityIndicator color="#0B1220" />
                ) : (
                  <Text style={styles.loadMoreText}>
                    Carregar mais personagens
                  </Text>
                )}
              </Pressable>
            ) : (
              <Text style={styles.footer}>
                FIM DOS RESULTADOS
              </Text>
            )
          }
        />
      )}

      {/* DETALHES */}
      {renderDetail()}
    </View>
  );
}

// ESTILIZAÇÃO
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop:
      Platform.OS === 'android'
        ? StatusBar.currentHeight || 24
        : Platform.OS === 'web'
          ? 15
          : 48,
  },

  // CABEÇALHO
  header: {
    paddingHorizontal: 19,
    paddingTop: 9,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  logo: {
    width: 47,
    height: 47,
    borderRadius: 14,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '900',
  },

  brandInfo: {
    flex: 1,
    marginLeft: 11,
  },

  brandName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 2,
  },

  brandSubtitle: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 3,
  },

  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },

  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.green,
    marginRight: 5,
  },

  onlineText: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '900',
  },

  // APRESENTAÇÃO
  introduction: {
    paddingTop: 24,
    paddingBottom: 19,
  },

  eyebrow: {
    color: COLORS.green,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 10,
  },

  titleBlock: {
    alignItems: 'flex-start',
  },

  title: {
    color: COLORS.text,
    fontSize: 33,
    lineHeight: 37,
    fontWeight: '900',
    letterSpacing: -1,
  },

  titleAccent: {
    color: COLORS.green,
    fontSize: 33,
    lineHeight: 37,
    fontWeight: '900',
    letterSpacing: -1,
  },

  description: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 9,
  },

  // PESQUISA
  searchBox: {
    height: 47,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
  },

  searchIcon: {
    color: COLORS.green,
    fontSize: 25,
    marginRight: 9,
  },

  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12,
    paddingVertical: 0,
  },

  clearSearch: {
    color: COLORS.muted,
    fontSize: 15,
    padding: 5,
  },

  // FILTROS
  filterScroll: {
    marginTop: 14,
    marginBottom: 14,
  },

  filterContent: {
    gap: 8,
    paddingRight: 5,
  },

  filterButton: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },

  filterSelected: {
    backgroundColor: COLORS.green,
    borderColor: COLORS.green,
  },

  filterText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '800',
  },

  filterTextSelected: {
    color: COLORS.background,
  },

  // SEÇÃO
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    paddingBottom: 12,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },

  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginTop: 3,
  },

  counter: {
    alignItems: 'flex-end',
  },

  counterValue: {
    color: COLORS.green,
    fontSize: 18,
    fontWeight: '900',
  },

  counterLabel: {
    color: COLORS.muted,
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // LISTA
  listContent: {
    paddingHorizontal: 13,
    paddingBottom: 25,
  },

  column: {
    justifyContent: 'space-between',
  },

  // CARTÕES
  characterCard: {
    width: '48.5%',
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: 13,
  },

  cardPressed: {
    opacity: 0.8,
  },

  characterImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: COLORS.surfaceLight,
  },

  characterInfo: {
    padding: 10,
  },

  characterNumber: {
    color: COLORS.green,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 5,
  },

  characterName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    minHeight: 36,
    marginBottom: 5,
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },

  statusText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '700',
  },

  speciesText: {
    color: COLORS.blue,
    fontSize: 10,
    fontWeight: '800',
  },

  genderText: {
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 5,
  },

  locationText: {
    color: '#71849C',
    fontSize: 9,
    marginTop: 6,
  },

  // CARREGAMENTO E ERROS
  messageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },

  messageTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 18,
  },

  messageDescription: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
  },

  messageIcon: {
    color: COLORS.red,
    fontSize: 45,
    fontWeight: '900',
  },

  retryButton: {
    backgroundColor: COLORS.green,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },

  retryText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: '900',
  },

  warning: {
    color: COLORS.red,
    fontSize: 10,
    textAlign: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
  },

  // PAGINAÇÃO
  loadMoreButton: {
    backgroundColor: COLORS.green,
    padding: 15,
    borderRadius: 11,
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 12,
  },

  loadMoreText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: '900',
  },

  footer: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    textAlign: 'center',
    paddingVertical: 16,
  },

  // MODAL
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalScroll: {
    width: '100%',
    maxHeight: '90%',
  },

  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },

  modalCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },

  closeButton: {
    alignSelf: 'flex-end',
    padding: 5,
  },

  closeText: {
    color: COLORS.muted,
    fontSize: 19,
    fontWeight: '900',
  },

  modalImage: {
    width: 135,
    height: 135,
    borderRadius: 18,
    marginTop: 4,
  },

  modalName: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '900',
    marginTop: 13,
    textAlign: 'center',
  },

  modalStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },

  modalStatusText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },

  detailDivider: {
    width: '100%',
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 15,
  },

  detailText: {
    alignSelf: 'flex-start',
    color: COLORS.green,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: 9,
  },

  detailValue: {
    alignSelf: 'flex-start',
    color: COLORS.text,
    fontSize: 12,
    marginTop: 3,
  },

  closeModalButton: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: COLORS.green,
    borderRadius: 10,
    padding: 13,
    marginTop: 20,
  },

  closeModalText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: '900',
  },
});
