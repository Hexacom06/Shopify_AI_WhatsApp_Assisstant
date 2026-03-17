import React, { useMemo } from 'react';
import { Card, Text, BlockStack } from '@shopify/polaris';
import { WidgetSettings } from '../../types/widget';
import * as Icons from 'lucide-react';
import { ICONS } from './IconSelectorGrid';
import { cn } from '../../utils/cn';

interface PreviewPaneProps {
  settings: WidgetSettings;
}

function sizeToPx(size: string) {
  switch (size) {
    case 'sm': return 40;
    case 'md': return 48;
    case 'lg': return 56;
    case 'xl': return 64;
    case 'xxl': return 72;
    default: return 48;
  }
}

export default function PreviewPane({ settings }: PreviewPaneProps) {
  const IconComponent = useMemo(() => {
    const iconData = ICONS.find(i => i.id === settings.iconId);
    if (iconData) {
      const LucideIcon = (Icons as any)[iconData.lucideName];
      return LucideIcon ? <LucideIcon {...iconData.props} /> : <Icons.MessageCircle />;
    }
    return <Icons.MessageCircle />;
  }, [settings.iconId]);

  const positionStyles = useMemo(() => {
    const baseOffset = '1.5rem';
    const style: React.CSSProperties = {
      position: 'absolute',
      bottom: baseOffset,
      transition: 'all 0.3s ease',
      zIndex: 10,
    };

    if (settings.positionDesktop.includes('left')) {
      style.left = baseOffset;
    } else {
      style.right = baseOffset;
    }

    if (settings.positionDesktop.startsWith('top')) {
      style.top = baseOffset;
      delete style.bottom;
    }

    if (settings.positionDesktop.startsWith('mid-')) {
      style.top = '50%';
      delete style.bottom;
      style.transform = 'translateY(-50%)';
    }

    return style;
  }, [settings.positionDesktop]);

  const s = sizeToPx(settings.size);

  const shapeClasses = useMemo(() => {
    switch (settings.shape) {
      case 'circle': return 'rounded-full';
      case 'square': return 'rounded-lg';
      case 'pill': return 'rounded-full px-4';
      default: return 'rounded-full';
    }
  }, [settings.shape]);

  return (
    <Card>
      <BlockStack gap='400'>
        <Text as='h2' variant='headingSm'>Live Preview</Text>

        {!settings.isEnabled ? (
          <Text as='p' tone='subdued'>Enable to preview</Text>
        ) : (
          <div className='relative h-[420px] w-full overflow-hidden rounded-lg bg-white'>
            <button
              type='button'
              className={cn(
                'absolute flex items-center justify-center p-3 transition-transform duration-150 ease-in-out hover:scale-105',
                shapeClasses
              )}
              style={{
                ...positionStyles,
                width: settings.shape === 'pill' ? 'auto' : s,
                height: s,
                backgroundColor: settings.backgroundColor || '#25D366',
                color: settings.textColor || '#fff',
              }}
              title={settings.buttonLabel || 'Chat on WhatsApp'}
            >
              <div className={cn(settings.shape !== 'pill' && 'scale-150')}>
                {IconComponent}
              </div>
              {settings.shape === 'pill' && (
                <span className='ml-2 font-bold'>{settings.buttonLabel}</span>
              )}
            </button>
          </div>
        )}
      </BlockStack>
    </Card>
  );
}

