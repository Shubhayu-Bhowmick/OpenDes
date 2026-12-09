/** The sunrise glow behind the composer: neel sky over a kesar horizon. */
export function Subah({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`subah ${className}`}>
      <div className="subah__layer subah__sky" />
      <div className="subah__layer subah__sun" />
      <div className="subah__layer subah__core" />
      <div className="subah__fade" />
      <div className="grain" />
    </div>
  );
}
