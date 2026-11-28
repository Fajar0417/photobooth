"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bricolage_Grotesque } from "next/font/google";

const font = Bricolage_Grotesque({ subsets: ["latin"], display: "swap" });

/* Palet: tirai merah booth, tinta indigo, bohlam kuning, kertas lavender */
const FRAMES = [
  { name: "Putih", color: "#FFFFFF", text: "#12143A" },
  { name: "Kuning", color: "#FFE45C", text: "#12143A" },
  { name: "Permen", color: "#FF9ECF", text: "#12143A" },
  { name: "Biru", color: "#2B3BE0", text: "#FFFFFF" },
  { name: "Malam", color: "#12143A", text: "#FFE45C" },
];

type Expr = "smile" | "tongue" | "wow";

type Pose = {
  bg: string;
  expr: Expr;
  skin: string;
  hair: string;
  shirt: string;
  duo?: { skin: string; hair: string; shirt: string };
};

const POSES: Pose[] = [
  { bg: "#FFE45C", expr: "smile", skin: "#F2B88F", hair: "#2A1B14", shirt: "#12143A" },
  { bg: "#FF9ECF", expr: "tongue", skin: "#C98B63", hair: "#14143A", shirt: "#2B3BE0" },
  { bg: "#8EE3C8", expr: "wow", skin: "#8A5A3C", hair: "#0F0F1E", shirt: "#D43626" },
  {
    bg: "#9FB4FF",
    expr: "smile",
    skin: "#F5CBA7",
    hair: "#B5532A",
    shirt: "#12143A",
    duo: { skin: "#C98B63", hair: "#14143A", shirt: "#FF5C8A" },
  },
];

const STEPS = [
  {
    title: "Pilih warna frame",
    body: "Tentukan warna strip yang paling cocok dengan suasanamu hari ini.",
  },
  {
    title: "Ambil foto",
    body: "Izinkan akses kamera, lalu berpose. Satu strip berisi empat foto.",
  },
  {
    title: "Unduh strip",
    body: "Simpan hasilnya ke perangkatmu. Tanpa daftar, tanpa login.",
  },
];

/* Orang sederhana, digambar relatif terhadap titik tengah kepala */
function Person({
  x,
  y,
  scale = 1,
  expr,
  skin,
  hair,
  shirt,
}: {
  x: number;
  y: number;
  scale?: number;
  expr: Expr;
  skin: string;
  hair: string;
  shirt: string;
}) {
  const ink = "#12143A";
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="50" rx="34" ry="28" fill={shirt} />
      <circle cx="0" cy="0" r="18" fill={skin} />
      <path d="M-18 -2 Q-18 -20 0 -20 Q18 -20 18 -2 Q8 -10 0 -10 Q-8 -10 -18 -2Z" fill={hair} />
      {expr === "wow" && (
        <>
          <path d="M-9 -7 q3 -3 6 0" stroke={ink} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M3 -7 q3 -3 6 0" stroke={ink} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </>
      )}
      <circle cx="-6" cy="1" r="2" fill={ink} />
      {expr === "tongue" ? (
        <path d="M3 1 h6" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <circle cx="6" cy="1" r="2" fill={ink} />
      )}
      {expr === "wow" ? (
        <ellipse cx="0" cy="10" rx="3.2" ry="4.2" fill={ink} />
      ) : (
        <path d="M-7 8 Q0 15 7 8" stroke={ink} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      )}
      {expr === "tongue" && <ellipse cx="0" cy="13" rx="3.5" ry="4.5" fill="#FF5C8A" />}
    </g>
  );
}

function PoseArt({ pose, index }: { pose: Pose; index: number }) {
  return (
    <svg
      viewBox="0 0 100 80"
      className="h-full w-full"
      role="img"
      aria-label={`Contoh foto ${index + 1}`}
    >
      <rect width="100" height="80" fill={pose.bg} />
      {pose.duo ? (
        <>
          <Person x={74} y={48} scale={0.75} expr="smile" {...pose.duo} />
          <Person x={38} y={38} expr={pose.expr} skin={pose.skin} hair={pose.hair} shirt={pose.shirt} />
        </>
      ) : (
        <Person x={50} y={38} expr={pose.expr} skin={pose.skin} hair={pose.hair} shirt={pose.shirt} />
      )}
    </svg>
  );
}

