import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  useColorScheme,
  View,
  type ViewStyle,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  palettes,
  readMode,
  resolveMode,
  modes,
  type Mode,
  type Palette,
} from './palette';
const key = 'iqmeridian.appearance';
const Theme = createContext<{
  p: Palette;
  dark: boolean;
  mode: Mode;
  save: (mode: Mode) => void;
  busy: boolean;
  failed: boolean;
} | null>(null);
export function usePrism() {
  const value = useContext(Theme);
  if (!value) throw Error('Missing Prism provider');
  return value;
}
export function PrismProvider({ children }: { children: ReactNode }) {
  const device = useColorScheme();
  const [mode, setMode] = useState<Mode>('device');
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const value =
          Platform.OS === 'web'
            ? localStorage.getItem(key)
            : await SecureStore.getItemAsync(key);
        if (live) setMode(readMode(value));
      } catch {
        if (live) setFailed(true);
      } finally {
        if (live) setBusy(false);
      }
    }
    void load();
    return () => {
      live = false;
    };
  }, []);
  async function save(next: Mode) {
    if (busy) return;
    setMode(next);
    setBusy(true);
    setFailed(false);
    try {
      if (Platform.OS === 'web') localStorage.setItem(key, next);
      else await SecureStore.setItemAsync(key, next);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  const scheme = resolveMode(mode, device);
  return (
    <Theme.Provider
      value={{
        p: palettes[scheme],
        dark: scheme === 'dark',
        mode,
        save,
        busy,
        failed,
      }}
    >
      {children}
    </Theme.Provider>
  );
}
export function themed<T>(factory: (p: Palette) => T) {
  const styles = {
    dark: factory(palettes.dark),
    light: factory(palettes.light),
  };
  return function useStyles() {
    return styles[usePrism().dark ? 'dark' : 'light'];
  };
}
export function card(p: Palette): ViewStyle {
  return {
    backgroundColor: p.surface,
    padding: 18,
    borderRadius: 20,
    borderColor: p.border,
    borderWidth: 1,
    gap: 12,
  };
}
export function AppearancePicker() {
  const { p, mode, save, busy, failed } = usePrism();
  return (
    <View style={card(p)}>
      <Text
        accessibilityRole="header"
        style={{ fontSize: 19, fontWeight: '800', color: p.title }}
      >
        Appearance
      </Text>
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}
      >
        {modes.map((item) => (
          <Pressable
            key={item}
            accessibilityRole="radio"
            accessibilityState={{ checked: item === mode, disabled: busy }}
            disabled={busy}
            onPress={() => save(item)}
            style={{
              minWidth: 76,
              flexGrow: 1,
              minHeight: 48,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: mode === item ? p.action : p.soft,
              borderRadius: 12,
              padding: 8,
            }}
          >
            <Text
              style={{
                color: mode === item ? p.onAction : p.accent,
                fontWeight: '700',
              }}
            >
              {item === 'device'
                ? 'Device'
                : item === 'dark'
                  ? 'Dark'
                  : 'Light'}
            </Text>
          </Pressable>
        ))}
      </View>
      {failed && (
        <Text accessibilityRole="alert" style={{ color: p.danger }}>
          Appearance settings are unavailable. Select a theme to try saving
          again.
        </Text>
      )}
    </View>
  );
}
export function Action({
  label,
  onPress,
  primary = false,
  disabled = false,
  busy = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  busy?: boolean;
}) {
  const { p } = usePrism();
  const color = primary ? p.onAction : p.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: primary ? p.action : p.soft,
        minHeight: primary ? 54 : 48,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 10,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed || (disabled && !busy) ? 0.6 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text
          style={{
            color,
            fontSize: 16,
            textAlign: 'center',
            fontWeight: '800',
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
