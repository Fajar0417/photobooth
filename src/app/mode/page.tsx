
import Link from "next/link";
import { Bricolage_Grotesque } from "next/font/google";

const font = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
});

export default function ModePage() {
  return (
    <main
      className={`${font.className} min-h-screen bg-[#F3F1FA] px-6 py-12 text-[#12143A]`}
    >
      <div className="mx-auto max-w-5xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-semibold hover:text-[#D43626]"
        >
          ← Kembali ke beranda
        </Link>

        <section className="py-16 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-[#D43626]">
            Welcome to Snapbooth
          </p>

          <h1 className="mt-4 text-4xl font-extrabold sm:text-6xl">
            Pilih cara kamu berfoto.
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-[#666783]">
            Abadikan momen sendiri atau ajak temanmu bergabung
            dalam satu virtual photo booth.
          </p>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Solo Mode */}
          <Link
            href="/photobooth"
            className="group rounded-3xl border-2 border-[#12143A] bg-white p-8 shadow-[6px_6px_0_#12143A] transition hover:-translate-y-1 hover:shadow-[9px_9px_0_#12143A]"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFE45C] text-3xl">
              📸
            </div>

            <h2 className="mt-8 text-3xl font-extrabold">
              Solo Mode
            </h2>

            <p className="mt-3 leading-relaxed text-[#666783]">
              Nikmati photo booth sendiri. Ambil empat foto,
              pilih frame, tambahkan filter, dan simpan hasilnya.
            </p>

            <span className="mt-8 inline-flex rounded-full bg-[#12143A] px-6 py-3 font-bold text-white transition group-hover:bg-[#D43626]">
              Mulai sendiri →
            </span>
          </Link>

          {/* Virtual Room */}
          <Link
            href="/room"
            className="group rounded-3xl border-2 border-[#12143A] bg-[#FFE9E2] p-8 shadow-[6px_6px_0_#12143A] transition hover:-translate-y-1 hover:shadow-[9px_9px_0_#12143A]"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D43626] text-3xl">
              👥
            </div>

            <h2 className="mt-8 text-3xl font-extrabold">
              Virtual Room
            </h2>

            <p className="mt-3 leading-relaxed text-[#666783]">
              Ajak temanmu melalui kode room. Bertemu lewat
              kamera dan suara, lalu ambil foto bersama secara live.
            </p>

            <span className="mt-8 inline-flex rounded-full bg-[#D43626] px-6 py-3 font-bold text-white transition group-hover:bg-[#12143A]">
              Buat atau gabung room →
            </span>
          </Link>
        </div>

        <p className="mt-12 text-center text-sm text-[#85859D]">
          Made for your little moments.
        </p>
      </div>
    </main>
  );
}
