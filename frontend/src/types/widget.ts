// src/types/widget.ts
export type WidgetShape = 'circle' | 'square' | 'pill';
export type WidgetSize = 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
export type WidgetPosition = 'right' | 'left' | 'mid-right' | 'mid-left' | 'top-right' | 'top-left';
export type DeviceDisplay = 'both' | 'desktop' | 'mobile';
export type WhatsAppType = 'web' | 'desktop';

export interface WidgetSettings {
  isEnabled: boolean;
  countryCode: string;
  phoneNumber: string;
  buttonLabel: string;
  size: WidgetSize;
  shape: WidgetShape;
  backgroundColor: string;
  textColor: string;
  showGreeting: boolean;
  greetingText: string;
  prefilledMessage: string;
  iconId: string; // e.g., 'whatsapp-default-1'
  positionDesktop: WidgetPosition;
  positionMobile: WidgetPosition;
  deviceDisplay: DeviceDisplay;
  whatsAppType: WhatsAppType;
}
