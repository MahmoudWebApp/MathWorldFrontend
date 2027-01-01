"use client";

import { useId, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSelector } from "react-redux";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ArrowUpLeft } from "lucide-react";
import { Link } from "@/i18n/routing";
import { pickLocaleText } from "@/i18n/text";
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

function MathematicalField({ locale }: { locale: string }) {
  const [angle, setAngle] = useState(24);
  const id = useId();
  const scene = useMemo(() => {
    // Tessellate in both directions. Shade each patch using its projected
    // normal, then paint far-to-near so the mesh retains its surface depth.
    const steps=80, strips=8;
    // Adjacent faces share projected vertices. Compute the lattice once per
    // input angle, including both ends of the twisted seam.
    const lattice=Array.from({length:steps+1},(_,row)=>
      Array.from({length:strips+1},(_,col)=>
        point(row*2*Math.PI/steps,-.72+col*1.44/strips,angle)));
    const faces=Array.from({length:steps*strips},(_,i)=>{
      const row=Math.floor(i/strips),col=i%strips;
      const u=row*2*Math.PI/steps;
      const ps=[lattice[row][col],lattice[row+1][col],lattice[row+1][col+1],lattice[row][col+1]];
      const a={x:ps[1].x-ps[0].x,y:ps[1].y-ps[0].y,z:(ps[1].z-ps[0].z)*116};
      const b={x:ps[3].x-ps[0].x,y:ps[3].y-ps[0].y,z:(ps[3].z-ps[0].z)*116};
      const nx=a.y*b.z-a.z*b.y,ny=a.z*b.x-a.x*b.z,nz=a.x*b.y-a.y*b.x;
      const length=Math.hypot(nx,ny,nz)||1;
      const diffuse=Math.abs((-.37*nx-.55*ny+.75*nz)/length);
      const blend=(1+Math.cos(u-.65))/2;
      return {i,path:ps.map(xy).join(" "),depth:ps.reduce((sum,p)=>sum+p.z,0)/4,
        hue:258+72*blend,light:35+29*diffuse+5*blend};
    }).sort((a,b)=>a.depth-b.depth);
    return {faces};
  }, [angle]);
  return (
    <figure className={styles.field} data-math-architecture-field>
      <div className={styles.fieldHeader}>
        <span><i aria-hidden="true" /> {pickLocaleText(locale, "مختبر الشكل", "FORM LAB", "VORMLAB")}</span>
        <span dir="ltr">M / 01</span>
      </div>
      <svg className={styles.surface} viewBox="0 0 640 480" role="img"
        aria-label={pickLocaleText(locale, "إسقاط ثلاثي الأبعاد لشريط موبيوس، يتغير حسب زاوية الدوران", "Three-dimensional projection of a Möbius strip, controlled by rotation", "Driedimensionale projectie van een Möbiusband, bestuurbaar met de draaihoek")}>
        <defs>
          <pattern id={id + "-grid"} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="currentColor" strokeOpacity=".075" strokeWidth="1"/>
          </pattern>
          <radialGradient id={id + "-glow"}>
            <stop stopColor="#5c24ff" stopOpacity=".17"/>
            <stop offset="1" stopColor="#5c24ff" stopOpacity="0"/>
          </radialGradient>
        </defs>
        <rect x="16" y="12" width="608" height="456" fill={"url(#"+id+"-grid)"}/>
        <ellipse cx="320" cy="235" rx="300" ry="214" fill={"url(#"+id+"-glow)"}/>
        <g fill="none" stroke="currentColor" strokeOpacity=".28" strokeWidth="1">
          <circle cx="320" cy="233" r="205" strokeDasharray="2 7"/>
          <ellipse cx="320" cy="233" rx="270" ry="92" transform="rotate(-18 320 233)"/>
          <ellipse cx="320" cy="233" rx="265" ry="95" transform="rotate(32 320 233)" strokeDasharray="1 5"/>
          {Array.from({length:9},(_,i)=><path key={i} d={`M${35+i*17} 440 V${220-i*9} A${285-i*17} ${190-i*9} 0 0 1 ${605-i*17} ${220-i*9} V440`} strokeOpacity=".12"/>)}
          <path d="M64 233H576M320 25V443" strokeDasharray="4 8"/>
          <path d="M20 46V16H50M590 16H620V46M20 433V463H50M590 463H620V433"/>
        </g>
        {scene.faces.map(f => <polygon key={f.i} points={f.path}
          fill={"hsl("+f.hue.toFixed(0)+" 87% "+f.light.toFixed(0)+"%)"}
          stroke="#f3e8ff" strokeOpacity=".42" strokeWidth=".48"/>)}
        <g fill="currentColor" fontSize="12" fontFamily="monospace">
          <text x="32" y="37">01</text><text x="608" y="449" textAnchor="end">2π</text>
          <text x="330" y="42">y</text><text x="574" y="223">x</text>
        </g>
      </svg>
      <figcaption className={styles.fieldCaption}>
        <div><strong>{pickLocaleText(locale, "شريط موبيوس", "Möbius strip", "Möbiusband")}</strong>
          <span dir="ltr">u ∈ [0, 2π] · χ = 0</span></div>
        <div className={styles.control}>
          <label htmlFor={id} >{pickLocaleText(locale, "زاوية الدوران", "Rotation", "Draaihoek")} <output htmlFor={id} dir="ltr">{angle}°</output></label>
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
  const locale = useLocale();
  const ar = locale === "ar";
  const { user, token } = useSelector((state: RootState) => state.auth);
  const isAuthenticated = Boolean(user && token);
  const reduced = useReducedMotion();
  const Arrow = ar ? ArrowUpLeft : ArrowUpRight;
  const words = t("hero.title").split(" ");
  const emphasis = words.pop();
  return (
    <section className={styles.hero} data-architecture-hero>
      <div className={styles.plate}>
        <div className={styles.index} aria-hidden="true"><span dir="ltr">01 / ∞</span><span>{pickLocaleText(locale, "عالم من الاحتمالات", "A WORLD OF POSSIBILITIES", "EEN WERELD VOL MOGELIJKHEDEN")}</span></div>
        <div className={styles.heroGrid}>
          <motion.div className={styles.editorial} initial={{ opacity: .94, y: 12 }}
            animate={{ y: 0, opacity: 1 }} transition={{ duration: reduced ? 0 : .46, ease: [0.2, 0.8, 0.2, 1] }}>
            <p className={styles.kicker}><span aria-hidden="true">+</span>{t("hero.tagline")}</p>
            <h1 className={styles.title}>{words.join(" ")}{" "}<span className="sr-title-accent">{emphasis}</span></h1>
            <p className={styles.subtitle}>{t("hero.subtitle")}</p>
            <div className={styles.actions}>
              <Link className={`${styles.primaryAction} mw-button-primary mw-button-standard mw-hero-action`} href="/stages">
                <span>{t("hero.browseStages")}</span>
                <span className={styles.actionIcon} data-hero-action-icon aria-hidden="true"><Arrow aria-hidden="true" /></span>
              </Link>
              <Link className={`${styles.secondaryAction} mw-button-secondary mw-button-standard mw-hero-action`} href={isAuthenticated && user?.Role === "Student" ? "/dashboard/categories" : isAuthenticated ? "/admin" : "/login"}>
                {isAuthenticated ? t("nav.dashboard") : pickLocaleText(locale, "انضم لنا", "Join us", "Doe mee")}
                <Arrow size={19} aria-hidden="true"/>
              </Link>
            </div>
          </motion.div>
          <MathematicalField locale={locale}/>
        </div>
        <div className={styles.bottomRule} aria-hidden="true"><span dir="ltr">MATHSUPER / 01</span><span>{pickLocaleText(locale, "فكّر · استكشف · تعلّم", "THINK / EXPLORE / LEARN", "DENK / ONTDEK / LEER")}</span></div>
      </div>
    </section>
  );
}
