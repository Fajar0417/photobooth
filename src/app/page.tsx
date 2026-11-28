
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f8f5f0] text-[#24211e]">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link href="/" className="text-xl font-black tracking-tight">
          SNAP<span className="text-[#d97757]">BOOTH.</span>
        </Link>

        <div className="hidden gap-8 text-sm font-medium sm:flex">
          <Link href="/" className="hover:text-[#d97757]">
            Home
          </Link>
          <Link href="#about" className="hover:text-[#d97757]">
            About
          </Link>
        </div>

        <Link
          href="/photobooth"
          className="rounded-full bg-[#24211e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#d97757]"
        >
          Mulai Foto ↗
        </Link>
      </nav>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2 md:py-24">
        <div>
          <p className="mb-5 text-sm font-semibold tracking-[0.25em] text-[#d97757]">
            YOUR MOMENTS, YOUR STORY
          </p>

          <h1 className="max-w-xl text-5xl font-black leading-tight tracking-tight md:text-7xl">
            Capture your favorite moments.
          </h1>

          <p className="mt-6 max-w-md text-lg leading-relaxed text-[#716b64]">
            Abadikan momen seru bersama teman dengan photo booth
            digital yang mudah digunakan. Pilih frame, ambil foto,
            dan simpan kenanganmu.
          </p>

          <Link
            href="/photobooth"
            className="mt-9 inline-flex items-center gap-3 rounded-full bg-[#d97757] px-7 py-4 font-semibold text-white transition hover:bg-[#b85c3e]"
          >
            Mulai Photo Booth
            <span>→</span>
          </Link>

          <p className="mt-4 text-sm text-[#716b64]">
            Gratis · Tanpa login · Langsung download
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute -inset-4 rotate-3 rounded-[2rem] bg-[#e9d7c6]" />

          <div className="relative rounded-[2rem] border border-[#e5ddd3] bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-bold tracking-widest">
                PHOTO STRIP
              </span>
              <span className="text-xs text-[#716b64]">
                No. 001
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {["01", "02", "03", "04"].map((item) => (
                <div
                  key={item}
                  className="flex aspect-[4/5] items-center justify-center rounded-xl bg-[#f0e7de]"
                >
                  <div className="text-center">
                    <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-[#d7c3b0] text-2xl">
                      ☺
                    </div>
                    <span className="text-xs text-[#716b64]">
                      SNAP {item}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-5 text-center text-xs font-medium tracking-widest text-[#716b64]">
              A LITTLE MOMENT, A BIG MEMORY
            </p>
          </div>
        </div>
      </section>

      <section
        id="about"
        className="border-t border-[#e5ddd3] px-6 py-12 text-center"
      >
        <p className="text-sm text-[#716b64]">
          Made for your little moments.
        </p>
      </section>
    </main>
  );
}
