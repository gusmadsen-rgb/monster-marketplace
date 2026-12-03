import type { CSSProperties } from "react";
import { setByName } from "@/lib/sets";
import type { Energy } from "@/lib/types";

// Placeholder card drawings until sellers upload real photos.
const ENERGY: Record<Energy, [string, string, string, string]> = {
  Fire: ["#f7a24a", "#ffd9a0", "#ff7a3d", "M50 12c8 18 26 26 20 48-4 16-36 20-42 0-4-14 10-20 8-34 8 6 10 14 8 22 10-6 12-20 6-36z"],
  Water: ["#5aa6f0", "#cfe6ff", "#3d8be0", "M50 12C62 34 76 48 76 64a26 26 0 0 1-52 0c0-16 14-30 26-52z"],
  Grass: ["#6cc46a", "#d8f5c8", "#3fa84a", "M50 88V40M50 56C30 52 22 36 24 18c18 2 28 14 26 38zM50 46c4-18 16-28 32-28 0 18-12 30-32 28z"],
  Electric: ["#f5d33a", "#fff3b0", "#f2b705", "M56 10 28 54h18l-6 36 32-48H54z"],
  Psychic: ["#c07ad8", "#f2d8ff", "#a356c7", "M50 20a30 30 0 1 0 .1 0M50 36a14 14 0 1 0 .1 0"],
  Dragon: ["#8f86e8", "#e1defc", "#6a60d8", "M20 70c10-30 30-44 60-50-10 10-14 20-12 30 8-2 14 0 18 6-20 0-34 10-44 20z"],
  Dark: ["#6b6478", "#d9d4e0", "#4a4458", "M62 14a36 36 0 1 0 24 52A30 30 0 0 1 62 14z"],
};

type Props = { name: string; setName: string; number: string; hp: number | null; energy: Energy; holo: boolean; sealed: boolean };

export default function CardArt({ name, setName, number, hp, energy, holo, sealed }: Props) {
  const [c1, c2, c3, path] = ENERGY[energy] ?? ENERGY.Psychic;
  const set = setByName(setName);
  if (sealed) {
    const style = { "--c1": set?.color ?? c1, "--c2": c2, "--c3": c3 } as CSSProperties;
    return <div className="pack" style={style}>{setName}<br />{/box/i.test(name) ? "BOOSTER BOX" : "BOOSTER"}</div>;
  }
  const style = { "--c1": c1, "--c2": c2, "--c3": c3 } as CSSProperties;
  return (
    <div className={`card${holo ? " holo" : ""}`} style={style}>
      <div className="in">
        <div className="nm"><span>{name}</span>{hp ? <span>{hp} HP</span> : null}</div>
        <div className="art">
          <svg viewBox="0 0 100 100" aria-hidden="true"><path d={path} fill="#fff" fillOpacity=".9" stroke="#17131c" strokeWidth="3" strokeLinejoin="round" /></svg>
        </div>
        <div className="ft"><span>{setName}</span><span>{number}</span></div>
      </div>
    </div>
  );
}
