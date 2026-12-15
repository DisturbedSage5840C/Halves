interface CurtainProps {
  open: boolean;
}

/**
 * Two red panels that part over the viewfinder. Decorative only: it is hidden
 * from assistive technology and never takes taps, so it cannot trap anyone
 * behind it. Motion is plain CSS so it costs no JavaScript and can be turned
 * off with `prefers-reduced-motion`.
 */
export function Curtain({ open }: CurtainProps) {
  return (
    <div
      data-testid="curtain"
      data-state={open ? 'open' : 'closed'}
      aria-hidden="true"
      className="curtain pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      <span className="curtain-panel curtain-panel-left" />
      <span className="curtain-panel curtain-panel-right" />
    </div>
  );
}
