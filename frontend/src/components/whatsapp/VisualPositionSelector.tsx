import React, { useState } from 'react';
import { WidgetSettings, WidgetPosition } from '../../types/widget';
import { RadioButton, Text, BlockStack, Tooltip, Icon, InlineStack } from '@shopify/polaris';
import { InfoIcon } from '@shopify/polaris-icons';

interface VisualPositionSelectorProps {
  settings: WidgetSettings;
  dispatch: React.Dispatch<any>;
}

type Device = 'desktop' | 'mobile';

const POSITIONS: { label: string; value: WidgetPosition; description: string }[] = [
  { label: 'Left', value: 'left', description: 'Bottom left corner of the screen' },
  { label: 'Right', value: 'right', description: 'Bottom right corner of the screen' },
  // { label: 'Left + 1.25cm', value: 'mid-left', description: '1.25cm above the bottom left corner' },
  // { label: 'Right + 1.25cm', value: 'mid-right', description: '1.25cm above the bottom right corner' },
  // { label: 'Left + 2.5cm', value: 'top-left', description: '2.5cm above the bottom left corner' },
  // { label: 'Right + 2.5cm', value: 'top-right', description: '2.5cm above the bottom right corner' },
];

export default function VisualPositionSelector({ settings, dispatch }: VisualPositionSelectorProps) {
  const [device, setDevice] = useState<Device>('desktop');

  const selectedPosition = device === 'desktop' ? settings.positionDesktop : settings.positionMobile;
  const fieldName = device === 'desktop' ? 'positionDesktop' : 'positionMobile';

  const setPosition = (position: WidgetPosition) => {
    dispatch({ type: 'SET_FIELD', field: fieldName, value: position });
  };

  return (
    <BlockStack gap="400">
      {/* <div className="flex justify-center gap-4">
        <RadioButton label="Desktop" checked={device === 'desktop'} onChange={() => setDevice('desktop')} />
        <RadioButton label="Mobile" checked={device === 'mobile'} onChange={() => setDevice('mobile')} />
      </div> */}
      <div className="grid grid-cols-2 gap-x-8 gap-y-2">
        {POSITIONS.map(({ label, value, description }) => (
          <InlineStack key={value} gap="100" blockAlign="center">
            <RadioButton
              label={label}
              checked={selectedPosition === value}
              onChange={() => setPosition(value)}
            />
            <Tooltip content={description}>
              <Icon source={InfoIcon} />
            </Tooltip>
          </InlineStack>
        ))}
      </div>
    </BlockStack>
  );
}
