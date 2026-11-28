
"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bricolage_Grotesque } from "next/font/google";

const font = Bricolage_Grotesque({ subsets: ["latin"], display: "swap" });

type Photo = {
    id: number;
    image: string;
};

const sleep = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function PhotoBoothPage() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const busyRef = useRef(false);

    const [cameraReady, setCameraReady] = useState(false);
    const [cameraError, setCameraError] = useState("");
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [countdown, setCountdown] = useState<number | null>(null);
    const [isTakingPhotos, setIsTakingPhotos] = useState(false);
    const [sticker, setSticker] = useState("✨");
    const [template, setTemplate] = useState("classic");


    const templates = [
        {
            id: "classic",
            name: "Classic",
            description: "Putih minimalis",
            image: "/templates/classic.png",
        },
        {
            id: "pink",
            name: "Pink",
            description: "Soft dan playful",
            image: "/templates/pink.png",
        },
        {
            id: "strip1",
            name: "Template 1",
            description: "Frame Canva",
            image: "/templates/strip1.png",
        },
        {
            id: "strip2",
            name: "Template 2",
            description: "Frame Canva",
            image: "/templates/strip2.png",
        },
        {
            id: "strip3",
            name: "Template 3",
            description: "Frame Canva",
            image: "/templates/strip3.png",
        },
    ];
    const photoSlotsByTemplate: Record<
        string,
        { left: string; top: string; width: string; height: string }[]
    > = {
        strip1: [
            { left: "10.15%", top: "7.39%", width: "79.86%", height: "19.70%" },
            { left: "10.15%", top: "29.12%", width: "80.37%", height: "19.86%" },
            { left: "10.15%", top: "51.02%", width: "80.37%", height: "19.81%" },
            { left: "10.15%", top: "72.80%", width: "80.37%", height: "19.86%" },
        ],

        strip2: [
            // Koordinat untuk template kedua diisi sesuai lubang PNG-nya.
            { left: "15.91%", top: "3.39%", width: "68.02%", height: "21.39%" },
            { left: "15.91%", top: "27.20%", width: "68.02%", height: "21.44%" },
            { left: "15.91%", top: "50.96%", width: "68.02%", height: "21.39%" },
            { left: "15.91%", top: "74.66%", width: "68.02%", height: "21.44%" },
        ],
        strip3: [
            { left: "11.5%", top: "6.1%", width: "77%", height: "18.4%" },
            { left: "11.5%", top: "27.2%", width: "77%", height: "18.4%" },
            { left: "11.5%", top: "48.3%", width: "77%", height: "18.4%" },
            { left: "11.5%", top: "69.4%", width: "77%", height: "18.4%" },
        ],
    };
    const photoSlots = photoSlotsByTemplate[template] ?? photoSlotsByTemplate.strip1;
    const [filter, setFilter] = useState<
        "normal" | "grayscale" | "sepia" | "vintage"
    >("normal");

    useEffect(() => {
        return () => {
            streamRef.current?.getTracks().forEach((track) => track.stop());
        };
    }, []);

    async function startCamera() {
        setCameraError("");

        if (!navigator.mediaDevices?.getUserMedia) {
            setCameraError(
                "Browser tidak mendukung akses kamera. Coba gunakan browser terbaru."
            );
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: "user",
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                },
                audio: false,
            });

            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
            }

            setCameraReady(true);
        } catch {
            setCameraError(
                "Kamera tidak dapat diakses. Izinkan penggunaan kamera di browser, lalu coba lagi."
            );
        }
    }

    function capturePhoto(): string | null {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (!video || !canvas || video.videoWidth === 0) {
            return null;
        }

        const context = canvas.getContext("2d");

        if (!context) return null;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // Mirror foto agar hasilnya sama dengan preview kamera.
        context.translate(canvas.width, 0);
        context.scale(-1, 1);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        return canvas.toDataURL("image/jpeg", 0.9);
    }

    async function takePhotos() {
        if (busyRef.current || !cameraReady) return;

        busyRef.current = true;
        setIsTakingPhotos(true);
        setPhotos([]);

        const newPhotos: Photo[] = [];

        try {
            for (let i = 0; i < 4; i++) {
                for (let count = 3; count >= 1; count--) {
                    setCountdown(count);
                    await sleep(1000);
                }

                setCountdown(null);

                // Beri waktu singkat agar kamera siap mengambil gambar.
                await sleep(150);

                const image = capturePhoto();

                if (!image) {
                    throw new Error("Gagal mengambil foto dari kamera.");
                }

                newPhotos.push({
                    id: i + 1,
                    image,
                });

                setPhotos([...newPhotos]);

                if (i < 3) {
                    await sleep(700);
                }
            }
        } catch {
            setCameraError(
                "Terjadi masalah saat mengambil foto. Silakan coba kembali."
            );
        } finally {
            setCountdown(null);
            setIsTakingPhotos(false);
            busyRef.current = false;
        }
    }
    async function retakePhoto(photoId: number) {
        if (busyRef.current || !cameraReady) return;

        busyRef.current = true;
        setIsTakingPhotos(true);
        setCameraError("");

        try {
            // Countdown sebelum mengambil ulang foto.
            for (let count = 3; count >= 1; count--) {
                setCountdown(count);
                await sleep(1000);
            }

            setCountdown(null);
            await sleep(150);

            const image = capturePhoto();

            if (!image) {
                throw new Error("Gagal mengambil foto.");
            }

            // Ganti hanya foto yang dipilih.
            setPhotos((currentPhotos) =>
                currentPhotos.map((photo) =>
                    photo.id === photoId
                        ? { ...photo, image }
                        : photo
                )
            );
        } catch {
            setCameraError(
                "Gagal mengambil ulang foto. Silakan coba kembali."
            );
        } finally {
            setCountdown(null);
            setIsTakingPhotos(false);
            busyRef.current = false;
        }
    }

    async function downloadPhoto() {
        if (photos.length !== 4) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext("2d");
        if (!context) return;

        const selectedTemplate = templates.find(
            (item) => item.id === template
        );

        // Template Canva memakai ukuran asli PNG.
        // Classic dan Pink memakai layout bawaan.
        const isCanvaTemplate = Boolean(selectedTemplate?.image);

        const canvasWidth = isCanvaTemplate ? 591 : 672;
        const canvasHeight = isCanvaTemplate
            ? 1772
            : 100 + 450 * 4 + 18 * 3 + 36 * 2 + 130;

        canvas.width = canvasWidth;
        canvas.height = canvasHeight;

        const isClassic = template === "classic";
        const isPink = template === "pink";

        const backgroundColor = isPink ? "#ffe8ef" : "#ffffff";
        const textColor = isPink ? "#a34f6c" : "#24211e";

        // Posisi lubang foto untuk setiap template Canva.
        const photoSlotsByTemplate: Record<
            string,
            { x: number; y: number; width: number; height: number }[]
        > = {
            strip1: [
                { x: 60, y: 131, width: 472, height: 349 },
                { x: 60, y: 516, width: 475, height: 352 },
                { x: 60, y: 904, width: 475, height: 351 },
                { x: 60, y: 1290, width: 475, height: 352 },
            ],
            strip2: [
                { x: 94, y: 60, width: 402, height: 379 },
                { x: 94, y: 482, width: 402, height: 380 },
                { x: 94, y: 903, width: 402, height: 379 },
                { x: 94, y: 1323, width: 402, height: 380 },
            ],
            strip3: [
                { x: 72, y: 112, width: 447, height: 318 },
                { x: 72, y: 486, width: 447, height: 319 },
                { x: 72, y: 860, width: 446, height: 318 },
                { x: 72, y: 1234, width: 446, height: 318 },
            ],
        };

        // Jika ada template Canva lain yang belum punya koordinat,
        // sementara gunakan koordinat strip1.
        const canvaPhotoSlots =
            photoSlotsByTemplate[template] ?? photoSlotsByTemplate.strip1;

        const loadImage = (src: string): Promise<HTMLImageElement> =>
            new Promise((resolve, reject) => {
                const image = new Image();

                image.onload = () => resolve(image);
                image.onerror = () =>
                    reject(new Error("Gagal memuat gambar."));

                image.src = src;
            });

        // Menggambar foto dengan mode cover agar foto tidak gepeng.
        const drawImageCover = (
            image: HTMLImageElement,
            x: number,
            y: number,
            width: number,
            height: number
        ) => {
            const imageRatio = image.width / image.height;
            const boxRatio = width / height;

            let sourceX = 0;
            let sourceY = 0;
            let sourceWidth = image.width;
            let sourceHeight = image.height;

            if (imageRatio > boxRatio) {
                sourceWidth = image.height * boxRatio;
                sourceX = (image.width - sourceWidth) / 2;
            } else {
                sourceHeight = image.width / boxRatio;
                sourceY = (image.height - sourceHeight) / 2;
            }

            context.drawImage(
                image,
                sourceX,
                sourceY,
                sourceWidth,
                sourceHeight,
                x,
                y,
                width,
                height
            );
        };

        try {
            // Background.
            context.fillStyle = backgroundColor;
            context.fillRect(0, 0, canvasWidth, canvasHeight);

            if (isCanvaTemplate) {
                // Gambar foto pada posisi lubang template yang dipilih.
                for (let i = 0; i < photos.length; i++) {
                    const image = await loadImage(photos[i].image);
                    const slot = canvaPhotoSlots[i];

                    context.save();

                    context.filter =
                        filter === "grayscale"
                            ? "grayscale(100%)"
                            : filter === "sepia"
                                ? "sepia(100%)"
                                : filter === "vintage"
                                    ? "sepia(35%) saturate(1.3) contrast(1.05)"
                                    : "none";

                    drawImageCover(
                        image,
                        slot.x,
                        slot.y,
                        slot.width,
                        slot.height
                    );

                    context.restore();
                }

                // Gambar PNG template di atas foto.
                if (selectedTemplate?.image) {
                    const templateImage = await loadImage(
                        selectedTemplate.image
                    );

                    context.drawImage(
                        templateImage,
                        0,
                        0,
                        canvasWidth,
                        canvasHeight
                    );
                }
            } else {
                // Layout bawaan untuk Classic dan Pink.
                const photoWidth = 600;
                const photoHeight = 450;
                const padding = 36;
                const gap = 18;
                const headerHeight = 100;

                context.strokeStyle = isClassic ? "#e5ddd3" : "#f2bfd0";
                context.lineWidth = 2;
                context.strokeRect(
                    12,
                    12,
                    canvasWidth - 24,
                    canvasHeight - 24
                );

                // Header.
                context.fillStyle = textColor;
                context.textAlign = "center";
                context.font = "bold 34px sans-serif";
                context.fillText("PHOTO BOOTH", canvasWidth / 2, 55);

                context.font = "18px sans-serif";
                context.fillText(
                    "YOUR MOMENTS, YOUR STORY",
                    canvasWidth / 2,
                    82
                );

                // Gambar empat foto.
                for (let i = 0; i < photos.length; i++) {
                    const image = await loadImage(photos[i].image);

                    const x = padding;
                    const y =
                        headerHeight +
                        padding +
                        i * (photoHeight + gap);

                    context.save();

                    context.filter =
                        filter === "grayscale"
                            ? "grayscale(100%)"
                            : filter === "sepia"
                                ? "sepia(100%)"
                                : filter === "vintage"
                                    ? "sepia(35%) saturate(1.3) contrast(1.05)"
                                    : "none";

                    drawImageCover(image, x, y, photoWidth, photoHeight);

                    context.restore();

                    context.strokeStyle = isClassic ? "#eee7df" : "#f2bfd0";
                    context.lineWidth = 2;
                    context.strokeRect(x, y, photoWidth, photoHeight);
                }

                // Footer untuk Classic dan Pink.
                context.fillStyle = textColor;
                context.textAlign = "center";
                context.font = "bold 28px sans-serif";
                context.fillText(
                    "A LITTLE MOMENT, A BIG MEMORY",
                    canvasWidth / 2,
                    canvasHeight - 70
                );

                context.font = "18px sans-serif";
                context.fillText(
                    new Date().toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                    }),
                    canvasWidth / 2,
                    canvasHeight - 38
                );
            }

            // Stiker ditambahkan di atas hasil foto.
            if (sticker) {
                context.save();
                context.font = "64px sans-serif";
                context.textAlign = "center";
                context.textBaseline = "middle";

                context.fillText(
                    sticker,
                    isCanvaTemplate ? 450 : canvasWidth - 81,
                    isCanvaTemplate ? 100 : 100 + 36 + 45
                );

                context.restore();
            }

            // Download hasil foto.
            const link = document.createElement("a");
            link.download = "photo-booth.jpg";
            link.href = canvas.toDataURL("image/jpeg", 0.95);
            link.click();
        } catch (error) {
            console.error(error);
            setCameraError(
                "Gagal membuat file foto. Pastikan file template tersedia di folder public/templates."
            );
        }
    }

    function resetSession() {
        setPhotos([]);
        setCameraError("");
        setCountdown(null);
    }

    return (
        <main className={`${font.className} min-h-screen bg-[#F3F1FA] text-[#12143A]`}>
            {/* Header */}
            <header className="bg-[#D43626] text-white">
                <div className="mx-auto max-w-6xl px-5 pb-16 pt-6 md:pb-20">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M15 5l-7 7 7 7" />
                        </svg>
                        Kembali ke beranda
                    </Link>

                    <h1 className="mt-8 text-5xl font-extrabold leading-[0.95] tracking-tight md:text-7xl">
                        Photo booth
                    </h1>
                    <p className="mt-4 max-w-md text-lg leading-relaxed text-[#FFF4F0]">
                        Pilih frame, ambil foto, dan abadikan momenmu.
                    </p>
                </div>
            </header>

            <div className="mx-auto -mt-8 max-w-6xl px-5 pb-16">
                <div className="grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
                    {/* ───────── Kolom kiri: pengaturan + kamera ───────── */}
                    <section className="rounded-3xl border-2 border-[#12143A] bg-white p-5 md:p-6">
                        {/* 1. Frame */}
                        <div className="mb-8">
                            <div className="mb-4 flex items-center justify-between gap-3">
                                <StepHeading n={1}>Pilih frame</StepHeading>
                                <span className="text-sm text-[#4A4D7A]">
                                    {templates.length} pilihan
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {templates.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        aria-pressed={template === item.id}
                                        onClick={() => setTemplate(item.id)}
                                        className={`rounded-2xl border-2 p-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B3BE0] motion-reduce:transition-none ${template === item.id
                                            ? "border-[#12143A] bg-[#FFF3A6]"
                                            : "border-[#DAD6F0] hover:border-[#12143A]"
                                            }`}
                                    >
                                        <img
                                            src={item.image}
                                            alt={item.name}
                                            className="mb-3 h-28 w-full rounded-lg bg-[#F3F1FA] object-contain"
                                        />

                                        <p className="font-bold">{item.name}</p>
                                        <p className="text-xs text-[#4A4D7A]">
                                            {item.description}
                                        </p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* 2. Stiker */}
                        <div className="mb-8">
                            <div className="mb-4">
                                <StepHeading n={2}>Pilih stiker</StepHeading>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {["✨", "❤️", "🌸", "⭐", "🎀", "🦋", "☁️", "なし"].map(
                                    (item) => {
                                        const value = item === "なし" ? "" : item;
                                        return (
                                            <button
                                                key={item}
                                                type="button"
                                                aria-pressed={sticker === value}
                                                onClick={() => setSticker(value)}
                                                className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 text-2xl transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B3BE0] motion-reduce:transition-none ${sticker === value
                                                    ? "border-[#12143A] bg-[#FFF3A6]"
                                                    : "border-[#DAD6F0] hover:border-[#12143A]"
                                                    }`}
                                                aria-label={item === "なし" ? "Tanpa stiker" : `Pilih stiker ${item}`}
                                            >
                                                {item === "なし" ? "✕" : item}
                                            </button>
                                        );
                                    }
                                )}
                            </div>
                        </div>

                        {/* 3. Kamera */}
                        <div>
                            <div className="mb-4">
                                <StepHeading n={3}>Ambil foto</StepHeading>
                            </div>

                            <div className="rounded-2xl bg-[#12143A] p-3">
                                <div className="mb-3 flex justify-between px-1" aria-hidden="true">
                                    {Array.from({ length: 7 }).map((_, i) => (
                                        <span
                                            key={i}
                                            className="h-2.5 w-2.5 rounded-full transition-all duration-150"
                                            style={{
                                                background: countdown !== null ? "#FFFFFF" : "#FFE45C",
                                                boxShadow:
                                                    countdown !== null
                                                        ? "0 0 12px 3px rgba(255,255,255,.8)"
                                                        : "none",
                                            }}
                                        />
                                    ))}
                                </div>

                                <div className="relative overflow-hidden rounded-xl bg-black">
                                    <video
                                        ref={videoRef}
                                        autoPlay
                                        muted
                                        playsInline
                                        className={`aspect-[4/3] w-full object-cover ${cameraReady ? "block scale-x-[-1]" : "hidden"
                                            }`}
                                    />

                                    {!cameraReady && (
                                        <div className="flex aspect-[4/3] flex-col items-center justify-center px-6 text-center text-white">
                                            <div
                                                className="flex h-16 w-16 items-center justify-center rounded-full bg-black ring-4 ring-[#3B3F7A]"
                                                aria-hidden="true"
                                            >
                                                <span className="h-6 w-6 rounded-full bg-[#2B3BE0]">
                                                    <span className="ml-1 mt-1 block h-2 w-2 rounded-full bg-white/70" />
                                                </span>
                                            </div>
                                            <p className="mt-5 font-bold">Kamera belum aktif</p>
                                            <p className="mt-1 text-sm text-[#B9BBE0]">
                                                Aktifkan kamera untuk mulai mengambil foto.
                                            </p>
                                        </div>
                                    )}

                                    {countdown !== null && (
                                        <div
                                            role="status"
                                            className="absolute inset-0 flex items-center justify-center bg-[#12143A]/60"
                                        >
                                            <span className="text-9xl font-extrabold text-[#FFE45C]">
                                                {countdown}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {cameraError && (
                                <p
                                    role="alert"
                                    className="mt-4 rounded-xl border-l-4 border-[#D43626] bg-[#FFE9E5] p-3 text-sm text-[#8F1F12]"
                                >
                                    {cameraError}
                                </p>
                            )}

                            <div className="mt-5 flex flex-wrap gap-3">
                                {!cameraReady ? (
                                    <button
                                        onClick={startCamera}
                                        className="flex-1 rounded-full bg-[#12143A] px-5 py-3 font-bold text-white transition hover:bg-[#2B3BE0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B3BE0] motion-reduce:transition-none"
                                    >
                                        Aktifkan kamera
                                    </button>
                                ) : (
                                    <button
                                        onClick={takePhotos}
                                        disabled={isTakingPhotos}
                                        className="flex-1 rounded-full bg-[#D43626] px-5 py-3 font-bold text-white shadow-[4px_4px_0_#12143A] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#12143A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B3BE0] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none motion-reduce:transition-none"
                                    >
                                        {isTakingPhotos ? "Sedang mengambil foto..." : "Mulai foto"}
                                    </button>
                                )}

                                {cameraReady && (
                                    <button
                                        onClick={() => {
                                            streamRef.current?.getTracks().forEach((track) => track.stop());
                                            streamRef.current = null;
                                            setCameraReady(false);
                                        }}
                                        disabled={isTakingPhotos}
                                        className="rounded-full border-2 border-[#12143A] px-5 py-3 font-bold transition hover:bg-[#12143A] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B3BE0] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
                                    >
                                        Matikan kamera
                                    </button>
                                )}
                            </div>

                            <p className="mt-3 text-sm text-[#4A4D7A]">
                                Pastikan pencahayaan cukup dan wajah terlihat jelas di kamera.
                            </p>
                        </div>
                    </section>

                    {/* ───────── Kolom kanan: hasil ───────── */}
                    <section className="rounded-3xl border-2 border-[#12143A] bg-white p-5 md:p-6">
                        <div className="mb-5 flex items-center justify-between gap-3">
                            <h2 className="text-xl font-extrabold tracking-tight">Hasil foto</h2>
                            <span className="rounded-full bg-[#F3F1FA] px-3 py-1 text-sm font-semibold">
                                {photos.length} dari 4 foto
                            </span>
                        </div>

                        <div className="rounded-2xl bg-[#F3F1FA] px-4 py-8">
                            <div
                                className={`relative mx-auto w-full max-w-[16rem] border-2 border-[#12143A] p-3 shadow-[8px_8px_0_#12143A] ${template === "classic" ? "bg-white" : "bg-[#ffe8ef]"
                                    }`}
                            >
                                <div className="relative aspect-[591/1772] w-full overflow-hidden">
                                    {[1, 2, 3, 4].map((item) => {
                                        const photo = photos.find((p) => p.id === item);

                                        const slot = photoSlots[item - 1];
                                        return (
                                            <div
                                                key={item}
                                                className="absolute overflow-hidden"
                                                style={{
                                                    left: slot.left,
                                                    top: slot.top,
                                                    width: slot.width,
                                                    height: slot.height,
                                                }}
                                            >
                                                {photo ? (
                                                    <>
                                                        <img
                                                            src={photo.image}
                                                            alt={`Hasil foto ${item}`}
                                                            className={`h-full w-full object-cover ${filter === "grayscale"
                                                                ? "grayscale"
                                                                : filter === "sepia"
                                                                    ? "sepia"
                                                                    : filter === "vintage"
                                                                        ? "sepia saturate-150"
                                                                        : ""
                                                                }`}
                                                        />

                                                        <button
                                                            onClick={() => retakePhoto(item)}
                                                            disabled={!cameraReady || isTakingPhotos}
                                                            className="absolute bottom-1.5 right-1.5 z-20 rounded-full bg-[#12143A]/85 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#D43626] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white disabled:opacity-40 motion-reduce:transition-none"
                                                        >
                                                            Ambil ulang
                                                        </button>
                                                    </>
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center bg-[#E9E6F7] text-sm font-semibold text-[#5A5D90]">
                                                        Foto {item}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}

                                    {/* PNG template ditumpuk di atas foto */}
                                    {templates.find((item) => item.id === template)?.image && (
                                        <img
                                            src={templates.find((item) => item.id === template)?.image ?? ""}
                                            alt="Template photo booth"
                                            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                                        />
                                    )}
                                </div>

                                {sticker && (
                                    <span className="pointer-events-none absolute right-4 top-4 z-10 text-4xl drop-shadow">
                                        {sticker}
                                    </span>
                                )}

                                <p
                                    className={`mt-3 text-center text-[10px] font-bold ${template === "classic" ? "text-[#12143A]" : "text-[#a34f6c]"
                                        }`}
                                >
                                    A LITTLE MOMENT, A BIG MEMORY
                                </p>
                            </div>
                        </div>

                        <div className="mt-6">
                            <h3 className="mb-3 text-sm font-bold">Filter</h3>

                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {[
                                    { id: "normal", label: "Normal" },
                                    { id: "grayscale", label: "B&W" },
                                    { id: "sepia", label: "Sepia" },
                                    { id: "vintage", label: "Vintage" },
                                ].map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        aria-pressed={filter === item.id}
                                        onClick={() =>
                                            setFilter(
                                                item.id as "normal" | "grayscale" | "sepia" | "vintage"
                                            )
                                        }
                                        className={`rounded-full border-2 px-3 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B3BE0] motion-reduce:transition-none ${filter === item.id
                                            ? "border-[#12143A] bg-[#12143A] text-white"
                                            : "border-[#DAD6F0] hover:border-[#12143A]"
                                            }`}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="mt-6 grid grid-cols-2 gap-3">
                            <button
                                onClick={resetSession}
                                disabled={photos.length === 0 || isTakingPhotos}
                                className="rounded-full border-2 border-[#12143A] px-4 py-3 text-sm font-bold transition hover:bg-[#12143A] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B3BE0] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#12143A] motion-reduce:transition-none"
                            >
                                Ulangi foto
                            </button>

                            <button
                                onClick={downloadPhoto}
                                disabled={photos.length !== 4}
                                className="rounded-full border-2 border-[#12143A] bg-[#FFE45C] px-4 py-3 text-sm font-bold shadow-[4px_4px_0_#12143A] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#12143A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B3BE0] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:translate-x-0 disabled:hover:translate-y-0 motion-reduce:transition-none"
                            >
                                Download foto
                            </button>
                        </div>

                        <p className="mt-4 text-center text-sm text-[#4A4D7A]">
                            Foto diproses di browser dan tidak dikirim ke server.
                        </p>
                    </section>
                </div>

                <canvas ref={canvasRef} className="hidden" />
            </div>
        </main>
    );
}

function StepHeading({ n, children }: { n: number; children: ReactNode }) {
    return (
        <h2 className="flex items-center gap-3 text-xl font-extrabold tracking-tight">
            <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#12143A] text-sm font-bold text-[#FFE45C]"
                aria-hidden="true"
            >
                {n}
            </span>
            {children}
        </h2>
    );
}
