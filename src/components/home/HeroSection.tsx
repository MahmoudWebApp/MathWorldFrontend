"use client";

import { useId, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSelector } from "react-redux";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ArrowUpLeft } from "lucide-react";
import { Link } from "@/i18n/routing";
import type { RootState } from "@/store";
import styles from "./MathematicalArchitecture.module.css";

type Point = { x: number; y: number; z: number };

// Original parametric Möbius surface. The actual projection changes with the
// control; there are no image assets, remote shaders or animation loops.
function point(u: number, v: number, angle: number): Point {
  const r = 1.52 + v * Math.cos(u / 2);
  const x = r * Math.cos(u);
  const y = r * Math.sin(u);
  const z = v * Math.sin(u / 2);
  const a = angle * Math.PI / 180;
  const xx = x * Math.cos(a) + y * Math.sin(a);
  const yy = -x * Math.sin(a) + y * Math.cos(a);
  const tilt = .72;
  const depth = yy * Math.sin(tilt) + z * Math.cos(tilt);
  const vertical = yy * Math.cos(tilt) - z * Math.sin(tilt);
  const scale = 116 * 5 / (5 - depth);
  return { x: 320 + xx * scale, y: 233 - vertical * scale, z: depth };
}
const xy = (p: Point) => p.x.toFixed(2) + "," + p.y.toFixed(2);

function MathematicalField({ ar }: { ar: boolean }) {
  const [angle, setAngle] = useState(24);
  const id = useId();
  const scene = useMemo(() => {
    const faces = Array.from({ length: 64 }, (_, i) => {
      const u = i * Math.PI * 2 / 64;
      const next = (i + 1) * Math.PI * 2 / 64;
      const ps = [point(u, -.72, angle), point(next, -.72, angle), point(next, .72, angle), point(u, .72, angle)];
      return { i, path: ps.map(xy).join(" "), depth: ps.reduce((a, p) => a + p.z, 0) / 4,
        hue: 262 + 63 * (1 + Math.cos(u)) / 2 };
    }).sort((a, b) => a.depth - b.depth);
    const contours = [-.72, -.36, 0, .36, .72].map(v =>
      Array.from({ length: 129 }, (_, i) => xy(point(i * Math.PI * 2 / 128, v, angle))).join(" "));
    return { faces, contours };
  }, [angle]);
  return (
    <figure className={styles.field} data-math-architecture-field>
      <div className={styles.fieldHeader}>
        <span><i aria-hidden="true" /> {ar ? "مختبر الشكل" : "FORM LAB"}</span>
        <span dir="ltr">M / 01</span>
      </div>
      <svg className={styles.surface} viewBox="0 0 640 480" role="img"
        aria-label={ar ? "إسقاط ثلاثي الأبعاد لشريط موبيوس، يتغير حسب زاوية الدوران" : "Three-dimensional projection of a Möbius strip, controlled by rotation"}>
        <defs>
          <pattern id={id + "-grid"} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="#fff" strokeOpacity=".065" strokeWidth="1"/>
          </pattern>
          <radialGradient id={id + "-glow"}>
            <stop stopColor="#5c24ff" stopOpacity=".30"/>
            <stop offset="1" stopColor="#5c24ff" stopOpacity="0"/>
          </radialGradient>
        </defs>
        <rect x="16" y="12" width="608" height="456" fill={"url(#"+id+"-grid)"}/>
        <ellipse cx="320" cy="235" rx="300" ry="214" fill={"url(#"+id+"-glow)"}/>
        <g fill="none" stroke="#d8c8ff" strokeOpacity=".28" strokeWidth="1">
          <circle cx="320" cy="233" r="205" strokeDasharray="2 7"/>
          <path d="M64 233H576M320 25V443" strokeDasharray="4 8"/>
          <path d="M20 46V16H50M590 16H620V46M20 433V463H50M590 463H620V433"/>
        </g>
        {scene.faces.map(f => <polygon key={f.i} points={f.path}
          fill={"hsl("+f.hue.toFixed(0)+" 87% "+(51+f.depth*8).toFixed(0)+"%)"}
          stroke="#ede2ff" strokeOpacity=".36" strokeWidth=".7"/>)}
        {scene.contours.map((line,i)=><polyline key={i} points={line} fill="none"
          stroke="#f4d8ff" strokeOpacity={i===2?.5:.23} strokeWidth=".8"/>)}
        <g fill="#e1d7f0" fontSize="12" fontFamily="monospace">
          <text x="32" y="37">01</text><text x="608" y="449" textAnchor="end">2π</text>
          <text x="330" y="42">y</text><text x="574" y="223">x</text>
        </g>
      </svg>
      <figcaption className={styles.fieldCaption}>
        <div><strong>{ar ? "شريط موبيوس" : "Möbius strip"}</strong>
          <span dir="ltr">u ∈ [0, 2π]</span></div>
        <div className={styles.control}>
          <label htmlFor={id} >{ar ? "زاوية الدوران" : "Rotation"} <output htmlFor={id} dir="ltr">{angle}°</output></label>
          <input id={id} type="range" min="0" max="360" step="1" value={angle}
            onChange={event => setAngle(Number(event.currentTarget.value))} dir="ltr"
            data-architecture-rotation/>
        </div>
      </figcaption>
    </figure>
  );
}

export function HeroSection() {
  const t = useTranslations();
  const ar = useLocale() === "ar";
  const { user, token } = useSelector((state: RootState) => state.auth);
  const isAuthenticated = Boolean(user && token);
  const reduced = useReducedMotion();
  const Arrow = ar ? ArrowUpLeft : ArrowUpRight;
  const words = t("hero.title").split(" ");
  const emphasis = words.pop();
  return (
    <section className={styles.hero} data-architecture-hero>
      <div className={styles.plate}>
        <div className={styles.index} aria-hidden="true"><span dir="ltr">01 / ∞</span><span>{ar ? "عالم من الاحتمالات" : "A WORLD OF POSSIBILITIES"}</span></div>
        <div className={styles.heroGrid}>
          <motion.div className={styles.editorial} initial={reduced ? false : { opacity: .94, y: 12 }}
            animate={{ y: 0, opacity: 1 }} transition={{ duration: reduced ? 0 : .46, ease: [0.2, 0.8, 0.2, 1] }}>
            <p className={styles.kicker}><span aria-hidden="true">+</span>{t("hero.tagline")}</p>
            <h1 className={styles.title}>{words.join(" ")}{" "}<span>{emphasis}</span></h1>
            <p className={styles.subtitle}>{t("hero.subtitle")}</p>
            <div className={styles.actions}>
              <Link className={styles.primaryAction} href="/stages">
                <span>{t("hero.browseStages")}</span>
                <motion.span className={styles.actionIcon} whileTap={reduced?undefined:{scale:.88}}><Arrow aria-hidden="true" /></motion.span>
              </Link>
              <Link className={styles.secondaryAction} href={isAuthenticated && user?.Role === "Student" ? "/dashboard/categories" : isAuthenticated ? "/admin" : "/login"}>
                {isAuthenticated ? t("nav.dashboard") : t("nav.login")}
                <Arrow size={19} aria-hidden="true"/>
              </Link>
            </div>
          </motion.div>
          <MathematicalField ar={ar}/>
        </div>
        <div className={styles.bottomRule} aria-hidden="true"><span dir="ltr">MATHSUPER / 01</span><span>{ar ? "فكّر · استكشف · تعلّم" : "THINK / EXPLORE / LEARN"}</span></div>
      </div>
    </section>
  );
}
