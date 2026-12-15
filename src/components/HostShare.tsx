'use client';

import { useEffect, useState } from 'react';
import type { SeatRef } from '@/booth/submit-seat';
import { watchSession } from '@/booth/watch-session';
import { ShareScreen } from './ShareScreen';
import { StripResult } from './StripResult';

interface HostShareProps {
  seat: SeatRef;
  hostName: string;
}

/** The host's wait: the invite, then the strip as soon as the guest finishes. */
export function HostShare({ seat, hostName }: HostShareProps) {
  const [isComplete, setIsComplete] = useState(false);

  useEffect(
    () => watchSession(seat.code, () => setIsComplete(true)),
    [seat.code],
  );

  if (isComplete) {
    return <StripResult code={seat.code} seatToken={seat.seatToken} />;
  }
  return (
    <ShareScreen
      code={seat.code}
      seatToken={seat.seatToken}
      hostName={hostName}
    />
  );
}
