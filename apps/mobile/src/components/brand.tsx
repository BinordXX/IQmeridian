import { usePrism } from '@/components/prism';
import { Image } from 'react-native';

export function Brand({
  stacked = false,
  compact = false,
}: {
  stacked?: boolean;
  compact?: boolean;
}) {
  const { dark } = usePrism();
  return (
    <Image
      accessible
      accessibilityLabel="IQMeridian"
      accessibilityRole="image"
      resizeMode="contain"
      source={
        stacked
          ? dark
            ? require('../../assets/prism/primary-on-dark.png')
            : require('../../assets/prism/primary-on-light.png')
          : dark
            ? require('../../assets/prism/horizontal-on-dark.png')
            : require('../../assets/prism/horizontal-on-light.png')
      }
      style={{
        width: '100%',
        maxWidth: stacked ? 264 : compact ? 144 : 180,
        aspectRatio: stacked ? 480 / 320 : 600 / 112,
        alignSelf: stacked ? 'center' : 'auto',
        flexShrink: compact ? 1 : 0,
      }}
    />
  );
}
