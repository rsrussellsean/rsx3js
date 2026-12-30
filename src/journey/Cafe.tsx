"use client";
import dynamic from "next/dynamic";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import { sendLetter } from "@/lib/mail";
import type { Act, ContactWorld, Layout } from "@/worlds/contact/ContactWorld";
import MenuBoard from "@/worlds/contact/MenuBoard";
import { viewOf } from "@/worlds/contact/view";

const CafeScene = dynamic(() => import("./CafeScene"), { ssr: false });
const NOWHERE = { x: 0, y: 0, w: 0, h: 0 }, BESIDE: Layout = { board: { x: 0.52, y: 0.08, w: 0.44, h: 0.84 }, him: NOWHERE, cup: NOWHERE }, BELOW: Layout = { ...BESIDE, board: null };

/** The pixel café at the end of the scroll. `near`: time to load it; `shown`: it can be seen; `here`: the visitor has arrived. `gl` is null until known; without 3D the form lies on a still picture. */
export default memo(function Cafe({ near, shown, here, gl }: { near: boolean; shown: boolean; here: boolean; gl: boolean | null }) {
  const world = useRef<ContactWorld | null>(null), acts = useRef<Act[]>([]), [wanted, want] = useState(false), [live, setLive] = useState(false), [broken, setBroken] = useState(false), [layout, place] = useState<Layout | null>(null), [box, setBox] = useState(false);
  if (near && !wanted) want(true); // once loaded it stays
  const still = broken || gl === false, act = useCallback((a: Act) => { if (world.current) acts.current.push(a); }, []), view = useMemo(() => viewOf(() => world.current), []);
  const meet = useCallback((w: ContactWorld | null) => { world.current = w; }, []), fail = useCallback(() => { setBroken(true); setBox(false); }, []), asked = useCallback(() => acts.current.splice(0), []);
  const at = still ? (wanted && matchMedia("(max-aspect-ratio: 19/20)").matches ? BELOW : BESIDE) : layout;
  return (
    <>
      {wanted && gl && !broken && <CafeScene meet={meet} asked={asked} drawing={shown || !live} here={here} place={place} ready={() => setLive(true)} fail={fail} />}
      {wanted && at && <MenuBoard layout={at} act={act} view={view} box={box} setBox={setBox} send={sendLetter} here={here} still={still} />}
      <div className={`cafeStill ${still ? "under" : live ? "gone" : ""}`} />
    </>
  );
});
