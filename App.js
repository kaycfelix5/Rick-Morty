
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

// IDENTIDADE VISUAL
const C = {
  background: '#07111D',
  surface: '#10202E',
  surface2: '#152A39',
  surface3: '#1B3443',
  border: '#254354',
  text: '#F0FFF9',
  muted: '#8DA7B5',
  green: '#63F5C8',
  cyan: '#65D9ED',
  orange: '#FF9B69',
  red: '#FF637D',
  purple: '#A99AFF',
};

const FILTERS = [
  { label: 'Todos', value: 'all' },
  { label: 'Vivos', value: 'alive' },
  { label: 'Mortos', value: 'dead' },
  { label: 'Desconhecidos', value: 'unknown' },
];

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

function getStatusColor(status) {
  switch (status?.toLowerCase()) {
    case 'alive':
      return C.green;
    case 'dead':
      return C.red;
    default:
      return C.orange;
  }
}

function InfoItem({ label, value }) {
  return (
    <View style={styles.infoItem}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>
        {value || 'Não informado'}
      </Text>
    </View>
  );
}

export default function App() {
  // ESTADOS
  const [characters, setCharacters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');
  const [nextPage, setNextPage] = useState(null);
  const [totalCount, setTotalCount] = useState(0);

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

  // CONSULTAR API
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
            setTotalCount(0);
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
          setTotalCount(data.info?.count || 0);
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || 'Erro ao carregar personagens.'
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

  // CARREGAR MAIS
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
        throw new Error('Não foi possível carregar mais registros.');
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

  // ATUALIZAR
  function refreshList() {
    setRefreshing(true);
    setReloadKey((previous) => previous + 1);
  }

  // CARTÃO
  function renderCharacter({ item }) {
    return (
      <Pressable
        style={({ pressed }) => [
          styles.characterCard,
          pressed && styles.cardPressed,
        ]}
        onPress={() => setSelectedCharacter(item)}
      >
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: item.image }}
            style={styles.characterImage}
            resizeMode="cover"
          />

          <View style={styles.imageIndex}>
            <Text style={styles.imageIndexText}>
              ID_{String(item.id).padStart(4, '0')}
            </Text>
          </View>

          <View
            style={[
              styles.imageStatus,
              { backgroundColor: getStatusColor(item.status) },
            ]}
          >
            <View style={styles.statusDot} />
            <Text style={styles.imageStatusText}>
              {translateStatus(item.status).toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.characterInfo}>
          <Text style={styles.targetLabel}>
            DETECTED ORGANISM
          </Text>

          <Text style={styles.characterName} numberOfLines={2}>
            {item.name}
          </Text>

          <View style={styles.characterDivider} />

          <Text style={styles.speciesLabel}>SPECIES</Text>

          <Text style={styles.speciesValue} numberOfLines={1}>
            {item.species}
          </Text>

          <View style={styles.locationRow}>
            <Text style={styles.locationIcon}>⌖</Text>

            <Text style={styles.locationText} numberOfLines={1}>
              {item.location?.name || 'Desconhecida'}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.cardFooterText}>
            ANALYZE TARGET
          </Text>

          <Text style={styles.cardFooterArrow}>↗</Text>
        </View>
      </Pressable>
    );
  }

  // ESTADOS DA TELA
  function renderMessage() {
    if (loading && characters.length === 0) {
      return (
        <View style={styles.messageContainer}>
          <View style={styles.loadingOrb}>
            <ActivityIndicator
              size="large"
              color={C.green}
            />
          </View>

          <Text style={styles.messageCode}>
            SCANNER INITIALIZATION
          </Text>

          <Text style={styles.messageTitle}>
            Procurando sinais...
          </Text>

          <Text style={styles.messageDescription}>
            Estabelecendo conexão com o multiverso.
          </Text>
        </View>
      );
    }

    if (error && characters.length === 0) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.errorSymbol}>!</Text>

          <Text style={styles.messageCode}>
            CONNECTION LOST
          </Text>

          <Text style={styles.messageTitle}>
            Sinal não localizado.
          </Text>

          <Text style={styles.messageDescription}>
            {error}
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={refreshList}
          >
            <Text style={styles.retryText}>
              REINICIAR SCANNER ↗
            </Text>
          </Pressable>
        </View>
      );
    }

    if (!loading && characters.length === 0) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.errorSymbol}>?</Text>

          <Text style={styles.messageCode}>
            NO MATCH FOUND
          </Text>

          <Text style={styles.messageTitle}>
            Nenhum sinal encontrado.
          </Text>

          <Text style={styles.messageDescription}>
            Experimente outro nome ou categoria.
          </Text>
        </View>
      );
    }

    return null;
  }

  // DETALHES
  function renderDetail() {
    if (!selectedCharacter) {
      return null;
    }

    const character = selectedCharacter;

    return (
      <Modal
        visible={!!selectedCharacter}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedCharacter(null)}
      >
        <View style={styles.modalBackground}>
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalTop}>
                <View>
                  <Text style={styles.modalCode}>
                    TARGET ANALYSIS
                  </Text>

                  <Text style={styles.modalId}>
                    ID / {character.id}
                  </Text>
                </View>

                <Pressable
                  style={styles.closeButton}
                  onPress={() => setSelectedCharacter(null)}
                >
                  <Text style={styles.closeText}>✕</Text>
                </Pressable>
              </View>

              <View style={styles.modalPortraitFrame}>
                <Image
                  source={{ uri: character.image }}
                  style={styles.modalImage}
                />

                <View style={styles.portraitLabel}>
                  <Text style={styles.portraitLabelText}>
                    BIOMETRIC IMAGE
                  </Text>
                </View>
              </View>

              <Text style={styles.modalName}>
                {character.name.toUpperCase()}
              </Text>

              <View style={styles.modalStatus}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: getStatusColor(character.status) },
                  ]}
                />

                <Text style={styles.modalStatusText}>
                  {translateStatus(character.status).toUpperCase()}
                </Text>
              </View>

              <View style={styles.modalDivider} />

              <Text style={styles.sectionLabel}>
                BIOLOGICAL DATA
              </Text>

              <InfoItem
                label="ESPÉCIE"
                value={character.species}
              />

              <InfoItem
                label="GÊNERO"
                value={character.gender}
              />

              <InfoItem
                label="TIPO"
                value={character.type || 'Não identificado'}
              />

              <View style={styles.modalDivider} />

              <Text style={styles.sectionLabel}>
                DIMENSIONAL COORDINATES
              </Text>

              <InfoItem
                label="ORIGEM"
                value={character.origin?.name}
              />

              <InfoItem
                label="LOCALIZAÇÃO"
                value={character.location?.name}
              />

              <View style={styles.modalDivider} />

              <Text style={styles.sectionLabel}>
                APPEARANCE DATA
              </Text>

              <InfoItem
                label="EPISÓDIOS"
                value={String(character.episode?.length || 0)}
              />

              <InfoItem
                label="IDENTIFICADOR"
                value={String(character.id)}
              />

              <Pressable
                style={styles.closeModalButton}
                onPress={() => setSelectedCharacter(null)}
              >
                <Text style={styles.closeModalText}>
                  FECHAR ANÁLISE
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
        backgroundColor={C.background}
        barStyle="light-content"
      />

      {/* CABEÇALHO */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandLogo}>
            <Text style={styles.brandLogoText}>R/M</Text>
          </View>

          <View style={styles.brandInfo}>
            <Text style={styles.brandName}>
              MULTIVERSE SCANNER
            </Text>

            <Text style={styles.brandSubtitle}>
              INTERDIMENSIONAL RESEARCH
            </Text>
          </View>

          <View style={styles.connectionBadge}>
            <View style={styles.connectionDot} />

            <Text style={styles.connectionText}>
              ONLINE
            </Text>
          </View>
        </View>

        {/* PAINEL PRINCIPAL */}
        <View style={styles.heroPanel}>
          <View style={styles.decorCircle} />
          <View style={styles.decorCircleSmall} />

          <View style={styles.heroTopLine}>
            <Text style={styles.heroCode}>
              DIMENSIONAL FREQUENCY
            </Text>

            <Text style={styles.heroCodeValue}>
              C-137
            </Text>
          </View>

          <Text style={styles.heroTitle}>
            LIFE FORMS
          </Text>

          <Text style={styles.heroTitleAccent}>
            DETECTED.
          </Text>

          <Text style={styles.heroDescription}>
            Escaneamento de organismos e anomalias
            identificadas pelo multiverso.
          </Text>

          <View style={styles.heroBottom}>
            <View>
              <Text style={styles.heroBottomLabel}>
                DATABASE CONNECTION
              </Text>

              <Text style={styles.heroBottomValue}>
                ESTABLISHED
              </Text>
            </View>

            <View style={styles.signalBox}>
              <View style={styles.signalBar} />
              <View style={styles.signalBar} />
              <View style={styles.signalBar} />
              <View style={styles.signalBar} />
              <View style={[styles.signalBar, styles.signalBarDim]} />
              <View style={[styles.signalBar, styles.signalBarDim]} />
            </View>
          </View>
        </View>

        {/* PESQUISA */}
        <View style={styles.searchBox}>
          <View style={styles.searchIconBox}>
            <Text style={styles.searchIcon}>⌕</Text>
          </View>

          <TextInput
            style={styles.searchInput}
            placeholder="Procurar organismo..."
            placeholderTextColor={C.muted}
            value={searchText}
            onChangeText={setSearchText}
            returnKeyType="search"
            autoCapitalize="none"
          />

          {searchText.length > 0 && (
            <Pressable onPress={() => setSearchText('')}>
              <Text style={styles.clearSearch}>✕</Text>
            </Pressable>
          )}
        </View>

        {/* FILTROS */}
        <View style={styles.filterHeading}>
          <Text style={styles.filterHeadingText}>
            CLASSIFICATION SYSTEM
          </Text>

          <Text style={styles.filterHeadingRight}>
            STATUS FILTER
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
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
                  selected && styles.filterButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    selected && styles.filterTextActive,
                  ]}
                >
                  {filter.label.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* CONTADORES */}
        <View style={styles.catalogHeader}>
          <View>
            <Text style={styles.catalogTitle}>
              FORMAS DE VIDA
            </Text>

            <Text style={styles.catalogSubtitle}>
              DETECTED ORGANISMS DATABASE
            </Text>
          </View>

          <View style={styles.counter}>
            <Text style={styles.counterNumber}>
              {characters.length}
            </Text>

            <Text style={styles.counterLabel}>
              / {totalCount}
            </Text>
          </View>
        </View>
      </View>

      {/* ERRO DE PAGINAÇÃO */}
      {error && characters.length > 0 && (
        <Text style={styles.warning}>
          {error}
        </Text>
      )}

      {/* INDICADOR DE ATUALIZAÇÃO */}
      {loading && characters.length > 0 && (
        <View style={styles.inlineLoading}>
          <ActivityIndicator size="small" color={C.green} />

          <Text style={styles.inlineLoadingText}>
            Atualizando sinais...
          </Text>
        </View>
      )}

      {/* LISTAGEM */}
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
              tintColor={C.green}
              colors={[C.green]}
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
                  <ActivityIndicator color={C.background} />
                ) : (
                  <>
                    <Text style={styles.loadMoreText}>
                      ESCANEAR MAIS ORGANISMOS
                    </Text>

                    <Text style={styles.loadMoreArrow}>↓</Text>
                  </>
                )}
              </Pressable>
            ) : (
              <Text style={styles.footer}>
                SCAN COMPLETE // END OF DATA
              </Text>
            )
          }
        />
      )}

      {renderDetail()}
    </View>
  );
}

