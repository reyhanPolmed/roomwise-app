import { PanelsTopLeft } from "lucide-react";
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <PanelsTopLeft size={22} strokeWidth={1.7} />
      </span>
      <span>
        roomwise<span className="brand-dot">.</span>
      </span>
    </span>
  );
}
