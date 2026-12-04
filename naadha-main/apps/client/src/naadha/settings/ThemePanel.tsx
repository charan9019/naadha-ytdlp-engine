"use client";
import { cn } from "@/lib/utils";
import { isHex } from "@/theme/color";
import { ACCENT_SWATCHES, PRESETS, getPreset } from "@/theme/presets";
import { useThemeStore } from "@/theme/store";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { NdSlider } from "../ui/NdSlider";
import { Seg } from "../ui/kit";

function Group({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="border-b border-[var(--nd-line)] py-4 first:pt-0 last:border-b-0">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="nd-label">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

/** One colour field: swatch picker + hex input + reset. */
function ColorField({
  label,
  value,
  fallback,
  onChange,
  onReset,
}: {
  label: string;
  value: string | null;
  fallback: string;
  onChange: (v: string) => void;
  onReset: () => void;
}) {
  const shown = value ?? fallback;
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-3">
      <label
        className="relative size-8 shrink-0 cursor-pointer border border-[var(--nd-line-strong)]"
        style={{ background: shown }}
      >
        <input
          type="color"
          value={shown.length === 7 ? shown : "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          aria-label={`${label} colour picker`}
        />
      </label>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium">{label}</div>
        <input
          value={draft ?? shown}
          onChange={(e) => {
            const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
            setDraft(v);
            if (isHex(v)) onChange(v);
          }}
          onBlur={() => setDraft(null)}
          spellCheck={false}
          maxLength={7}
          aria-label={`${label} hex value`}
          className="mt-0.5 w-24 border-0 border-b border-[var(--nd-line)] bg-transparent font-mono text-[11px] uppercase text-[var(--nd-text-dim)] outline-none focus:border-[var(--nd-accent)]"
        />
      </div>
      {value && (
        <button
          type="button"
          onClick={onReset}
          className="nd-icon-btn !size-7"
          aria-label={`Reset ${label}`}
          title="Back to preset"
        >
          <RotateCcw className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export function ThemePanel() {
  const t = useThemeStore();
  const preset = getPreset(t.presetId);
  const accent = t.accent ?? preset.accent;

  return (
    <div>
      <Group
        title="Theme"
        right={
          <button type="button" className="nd-btn nd-btn-ghost !h-7 !px-2.5 !text-[10px]" onClick={t.reset}>
            Reset all
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PRESETS.map((p) => {
            const on = p.id === t.presetId && !t.bg && !t.surface && !t.accent;
            const active = p.id === t.presetId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => t.setPreset(p.id)}
                aria-pressed={active}
                className={cn(
                  "group relative overflow-hidden border text-left transition-colors",
                  active ? "border-[var(--nd-accent)]" : "border-[var(--nd-line)] hover:border-[var(--nd-line-strong)]"
                )}
              >
                <div className="relative h-14" style={{ background: p.bg }}>
                  <div
                    className="absolute inset-y-2 left-2 w-10"
                    style={{ background: p.surface, outline: `1px solid ${p.text}22` }}
                  />
                  <div
                    className="absolute left-14 right-2 top-3 h-[3px]"
                    style={{ background: p.text, opacity: 0.8 }}
                  />
                  <div
                    className="absolute left-14 top-[22px] h-[3px] w-1/3"
                    style={{ background: p.text, opacity: 0.35 }}
                  />
                  <div className="absolute bottom-2 left-14 size-3" style={{ background: p.accent }} />
                </div>
                <div className="px-2.5 py-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    {p.name}
                    {on && <span className="size-1.5 bg-[var(--nd-accent)]" />}
                  </div>
                  <div className="nd-label mt-0.5 !text-[9px] !normal-case !tracking-normal">{p.note}</div>
                </div>
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Accent">
        <div className="mb-3 flex flex-wrap gap-2">
          {ACCENT_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Accent ${c}`}
              aria-pressed={accent.toLowerCase() === c}
              onClick={() => t.set({ accent: c })}
              className={cn(
                "size-7 border transition-transform hover:scale-110",
                accent.toLowerCase() === c
                  ? "border-[var(--nd-text)] outline outline-1 outline-offset-2 outline-[var(--nd-text)]"
                  : "border-[var(--nd-line-strong)]"
              )}
              style={{ background: c }}
            />
          ))}
        </div>
        <ColorField
          label="Custom accent"
          value={t.accent}
          fallback={preset.accent}
          onChange={(v) => t.set({ accent: v })}
          onReset={() => t.set({ accent: null })}
        />
      </Group>

      <Group title="Surfaces">
        <div className="grid gap-3 sm:grid-cols-2">
          <ColorField
            label="Background"
            value={t.bg}
            fallback={preset.bg}
            onChange={(v) => t.set({ bg: v })}
            onReset={() => t.set({ bg: null })}
          />
          <ColorField
            label="Panels"
            value={t.surface}
            fallback={preset.surface}
            onChange={(v) => t.set({ surface: v })}
            onReset={() => t.set({ surface: null })}
          />
        </div>
      </Group>

      <Group title="Buttons">
        <Seg
          label="Button style"
          value={t.buttonStyle}
          onChange={(v) => t.set({ buttonStyle: v })}
          options={[
            { value: "solid", label: "Solid" },
            { value: "outline", label: "Outline" },
            { value: "soft", label: "Soft" },
          ]}
        />
        <div className="mt-3 flex items-center gap-2">
          <button type="button" className="nd-btn nd-btn-primary">
            Primary
          </button>
          <button type="button" className="nd-btn nd-btn-ghost">
            Secondary
          </button>
          <button type="button" className="nd-btn nd-btn-primary" disabled>
            Disabled
          </button>
        </div>
      </Group>

      <Group title="Shape and density">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-xs font-medium">Corners</div>
            <Seg
              label="Corner style"
              value={t.corners}
              onChange={(v) => t.set({ corners: v })}
              options={[
                { value: "sharp", label: "Sharp" },
                { value: "soft", label: "Soft" },
                { value: "round", label: "Round" },
              ]}
            />
          </div>
          <div>
            <div className="mb-1.5 text-xs font-medium">Layout</div>
            <Seg
              label="Layout density"
              value={t.density}
              onChange={(v) => t.set({ density: v })}
              options={[
                { value: "comfortable", label: "Comfortable" },
                { value: "compact", label: "Compact" },
              ]}
            />
          </div>
        </div>
      </Group>

      <Group title="Edges and glass">
        <div className="grid gap-4">
          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-medium">Border intensity</span>
              <span className="font-mono text-[var(--nd-text-faint)]">{t.borderIntensity}</span>
            </div>
            <NdSlider
              label="Border intensity"
              value={t.borderIntensity}
              min={0}
              max={100}
              step={1}
              onChange={(v) => t.set({ borderIntensity: v })}
            />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-medium">Panel transparency</span>
              <span className="font-mono text-[var(--nd-text-faint)]">{t.transparency}</span>
            </div>
            <NdSlider
              label="Panel transparency"
              value={t.transparency}
              min={0}
              max={100}
              step={1}
              onChange={(v) => t.set({ transparency: v })}
            />
          </div>
        </div>
      </Group>

      <Group title="Motion">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block text-xs font-medium">Reduce motion</span>
            <span className="block text-[11px] text-[var(--nd-text-dim)]">
              Stops the moving spectrum, glow and slide effects.
            </span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={t.reduceMotion}
            onClick={() => t.set({ reduceMotion: !t.reduceMotion })}
            className={cn(
              "relative h-5 w-9 shrink-0 border transition-colors",
              t.reduceMotion
                ? "border-[var(--nd-accent)] bg-[rgb(var(--nd-accent-rgb)/0.2)]"
                : "border-[var(--nd-line-strong)]"
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 size-3.5 transition-all",
                t.reduceMotion ? "left-[18px] bg-[var(--nd-accent)]" : "left-0.5 bg-[var(--nd-text-faint)]"
              )}
            />
          </button>
        </label>
      </Group>
    </div>
  );
}
