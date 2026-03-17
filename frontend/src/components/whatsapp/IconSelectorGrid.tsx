import React from 'react';
import * as Icons from 'lucide-react';
import { WidgetSettings } from '../../types/widget';
import { cn } from '../../utils/cn';

import WaIcon1 from '../../assets/wa1.svg?react';
import WaIcon2 from '../../assets/wa2.svg?react';
import WaIcon3 from '../../assets/wa3.svg?react';
import WaIcon4 from '../../assets/wa4.svg?react';
import WaIcon5 from '../../assets/wa5.svg?react';
import WaIcon6 from '../../assets/wa6.svg?react';

type SvgComp = React.FC<React.SVGProps<SVGSVGElement>>;

export const ICONS: { id: string; Svg: SvgComp }[] = [
  { id: 'wa-icon-1', Svg: WaIcon1 },
  { id: 'wa-icon-2', Svg: WaIcon2 },
  { id: 'wa-icon-3', Svg: WaIcon3 },
  { id: 'wa-icon-4', Svg: WaIcon4 },
  { id: 'wa-icon-5', Svg: WaIcon5 },
  { id: 'wa-icon-6', Svg: WaIcon6 },
];

interface IconSelectorGridProps {
  settings: WidgetSettings;
  dispatch: React.Dispatch<any>;
}

export default function IconSelectorGrid({ settings, dispatch }: IconSelectorGridProps) {
  return (
    <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
      {ICONS.map(({ id, Svg }) => {
        const isActive = settings.iconId === id;
        return (
          <button
            key={id}
            type="button"
            className={cn(
              'relative flex h-20 w-20 items-center justify-center rounded-lg border-2 bg-white',
              isActive ? 'border-blue-500' : 'border-gray-300'
            )}
            onClick={() => dispatch({ type: 'SET_FIELD', field: 'iconId', value: id })}
          >
            <Svg className="h-10 w-10" />
            {isActive && (
              <div className="absolute -bottom-2 -right-2 rounded-full bg-blue-500 text-white">
                <Icons.CheckCircle className="h-5 w-5" />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
