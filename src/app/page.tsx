'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Hud } from '@/components/Hud/Hud';
import { ObjectTooltip } from '@/components/ObjectTooltip/ObjectTooltip';
import { ObjectDetailPanel } from '@/components/ObjectDetailPanel/ObjectDetailPanel';
import { IntroScreen } from '@/components/IntroScreen/IntroScreen';
import { ListView } from '@/components/ListView/ListView';
import { useRoomStore } from '@/store/useRoomStore';

// WebGL only runs in the browser.
const RoomScene = dynamic(() => import('@/components/RoomScene/RoomScene'), { ssr: false });

function canShow3D() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

export default function Page() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const phase = useRoomStore((s) => s.phase);
  useEffect(() => setWebgl(canShow3D()), []);

  // Asset paths stay relative so the exported site works from any folder.
  return (
    <main data-phase={phase}>
      {webgl && <RoomScene assetBase="./" />}
      {webgl !== null && <IntroScreen fallback={!webgl} />}
      {webgl && phase === 'room' && (
        <>
          <Hud />
          <ObjectTooltip />
          <ObjectDetailPanel assetBase="./" />
          <ListView />
        </>
      )}
      {webgl === false && phase === 'room' && <ListView standalone />}
      <noscript>
        <p className="noscript">A little world of mine needs JavaScript to open the room.</p>
      </noscript>
    </main>
  );
}