// ESTILOS
const styles = StyleSheet.create({

  container: {
    flex: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    backgroundColor: C.background,
    paddingTop:
      Platform.OS === 'android'
        ? StatusBar.currentHeight || 24
        : Platform.OS === 'web'
          ? 14
          : 48,
  },

  // CABEÇALHO
  header: {
    paddingHorizontal: 17,
    paddingTop: 8,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },

  brandLogo: {
    width: 43,
    height: 43,
    backgroundColor: C.green,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ rotate: '-4deg' }],
  },

  brandLogoText: {
    color: C.background,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: -1,
  },

  brandInfo: {
    flex: 1,
    marginLeft: 11,
  },

  brandName: {
    color: C.text,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.4,
  },

  brandSubtitle: {
    color: C.muted,
    fontSize: 8,
    letterSpacing: 1,
    marginTop: 4,
  },

  connectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 5,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },

  connectionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.green,
    marginRight: 6,
  },

  connectionText: {
    color: C.green,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },

  // PAINEL PRINCIPAL
  heroPanel: {
    backgroundColor: C.surface2,
    borderWidth: 1,
    borderColor: '#28505A',
    borderRadius: 14,
    padding: 17,
    overflow: 'hidden',
  },

  decorCircle: {
    position: 'absolute',
    width: 165,
    height: 165,
    borderRadius: 90,
    borderWidth: 1,
    borderColor: 'rgba(99,245,200,0.20)',
    right: -73,
    top: -48,
  },

  decorCircleSmall: {
    position: 'absolute',
    width: 116,
    height: 116,
    borderRadius: 60,
    borderWidth: 1,
    borderColor: 'rgba(101,217,237,0.18)',
    right: -47,
    top: -24,
  },

  heroTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 17,
  },

  heroCode: {
    color: C.green,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.4,
  },

  heroCodeValue: {
    color: C.cyan,
    fontSize: 9,
    fontWeight: '900',
  },

  heroTitle: {
    color: C.text,
    fontSize: 31,
    lineHeight: 34,
    fontWeight: '900',
    letterSpacing: -0.8,
  },

  heroTitleAccent: {
    color: C.green,
    fontSize: 35,
    lineHeight: 40,
    fontWeight: '900',
    letterSpacing: -1.1,
  },

  heroDescription: {
    color: '#B3C7D0',
    fontSize: 11,
    lineHeight: 17,
    maxWidth: 270,
    marginTop: 8,
  },

  heroBottom: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 12,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  heroBottomLabel: {
    color: C.muted,
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 1,
  },

  heroBottomValue: {
    color: C.green,
    fontSize: 9,
    fontWeight: '900',
    marginTop: 4,
  },

  signalBox: {
    height: 23,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },

  signalBar: {
    backgroundColor: C.green,
    width: 4,
    height: 20,
    borderRadius: 2,
  },

  signalBarDim: {
    height: 9,
    backgroundColor: C.cyan,
  },

  // PESQUISA
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 9,
    height: 47,
    paddingHorizontal: 10,
    marginTop: 14,
  },

  searchIconBox: {
    width: 27,
    height: 27,
    borderRadius: 6,
    backgroundColor: C.surface3,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },

  searchIcon: {
    color: C.green,
    fontSize: 23,
    lineHeight: 26,
  },

  searchInput: {
    flex: 1,
    color: C.text,
    fontSize: 12,
    paddingVertical: 0,
  },

  clearSearch: {
    color: C.muted,
    fontSize: 15,
    padding: 6,
  },

  // FILTROS
  filterHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    marginBottom: 9,
  },

  filterHeadingText: {
    color: C.cyan,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },

  filterHeadingRight: {
    color: C.muted,
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 1,
  },

  filterList: {
    flexDirection: 'row',
    paddingBottom: 13,
  },

  filterButton: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    marginRight: 7,
  },

  filterButtonActive: {
    backgroundColor: C.green,
    borderColor: C.green,
  },

  filterText: {
    color: C.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  filterTextActive: {
    color: C.background,
  },

  // CONTADOR
  catalogHeader: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 12,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  catalogTitle: {
    color: C.text,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.3,
  },

  catalogSubtitle: {
    color: C.muted,
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 4,
  },

  counter: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: C.surface2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
  },

  counterNumber: {
    color: C.green,
    fontSize: 18,
    fontWeight: '900',
  },

  counterLabel: {
    color: C.muted,
    fontSize: 9,
    fontWeight: '800',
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
    width: '48.4%',
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 13,
  },

  cardPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.985 }],
  },

  imageContainer: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: C.surface3,
    position: 'relative',
    overflow: 'hidden',
  },

  characterImage: {
    width: '100%',
    height: '100%',
  },

  imageIndex: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(7,17,29,0.90)',
    borderWidth: 1,
    borderColor: C.green,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 5,
  },

  imageIndexText: {
    color: C.green,
    fontSize: 8,
    fontWeight: '900',
  },

  imageStatus: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
    marginRight: 5,
  },

  imageStatusText: {
    color: C.background,
    fontSize: 8,
    fontWeight: '900',
  },

  characterInfo: {
    padding: 10,
  },

  targetLabel: {
    color: C.cyan,
    fontSize: 7,
    fontWeight: '900',
    letterSpacing: 1,
  },

  characterName: {
    color: C.text,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
    minHeight: 36,
    marginTop: 5,
  },

  characterDivider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 8,
  },

  speciesLabel: {
    color: C.muted,
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 1,
  },

  speciesValue: {
    color: C.green,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 3,
  },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },

  locationIcon: {
    color: C.orange,
    fontSize: 13,
    marginRight: 5,
  },

  locationText: {
    color: C.muted,
    fontSize: 8,
    flex: 1,
  },

  cardFooter: {
    backgroundColor: C.surface3,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingHorizontal: 9,
    paddingVertical: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  cardFooterText: {
    color: C.green,
    fontSize: 7,
    fontWeight: '900',
    letterSpacing: 0.8,
  },

  cardFooterArrow: {
    color: C.cyan,
    fontSize: 13,
    fontWeight: '900',
  },

  // MENSAGENS
  messageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },

  loadingOrb: {
    width: 68,
    height: 68,
    borderRadius: 35,
    backgroundColor: C.surface2,
    borderWidth: 1,
    borderColor: C.green,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 19,
  },

  errorSymbol: {
    color: C.orange,
    fontSize: 52,
    fontWeight: '900',
  },

  messageCode: {
    color: C.green,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginTop: 9,
  },

  messageTitle: {
    color: C.text,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 10,
  },

  messageDescription: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },

  retryButton: {
    backgroundColor: C.green,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 6,
    marginTop: 22,
  },

  retryText: {
    color: C.background,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },

  inlineLoading: {
    backgroundColor: C.surface,
    paddingVertical: 7,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  inlineLoadingText: {
    color: C.green,
    fontSize: 9,
    marginLeft: 8,
  },

  warning: {
    color: C.orange,
    backgroundColor: C.surface2,
    padding: 9,
    textAlign: 'center',
    fontSize: 10,
  },

  // PAGINAÇÃO
  loadMoreButton: {
    backgroundColor: C.green,
    borderRadius: 7,
    padding: 14,
    marginTop: 5,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadMoreText: {
    color: C.background,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },

  loadMoreArrow: {
    color: C.background,
    fontSize: 15,
    marginLeft: 9,
  },

  footer: {
    color: C.muted,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    textAlign: 'center',
    paddingVertical: 17,
  },

  // DETALHES
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.86)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },

  modalScroll: {
    width: '100%',
    maxWidth: 450,
    maxHeight: '93%',
  },

  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },

  modalCard: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.green,
    borderRadius: 13,
    padding: 17,
  },

  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },

  modalCode: {
    color: C.green,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.4,
  },

  modalId: {
    color: C.muted,
    fontSize: 9,
    marginTop: 4,
  },

  closeButton: {
    width: 33,
    height: 33,
    borderRadius: 7,
    backgroundColor: C.surface3,
    justifyContent: 'center',
    alignItems: 'center',
  },

  closeText: {
    color: C.text,
    fontSize: 15,
    fontWeight: '900',
  },

  modalPortraitFrame: {
    borderWidth: 1,
    borderColor: C.green,
    borderRadius: 9,
    overflow: 'hidden',
    alignSelf: 'center',
    position: 'relative',
  },

  modalImage: {
    width: 150,
    height: 150,
  },

  portraitLabel: {
    backgroundColor: 'rgba(7,17,29,0.9)',
    padding: 6,
  },

  portraitLabelText: {
    color: C.green,
    fontSize: 7,
    textAlign: 'center',
    fontWeight: '900',
    letterSpacing: 1,
  },

  modalName: {
    color: C.text,
    textAlign: 'center',
    fontSize: 21,
    fontWeight: '900',
    marginTop: 14,
  },

  modalStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 9,
  },

  modalStatusText: {
    color: C.green,
    fontSize: 9,
    fontWeight: '900',
    marginLeft: 5,
  },

  modalDivider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 16,
  },

  sectionLabel: {
    color: C.cyan,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.1,
    marginBottom: 7,
  },

  infoItem: {
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },

  infoLabel: {
    color: C.muted,
    fontSize: 9,
    fontWeight: '800',
    width: '42%',
  },

  infoValue: {
    color: C.text,
    fontSize: 10,
    fontWeight: '700',
    width: '56%',
    textAlign: 'right',
  },

  closeModalButton: {
    backgroundColor: C.green,
    borderRadius: 7,
    padding: 14,
    alignItems: 'center',
    marginTop: 20,
  },

  closeModalText: {
    color: C.background,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },

});
