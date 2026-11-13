import React from 'react';
import { splitTextByVisualItems } from '../utils/visualCatalog';

interface HighlightedEquipmentTextProps {
  text: string;
  onEquipmentClick?: (visualItemId: string) => void;
  variant?: 'default' | 'on-dark' | 'subtle';
}

export const HighlightedEquipmentText: React.FC<HighlightedEquipmentTextProps> = ({
  text,
  onEquipmentClick,
  variant = 'default',
}) => {
  if (!onEquipmentClick) {
    return <>{text}</>;
  }

  const segments = splitTextByVisualItems(text);

  const getClasses = (kind: 'equipment' | 'exercise') => {
    if (variant === 'on-dark') {
      return kind === 'exercise'
        ? 'inline font-semibold text-white bg-white/15 hover:bg-white/25 underline decoration-[#fde68a] decoration-2 underline-offset-2 rounded px-1 py-0.5 transition-colors cursor-pointer'
        : 'inline font-semibold text-white bg-white/15 hover:bg-white/25 underline decoration-[#d2e3d7] decoration-2 underline-offset-2 rounded px-1 py-0.5 transition-colors cursor-pointer';
    }
    if (variant === 'subtle') {
      return kind === 'exercise'
        ? 'inline font-medium text-[#ad5733] hover:bg-[#fff3ec] underline decoration-[#ad5733]/80 decoration-2 underline-offset-2 rounded px-0.5 transition-colors cursor-pointer'
        : 'inline font-medium text-[#1f4d36] hover:bg-[#eef4f0] underline decoration-[#1f4d36]/80 decoration-2 underline-offset-2 rounded px-0.5 transition-colors cursor-pointer';
    }
    return kind === 'exercise'
      ? 'inline font-semibold text-[#ad5733] bg-[#fff5ef] hover:bg-[#ffe8db] underline decoration-[#ad5733] decoration-2 underline-offset-2 rounded px-1 py-0.5 transition-colors cursor-pointer'
      : 'inline font-semibold text-[#1f4d36] bg-[#eef4f0]/90 hover:bg-[#d2e3d7] underline decoration-[#1f4d36] decoration-2 underline-offset-2 rounded px-1 py-0.5 transition-colors cursor-pointer';
  };

  return (
    <>
      {segments.map((segment, index) => {
        if (!segment.item) {
          return <React.Fragment key={index}>{segment.text}</React.Fragment>;
        }
        const matchedItem = segment.item;
        const tooltipLabel =
          matchedItem.kind === 'exercise'
            ? `Click to view ${matchedItem.name} proper form in Visual Guide`
            : `Click to view ${matchedItem.name} in Visual Guide`;

        return (
          <button
            key={`${index}-${matchedItem.id}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEquipmentClick(matchedItem.id);
            }}
            className={getClasses(matchedItem.kind)}
            title={tooltipLabel}
          >
            {segment.text}
          </button>
        );
      })}
    </>
  );
};
