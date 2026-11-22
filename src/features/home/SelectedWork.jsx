
"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

import TransitionLink from "@/components/layout/TransitionLink";
import { ArrowLink } from "@/components/ui/Button";
import { useLocale } from "@/components/shared/LocaleProvider";
import { campaignGallery } from "@/data/media";
import { pad2, clamp } from "@/lib/utils";

/* PROJECT MEDIA */

function WorldMedia({ project, eager }) {
  const { x, isRTL } = useLocale();

  const loading = eager ? "eager" : "lazy";
  const projectName = x(project.name);

  const designs = campaignGallery(project.slug);

  if (designs.length) {
    return (
      <div className="absolute inset-0 mx-auto grid max-w-7xl grid-cols-2 grid-rows-2 gap-2.5 sm:grid-cols-4 sm:grid-rows-1">
        {designs.map((design, index) => (
          <div key={design.src} className="relative min-h-0 min-w-0 overflow-hidden rounded-sm bg-white/5">
            <Image
              src={design.src}
              alt={isRTL
                ? `تصميم من أعمال ${projectName}، الصورة ${index + 1}`
                : `${projectName} design, image ${index + 1}`}
              fill
              sizes="(min-width:1400px) 320px, (min-width:640px) 24vw, 46vw"
              loading={loading}
              className="object-contain"
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="absolute inset-0 mx-auto w-full" style={{ maxWidth: Math.floor(project.cover.w / 2) }}>
      <Image
        src={project.cover.src}
        alt={isRTL ? `لوحة الهوية البصرية لمشروع ${projectName}` : `${projectName} visual identity board`}
        fill
        sizes={`(min-width:840px) ${Math.floor(project.cover.w / 2)}px, 94vw`}
        loading={loading}
        className="object-contain"
      />
    </div>
  );
}

/* PROJECT WORLD */

function World({
  project,
  i,
  n,
  progress,
  active,
  near,
  reducedMotion,
}) {
  const { x, href, t } = useLocale();

  const local = useTransform(
    progress,
    (p) => p * (n - 1) - i + 0.5
  );

  const reveal = useTransform(local, (l) =>
    i === 0
      ? 0
      : clamp(1 - (l + 0.3) / 0.3, 0, 1) * 100
  );

  const clip = useTransform(
    reveal,
    (r) => `inset(${r}% 0 0 0)`
  );

  const nameY = useTransform(
    local,
    [-0.3, 0.5, 1],
    reducedMotion
      ? ["0%", "0%", "0%"]
      : ["14%", "0%", "-6%"]
  );

  return (
    <motion.div
      className="absolute inset-0"
      style={{
        clipPath: clip,
        background: project.brand.bg,
        color: project.brand.fg,
      }}
      aria-hidden={!active}
      inert={!active}
    >
      <div className="absolute inset-0 grid grid-rows-[auto_minmax(0,1fr)_auto] gap-4">
        {/* PROJECT NUMBER AND CATEGORY */}

        <div className="relative z-20 flex items-start justify-between px-[var(--pad)] pt-24 sm:pt-28">
          <p
            dir="ltr"
            className="meta tabular-nums"
          >
            {pad2(i + 1)} / {pad2(n)}
          </p>

          <p className="meta max-w-[16rem] text-end opacity-80">
            {x(project.work)}
          </p>
        </div>

        {/* PROJECT MEDIA */}

        <div className="relative z-10 mx-[var(--pad)] min-h-0">
          <TransitionLink
            href={href(`/work/${project.slug}`)}
            tabIndex={active ? 0 : -1}
            data-cursor="view"
            data-cursor-label={t("cursor.view")}
            aria-label={`${t("common.viewCase")}: ${x(
              project.name
            )}`}
            className="absolute inset-0 block"
          >
            <WorldMedia project={project} eager={near} />
          </TransitionLink>
        </div>

        {/* PROJECT TITLE AND SCOPE */}

        <div className="pointer-events-none relative z-20 flex items-end px-[var(--pad)] pb-12 lg:pb-16">
          <motion.div
            style={{ y: nameY }}
            className="w-full min-w-0"
          >
            <h3
              className="
                display
                max-w-full
                break-words
                leading-[0.9]
                project-heading
              "
            >
              {x(project.name)}
            </h3>

            <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-x-10 gap-y-4">
              <ul className="meta flex flex-wrap gap-x-5 gap-y-1 text-[0.875rem] opacity-80">
                {project.scope
                  .slice(0, 3)
                  .map((scope) => (
                    <li key={scope.en}>
                      {x(scope)}
                    </li>
                  ))}
              </ul>

              <span
                style={{
                  color: project.brand.accent,
                }}
                className="inline-flex min-h-[44px] items-center"
              >
                <ArrowLink
                  href={href(`/work/${project.slug}`)}
                  className="
                    meta inline-flex
                    min-h-[44px]
                    items-center
                  "
                >
                  {t("common.viewCase")}
                </ArrowLink>
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

/* SELECTED WORK SECTION */

export default function SelectedWork({ projects }) {
  const { t } = useLocale();
  const reducedMotion = useReducedMotion();

  const n = projects.length;
  const sectionRef = useRef(null);

  const [active, setActive] = useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(
    scrollYProgress,
    "change",
    (progress) => {
      if (n === 0) return;

      setActive(
        clamp(
          Math.round(progress * (n - 1)),
          0,
          n - 1
        )
      );
    }
  );

  if (n === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      aria-label={t("work.title")}
      className="relative"
      style={{
        height: `${100 + (n - 1) * 45}svh`,
      }}
    >
      <div className="sticky top-0 h-svh overflow-hidden bg-night">
        {projects.map((project, index) => (
          <World
            key={project.slug}
            project={project}
            i={index}
            n={n}
            progress={scrollYProgress}
            active={active === index}
            near={
              Math.abs(active - index) <= 1
            }
            reducedMotion={reducedMotion}
          />
        ))}

        {/* SECTION PROGRESS INDICATOR */}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-center justify-between gap-6 px-[var(--pad)] pb-5 mix-blend-difference text-white">
          <p className="meta">
            02 — {t("work.title")}
          </p>

          <div
            className="relative h-px w-[min(40vw,18rem)] bg-white/30"
            aria-hidden="true"
          >
            <motion.span
              className="absolute inset-y-0 start-0 w-full origin-left bg-white rtl:origin-right"
              style={{
                scaleX: scrollYProgress,
              }}
            />
          </div>

          <p className="meta hidden sm:block">
            {t("work.hint")}
          </p>
        </div>
      </div>
    </section>
  );
}
