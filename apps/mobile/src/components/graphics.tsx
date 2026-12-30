import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Alert,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { Image } from 'expo-image';
import * as Picker from 'expo-image-picker';
import { useAuth } from '@/auth/session';
import { usePrism, card, Action } from './prism';
import { draft } from '@/assessment/authoring';
const root = '/item-bank/graphics/';
type Asset = {
  id: string;
  name: string;
  description: string;
  width: number;
  height: number;
  category: string;
};
type Design = {
  prompt: string;
  domain: string;
  itemRationale: string;
  correctAnswer: string;
  diagram: Asset;
  answers: Asset[];
};
export function LibraryImage({ uri, alt }: { uri: string; alt: string }) {
  const { author } = useAuth();
  const { p } = usePrism();
  const [data, set] = useState<string>();
  useEffect(() => {
    let live = true;
    void author(root + encodeURIComponent(uri.slice(8)) + '/image')
      .then((v) => {
        if (live) set((v as { uri: string }).uri);
      })
      .catch(() => {
        if (live) set('');
      });
    return () => {
      live = false;
    };
  }, [uri, author]);
  if (data === undefined) return <ActivityIndicator color={p.accent} />;
  if (!data)
    return (
      <Text style={{ color: p.danger }}>Could not load graphic. {alt}</Text>
    );
  return (
    <Image
      accessibilityLabel={alt}
      contentFit="contain"
      source={{ uri: data }}
      style={{ height: 170, width: '100%' }}
    />
  );
}
export function Graphics({
  select,
  design,
}: {
  select?: (url: string, alt: string) => void;
  design?: (input: ReturnType<typeof draft>) => void;
}) {
  const { author } = useAuth();
  const { p } = usePrism();
  const [busy, work] = useState(false);
  const [search, type] = useState('');
  const [query, setQuery] = useState('');
  const [archived, archive] = useState(false);
  const [page, go] = useState(1);
  const [revision, refresh] = useState(0);
  const [result, set] = useState<{
    key: string;
    rows: Asset[];
    total: number;
    failed?: boolean;
  }>();
  const [file, pick] = useState<Picker.ImagePickerAsset>();
  const [name, title] = useState('');
  const [alt, describe] = useState('');
  const [kind, change] = useState('Matrix');
  const [variant, choose] = useState(0);
  const key = [page, query, archived, revision].join(':');
  const path =
    root +
    'library?page=' +
    page +
    '&archived=' +
    archived +
    '&search=' +
    encodeURIComponent(query);
  useEffect(() => {
    if (design) return;
    let live = true;
    void author(path)
      .then((v) => {
        if (live) set({ ...(v as { rows: Asset[]; total: number }), key });
      })
      .catch(() => {
        if (live) set({ key, rows: [], total: 0, failed: true });
      });
    return () => {
      live = false;
    };
  }, [author, key, path, design]);
  const body = { color: p.body, lineHeight: 22, fontSize: 15 };
  const head = { color: p.title, fontSize: 18, fontWeight: '700' as const };
  const field = (
    label: string,
    value: string,
    onChangeText: (v: string) => void,
    maxLength: number
  ) => (
    <View style={{ gap: 6 }}>
      <Text style={body}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={{
          ...body,
          color: p.title,
          minHeight: 46,
          padding: 10,
          borderRadius: 12,
          borderColor: p.outline,
          borderWidth: 1,
        }}
        editable={!busy}
        maxLength={maxLength}
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
  async function run(fn: () => Promise<void>) {
    work(true);
    try {
      await fn();
    } catch (e) {
      Alert.alert(
        'Could not complete this action',
        e instanceof Error ? e.message : 'Check your connection.'
      );
    } finally {
      work(false);
    }
  }
  async function upload() {
    if (!file) return;
    const form = new FormData();
    form.append('name', name.trim());
    form.append('description', alt.trim());
    form.append('file', {
      uri: file.uri,
      type: file.mimeType || 'image/jpeg',
      name: file.fileName || 'diagram.jpg',
    } as unknown as Blob);
    const row = (await author(root + 'upload', form)) as Asset;
    pick(undefined);
    title('');
    describe('');
    go(1);
    type('');
    setQuery('');
    archive(false);
    refresh((n) => n + 1);
    select?.('graphic:' + row.id, row.description);
  }
  async function generate() {
    const d = (await author(root + 'patterns', { kind, variant })) as Design;
    const q = draft();
    design?.({
      ...q,
      domain: d.domain,
      prompt: d.prompt,
      itemRationale: d.itemRationale,
      correctAnswer: d.correctAnswer,
      imageUrl: 'graphic:' + d.diagram.id,
      imageAlt: d.diagram.description,
      options: q.options.map((o, i) => ({
        ...o,
        text: d.answers[i].description,
        imageUrl: 'graphic:' + d.answers[i].id,
      })),
    });
  }
  if (design)
    return (
      <View style={card(p)}>
        <Text style={head}>Pattern type</Text>
        {['Matrix', 'Sequence', 'Rotation', 'Missing pattern'].map((k) => (
          <Action
            key={k}
            label={k}
            primary={kind === k}
            disabled={busy}
            onPress={() => change(k)}
          />
        ))}
        <Text style={head}>Variation</Text>
        <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap' }}>
          {Array.from({ length: 12 }, (_, i) => (
            <Pressable
              key={i}
              accessibilityRole="radio"
              accessibilityState={{ checked: i === variant }}
              disabled={busy}
              onPress={() => choose(i)}
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: variant === i ? p.action : p.soft,
              }}
            >
              <Text style={{ color: variant === i ? p.onAction : p.accent }}>
                {i + 1}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={body}>
          Save the diagram and four answer tiles to the library, then review the
          question and answer key before saving the draft.
        </Text>
        <Action
          primary
          label="Build visual question"
          busy={busy}
          onPress={() => void run(generate)}
        />
      </View>
    );
  return (
    <>
      <View style={card(p)}>
        <Action
          primary
          disabled={busy}
          label={file ? 'Choose another image' : 'Upload from device'}
          onPress={() =>
            void run(async () => {
              const selection = await Picker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                preferredAssetRepresentationMode:
                  Picker.UIImagePickerPreferredAssetRepresentationMode
                    .Compatible,
                quality: 0.9,
                allowsEditing: false,
              });
              if (selection.canceled) return;
              const asset = selection.assets[0];
              if ((asset.fileSize ?? 0) > 5242880)
                throw Error('Choose a file no larger than 5 MB.');
              pick(asset);
            })
          }
        />
        <Text style={body}>
          JPEG, PNG or WebP up to 5 MB. Use diagrams you have permission to
          share.
        </Text>
        {file && (
          <>
            <Image
              contentFit="contain"
              style={{ height: 160 }}
              source={{ uri: file.uri }}
            />
            {field('Graphic name', name, title, 100)}
            {field('Image description', alt, describe, 500)}
            <Action
              busy={busy}
              disabled={!name.trim() || !alt.trim()}
              label={select ? 'Upload and use' : 'Save to library'}
              onPress={() => void run(upload)}
            />
            <Action
              label="Cancel"
              disabled={busy}
              onPress={() => pick(undefined)}
            />
          </>
        )}
      </View>
      <View style={card(p)}>
        {field('Search graphics', search, type, 100)}
        <Action
          label="Search"
          onPress={() => {
            setQuery(search.trim());
            go(1);
            refresh((n) => n + 1);
          }}
        />
        {!select && (
          <Action
            label={archived ? 'Show active graphics' : 'View archive'}
            onPress={() => {
              archive(!archived);
              go(1);
            }}
          />
        )}
      </View>
      {result?.key !== key ? (
        <ActivityIndicator color={p.accent} />
      ) : result.failed ? (
        <Action
          label="Retry loading graphics"
          onPress={() => refresh((n) => n + 1)}
        />
      ) : (
        <>
          <Text style={body}>
            {result.total} {archived ? 'archived' : 'available'} graphics
          </Text>
          {result.rows.map((row) => (
            <View key={row.id} style={card(p)}>
              <Text style={head}>{row.name}</Text>
              <LibraryImage uri={'graphic:' + row.id} alt={row.description} />
              <Text style={body}>{row.description}</Text>
              <Text style={{ color: p.muted }}>
                {row.category} / {row.width} x {row.height}
              </Text>
              {select ? (
                <Action
                  primary
                  disabled={busy}
                  label="Use graphic"
                  onPress={() => select('graphic:' + row.id, row.description)}
                />
              ) : (
                <Action
                  disabled={busy}
                  label={archived ? 'Restore' : 'Archive'}
                  onPress={() =>
                    Alert.alert(
                      archived ? 'Restore graphic?' : 'Archive graphic?',
                      'Existing questions keep this image.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Confirm',
                          onPress: () =>
                            void run(async () => {
                              await author(root + row.id + '/archive', {
                                archived: !archived,
                              });
                              go(1);
                              refresh((n) => n + 1);
                            }),
                        },
                      ]
                    )
                  }
                />
              )}
            </View>
          ))}
          {page > 1 && (
            <Action label="Previous page" onPress={() => go(page - 1)} />
          )}
          {page * 8 < result.total && (
            <Action label="Next page" onPress={() => go(page + 1)} />
          )}
        </>
      )}
    </>
  );
}
