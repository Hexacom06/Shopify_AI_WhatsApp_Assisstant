
import * as React from 'react';
import { ExternalLink, Reply } from 'lucide-react';

export type PhonePreviewButton = {
  text: string;
  type: 'URL' | 'QUICK_REPLY';
};

export type PhonePreviewProps = {
  imageSrc?: string;
  message: string;
  buttons?: PhonePreviewButton[];
  footer?: string;
};

export default function PhonePreview({ imageSrc, message, buttons = [], footer }: PhonePreviewProps) {
  const urlButtons = buttons.filter(b => b.type === 'URL');
  const replyButtons = buttons.filter(b => b.type === 'QUICK_REPLY');

  return (
    <div className="mx-auto w-[320px] rounded-2xl border border-gray-300 bg-[#E8DED3] p-3">
      {/* Header */}
      <div className="mb-2 h-7 rounded-t-lg bg-[#0A5C54]" />

      {/* Meta System Message */}
      <div className="mb-2.5 rounded-lg bg-[#DFF2D9] p-2 text-center text-xs text-[#1F3D2E]">
        This business uses a secure service from Meta to manage this chat. Tap to learn more
      </div>

      {/* Message Bubble */}
      <div className="rounded-lg bg-white p-2.5 text-sm text-gray-800 shadow-sm">
        {imageSrc && (
          <div className="mb-2 overflow-hidden rounded-lg bg-black">
            <img src={imageSrc} alt="product" className="block w-full" />
          </div>
        )}
        <p className="whitespace-pre-wrap">{message}</p>
        {footer && (
            <p className="mt-2 whitespace-pre-wrap text-xs text-gray-500">{footer}</p>
        )}
        <div className="mt-1 text-right text-xs text-gray-400">15:56</div>
      </div>

      {/* Buttons */}
      <div className="mt-1 flex flex-col items-center divide-y divide-gray-200 rounded-b-lg bg-white/80 backdrop-blur-sm">
        {urlButtons.map((button, i) => (
          <div key={i} className="flex w-full items-center justify-center gap-2 py-2.5 text-sm text-blue-600">
            <ExternalLink className="h-4 w-4" />
            <span>{button.text}</span>
          </div>
        ))}
        {replyButtons.map((button, i) => (
          <div key={i} className="flex w-full items-center justify-center gap-2 py-2.5 text-sm text-blue-600">
            <Reply className="h-4 w-4" />
            <span>{button.text}</span>
          </div>
        ))}
      </div>

      {/* Composer */}
      <div className="mt-2.5 rounded-2xl bg-white p-2 text-sm text-gray-500">
        Type a message
      </div>
    </div>
  );
}