export default function Home() {
  const [active, setActive] = useState(0);
  const [out, setOut] = useState(false);
  const [flash, setFlash] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const frame = FRAMES[active];

  /* Satu momen utama: bohlam berkedip empat kali, lalu strip keluar dari slot */
  const play = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const later = (fn: () => void, ms: number) => {
      timers.current.push(setTimeout(fn, ms));
    };

    setFlash(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOut(true);
      return;
    }

    setOut(false);
    [0, 450, 900, 1350].forEach((t) => {
      later(() => setFlash(true), 400 + t);
      later(() => setFlash(false), 400 + t + 140);
    });
    later(() => setOut(true), 2100);
  }, []);

  useEffect(() => {
    play();
    const list = timers;
    return () => list.current.forEach(clearTimeout);
  }, [play]);

  return (
    <main className={`${font.className} min-h-screen bg-[#F3F1FA] text-[#12143A]`}>
      {/* ───────── Hero ───────── */}
      <div className="overflow-hidden bg-[#D43626] text-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-2xl font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span className="h-3.5 w-3.5 rounded-full bg-[#FFE45C]" aria-hidden="true" />
            snapbooth
          </Link>

          <div className="hidden items-center gap-8 text-sm font-semibold sm:flex">
            <Link href="/" className="underline-offset-4 hover:underline">
              Beranda
            </Link>
            <Link href="#cara-kerja" className="underline-offset-4 hover:underline">
              Cara kerja
            </Link>
            <Link href="#tentang" className="underline-offset-4 hover:underline">
              Tentang
            </Link>
          </div>

          <Link
            href="/photobooth"
            className="rounded-full bg-[#12143A] px-5 py-3 text-sm font-bold text-white transition hover:bg-white hover:text-[#12143A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Mulai foto
          </Link>
        </nav>

        <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-20 pt-10 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28 lg:pt-16">
          {/* Teks */}
          <div>
            <h1 className="max-w-2xl text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
              Empat jepretan, satu strip kenangan.
            </h1>

            <p className="mt-7 max-w-md text-lg leading-relaxed text-[#FFF4F0]">
              Abadikan momen seru bersama teman lewat photo booth digital.
              Pilih frame, ambil foto, dan simpan kenanganmu.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Link
                href="/photobooth"
                className="rounded-full bg-[#FFE45C] px-8 py-4 text-lg font-bold text-[#12143A] shadow-[4px_4px_0_#12143A] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:bg-white hover:shadow-[2px_2px_0_#12143A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none"
              >
                Masuk ke booth
              </Link>
              <Link
                href="#cara-kerja"
                className="font-semibold underline underline-offset-4 hover:text-[#FFE45C] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Lihat cara kerja
              </Link>
            </div>

            <p className="mt-5 text-sm text-[#FFF4F0]">
              Gratis, tanpa login, langsung download.
            </p>

            {/* Pemilih frame: demo nyata dari langkah "pilih frame" */}
            <div className="mt-12">
              <p id="frame-label" className="text-sm font-semibold">
                Warna frame: <span className="font-normal">{frame.name}</span>
              </p>
              <div role="group" aria-labelledby="frame-label" className="mt-3 flex gap-3">
                {FRAMES.map((f, i) => (
                  <button
                    key={f.name}
                    type="button"
                    aria-label={f.name}
                    aria-pressed={i === active}
                    onClick={() => setActive(i)}
                    className={`h-10 w-10 rounded-full border border-black/25 transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none ${
                      i === active
                        ? "ring-2 ring-white ring-offset-2 ring-offset-[#D43626]"
                        : "hover:scale-110"
                    }`}
                    style={{ background: f.color }}
                  />
                ))}
              </div>
              <p className="mt-3 text-sm text-[#FFF4F0]">
                Coba ganti warnanya, strip langsung ikut berubah.
              </p>
            </div>
          </div>

          {/* Booth + strip */}
          <div className="flex flex-col items-center">
            <div className="w-72 sm:w-80">
              {/* Kepala booth */}
              <div className="relative z-10 rounded-3xl bg-[#12143A] px-6 pb-6 pt-5">
                <div className="flex justify-between" aria-hidden="true">
                  {Array.from({ length: 7 }).map((_, i) => (
                    <span
                      key={i}
                      className="h-3 w-3 rounded-full transition-all duration-100"
                      style={{
                        background: flash ? "#FFFFFF" : "#FFE45C",
                        boxShadow: flash ? "0 0 16px 5px rgba(255,255,255,.9)" : "none",
                      }}
                    />
                  ))}
                </div>

                <div
                  className="mx-auto mt-5 flex h-16 w-16 items-center justify-center rounded-full bg-black ring-4 ring-[#3B3F7A]"
                  aria-hidden="true"
                >
                  <span className="h-6 w-6 rounded-full bg-[#2B3BE0]">
                    <span className="ml-1 mt-1 block h-2 w-2 rounded-full bg-white/70" />
                  </span>
                </div>

                <div className="mt-6 h-2.5 rounded-full bg-black" aria-hidden="true" />

                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 rounded-3xl bg-white transition-opacity ${
                    flash ? "opacity-60 duration-75" : "opacity-0 duration-300"
                  }`}
                />
              </div>

              {/* Area keluarnya strip */}
              <div className="-mt-3 flex justify-center overflow-hidden px-6 pb-4">
                <div
                  className="w-48 p-3 pb-4 shadow-[8px_8px_0_#12143A] motion-reduce:transition-none"
                  style={{
                    background: frame.color,
                    transform: out ? "translateY(0%)" : "translateY(-102%)",
                    transitionProperty: "transform, background-color",
                    transitionDuration: out ? "1600ms, 200ms" : "400ms, 200ms",
                    transitionTimingFunction: out ? "steps(12, end), ease" : "ease-in, ease",
                  }}
                >
                  <div className="space-y-2">
                    {POSES.map((pose, i) => (
                      <div key={i} className="aspect-[5/4] overflow-hidden">
                        <PoseArt pose={pose} index={i} />
                      </div>
                    ))}
                  </div>
                  <p
                    className="mt-3 text-center text-lg font-extrabold tracking-tight"
                    style={{ color: frame.text }}
                  >
                    snapbooth
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={play}
              className="mt-2 rounded-full border-2 border-white px-6 py-2.5 text-sm font-bold transition hover:bg-white hover:text-[#12143A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none"
            >
              Jepret lagi
            </button>
          </div>
        </section>
      </div>

      {/* ───────── Cara kerja ───────── */}
      <section id="cara-kerja" className="px-6 py-20 md:py-28">
        <div className="mx-auto max-w-7xl">
          <h2 className="max-w-xl text-4xl font-extrabold leading-none tracking-tight md:text-5xl">
            Dari frame sampai download, tiga langkah.
          </h2>

          <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((step, i) => (
              <li key={step.title} className="border-t-4 border-[#12143A] pt-5">
                <span className="block text-6xl font-extrabold leading-none text-[#D43626]">
                  {i + 1}
                </span>
                <h3 className="mt-6 text-2xl font-bold">{step.title}</h3>
                <p className="mt-2 max-w-xs leading-relaxed text-[#4A4D7A]">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── Tentang + ajakan akhir ───────── */}
      <section id="tentang" className="bg-[#12143A] px-6 py-20 text-[#F3F1FA] md:py-24">
        <div className="mx-auto flex max-w-7xl flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="max-w-lg text-4xl font-extrabold leading-none tracking-tight md:text-6xl">
              Ada yang mau difoto?
            </h2>
            <p className="mt-6 max-w-md leading-relaxed text-[#B9BBE0]">
              Snapbooth adalah photo booth digital untuk momen kecilmu bersama
              teman. A little moment, a big memory.
            </p>
          </div>

          <Link
            href="/photobooth"
            className="self-start rounded-full bg-[#FFE45C] px-8 py-4 text-lg font-bold text-[#12143A] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:self-auto"
          >
            Masuk ke booth
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#12143A] px-6 py-6 text-sm text-[#B9BBE0]">
        <div className="mx-auto max-w-7xl">Made for your little moments.</div>
      </footer>
    </main>
  );
}
