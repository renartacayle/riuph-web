import React, { useMemo, useState } from 'react';
import { type LocationProfile } from '../../utils/dataminingEngine';

export interface RegionLocationSelectorProps {
  presets: LocationProfile[];
  selectedKey: string;
  onSelect: (loc: LocationProfile) => void;
}

type CorridorKey = 'all' | 'jateng_diy' | 'jabar_banten_dki' | 'jatim' | 'bali_ntb' | 'luar_jawa';

const CORRIDOR_TABS: Array<{ id: CorridorKey; label: string }> = [
  { id: 'all', label: 'Semua (17)' },
  { id: 'jateng_diy', label: 'Jateng & DIY' },
  { id: 'jabar_banten_dki', label: 'Jabodetabek & Jabar' },
  { id: 'jatim', label: 'Jatim' },
  { id: 'bali_ntb', label: 'Bali & NTB' },
  { id: 'luar_jawa', label: 'Luar Jawa' },
];

function classifyCorridor(loc: LocationProfile): Exclude<CorridorKey, 'all'> {
  const pid = loc.province_id;
  if (pid === 13 || pid === 14) return 'jateng_diy';
  if (pid === 11 || pid === 12 || pid === 16) return 'jabar_banten_dki';
  if (pid === 15) return 'jatim';
  if (pid === 17 || pid === 18) return 'bali_ntb';
  return 'luar_jawa';
}

export const RegionLocationSelector: React.FC<RegionLocationSelectorProps> = ({
  presets,
  selectedKey,
  onSelect,
}) => {
  const [corridor, setCorridor] = useState<CorridorKey>('all');

  const visiblePresets = useMemo(() => {
    if (corridor === 'all') return presets;
    return presets.filter((loc) => classifyCorridor(loc) === corridor);
  }, [corridor, presets]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[10px] font-mono uppercase tracking-[0.05em] text-[#787774]">
          Preset Cepat {presets.length} Kota Indonesia (Beda UMK · KHL Bapanas · Cuaca Live):
        </div>
        <div className="flex flex-wrap gap-1">
          {CORRIDOR_TABS.map((tab) => {
            const active = corridor === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCorridor(tab.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#346538] text-white border-[#346538]'
                    : 'bg-white text-[#5C5B57] border-[#E5E5E0] hover:border-[#161615]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {visiblePresets.map((loc) => {
          const active = selectedKey === loc.key;
          return (
            <button
              key={loc.key}
              type="button"
              onClick={() => onSelect(loc)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer transition-colors ${
                active
                  ? 'bg-[#161615] text-white border-[#161615]'
                  : 'bg-[#F7F6F3] text-[#161615] border-[#E5E5E0] hover:border-[#161615]'
              }`}
            >
              {loc.label.replace(' (UDINUS / KostKu)', '').replace(' (Jakarta Pusat)', '')}
            </button>
          );
        })}
      </div>
    </div>
  );
};
