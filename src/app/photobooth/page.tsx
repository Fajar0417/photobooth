
"use client";

import { useEffect, useRef, useState } from "react";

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
        <main className="min-h-screen bg-[#f8f5f0] px-5 py-8 text-[#24211e]">
            <div className="mx-auto max-w-6xl">
                <a
                    href="/"
                    className="text-sm font-semibold text-[#716b64] hover:text-[#d97757]"
                >
                    ← Kembali ke Home
                </a>

                <header className="my-8 text-center">
                    <p className="text-sm font-semibold tracking-[0.25em] text-[#d97757]">
                        YOUR MOMENTS, YOUR STORY
                    </p>
                    <h1 className="mt-3 text-4xl font-black md:text-5xl">
                        Photo Booth
                    </h1>
                    <p className="mt-3 text-[#716b64]">
                        Pilih frame, ambil foto, dan abadikan momenmu.
                    </p>
                </header>

                <div className="grid items-start gap-8 md:grid-cols-2">
                    <section className="rounded-3xl border border-[#e5ddd3] bg-white p-5 shadow-sm">
                        <h2 className="mb-4 text-lg font-bold">Pilih Template</h2>

                        <div className="mb-6">
                            <div className="mb-3 flex items-center justify-between">
                                <h2 className="text-lg font-bold">Pilih Template</h2>
                                <span className="text-xs text-[#716b64]">
                                    {templates.length} template
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                {templates.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setTemplate(item.id)}
                                        className={`rounded-2xl border-2 p-3 text-left transition ${template === item.id
                                            ? "border-[#d97757] bg-[#fff7f2]"
                                            : "border-[#e5ddd3] hover:border-[#d97757]"
                                            }`}
                                    >
                                        <img
                                            src={item.image}
                                            alt={item.name}
                                            className="mb-3 h-28 w-full rounded-lg object-contain"
                                        />

                                        <p className="font-semibold">{item.name}</p>
                                        <p className="text-xs text-[#716b64]">
                                            {item.description}
                                        </p>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="mb-6">
                            <h2 className="mb-3 text-lg font-bold">Pilih Stiker</h2>

                            <div className="flex flex-wrap gap-2">
                                {["✨", "❤️", "🌸", "⭐", "🎀", "🦋", "☁️", "なし"].map(
                                    (item) => (
                                        <button
                                            key={item}
                                            onClick={() => setSticker(item === "なし" ? "" : item)}
                                            className={`rounded-xl border px-4 py-3 text-2xl transition ${sticker === (item === "なし" ? "" : item)
                                                ? "border-[#d97757] bg-[#fff7f2]"
                                                : "border-[#e5ddd3] hover:bg-[#f8f5f0]"
                                                }`}
                                            aria-label={item === "なし" ? "Tanpa stiker" : `Pilih stiker ${item}`}
                                        >
                                            {item === "なし" ? "✕" : item}
                                        </button>
                                    )
                                )}
                            </div>
                        </div>

                        <div className="relative overflow-hidden rounded-2xl bg-[#24211e]">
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
                                    <span className="text-5xl">📷</span>
                                    <p className="mt-4 font-semibold">
                                        Kamera belum diaktifkan
                                    </p>
                                    <p className="mt-2 text-sm text-white/60">
                                        Aktifkan kamera untuk mulai mengambil foto.
                                    </p>
                                </div>
                            )}

                            {countdown !== null && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                                    <span className="text-8xl font-black text-white">
                                        {countdown}
                                    </span>
                                </div>
                            )}
                        </div>

                        {cameraError && (
                            <p
                                role="alert"
                                className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                            >
                                {cameraError}
                            </p>
                        )}

                        <div className="mt-4 flex flex-wrap gap-3">
                            {!cameraReady ? (
                                <button
                                    onClick={startCamera}
                                    className="flex-1 rounded-full bg-[#24211e] px-5 py-3 font-semibold text-white transition hover:bg-[#d97757]"
                                >
                                    Aktifkan Kamera
                                </button>
                            ) : (
                                <button
                                    onClick={takePhotos}
                                    disabled={isTakingPhotos}
                                    className="flex-1 rounded-full bg-[#d97757] px-5 py-3 font-semibold text-white transition hover:bg-[#b85c3e] disabled:opacity-50"
                                >
                                    {isTakingPhotos ? "Sedang Mengambil Foto..." : "Mulai Foto"}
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
                                    className="rounded-full border border-[#e5ddd3] px-5 py-3 font-semibold disabled:opacity-50"
                                >
                                    Matikan Kamera
                                </button>
                            )}
                        </div>

                        <p className="mt-3 text-xs text-[#716b64]">
                            Pastikan pencahayaan cukup dan wajah terlihat jelas di kamera.
                        </p>
                    </section>

                    <section className="rounded-3xl border border-[#e5ddd3] bg-white p-5 shadow-sm">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-bold">Hasil Foto</h2>
                            <span className="text-sm text-[#716b64]">
                                {photos.length}/4 foto
                            </span>
                        </div>

                        <div
                            className={`relative mx-auto max-w-sm rounded-xl p-4 ${template === "classic" ? "bg-white" : "bg-[#ffe8ef]"
                                }`}
                        >
                            <div className="relative mx-auto w-full max-w-sm">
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
                                                            className="absolute bottom-2 right-2 rounded-full bg-black/70 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
                                                        >
                                                            Ambil Ulang
                                                        </button>
                                                    </>
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center bg-[#f0e7de] text-sm text-[#a18e7b]">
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
                            </div>
                            {sticker && (
                                <span className="pointer-events-none absolute right-6 top-6 z-10 text-4xl drop-shadow">
                                    {sticker}
                                </span>
                            )}
                            <p
                                className={`mt-4 text-center text-xs font-bold tracking-widest ${template === "classic" ? "text-[#24211e]" : "text-[#a34f6c]"
                                    }`}
                            >
                                A LITTLE MOMENT, A BIG MEMORY
                            </p>
                        </div>
                        <div className="mt-5">
                            <h3 className="mb-3 text-sm font-bold">Pilih Filter</h3>

                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {[
                                    { id: "normal", label: "Normal" },
                                    { id: "grayscale", label: "B&W" },
                                    { id: "sepia", label: "Sepia" },
                                    { id: "vintage", label: "Vintage" },
                                ].map((item) => (
                                    <button
                                        key={item.id}
                                        onClick={() =>
                                            setFilter(
                                                item.id as "normal" | "grayscale" | "sepia" | "vintage"
                                            )
                                        }
                                        className={`rounded-full border px-3 py-2 text-sm font-medium transition ${filter === item.id
                                            ? "border-[#d97757] bg-[#fff7f2] text-[#d97757]"
                                            : "border-[#e5ddd3] hover:bg-[#f8f5f0]"
                                            }`}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="mt-5 grid grid-cols-2 gap-3">
                            <button
                                onClick={resetSession}
                                disabled={photos.length === 0 || isTakingPhotos}
                                className="rounded-full border border-[#e5ddd3] px-4 py-3 text-sm font-semibold disabled:opacity-40"
                            >
                                Ulangi Foto
                            </button>

                            <button
                                onClick={downloadPhoto}
                                disabled={photos.length !== 4}
                                className="rounded-full bg-[#24211e] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#d97757] disabled:opacity-40"
                            >
                                Download Foto
                            </button>
                        </div>

                        <p className="mt-3 text-center text-xs text-[#716b64]">
                            Foto diproses di browser dan tidak dikirim ke server.
                        </p>
                    </section>
                </div>

                <canvas ref={canvasRef} className="hidden" />
            </div>
        </main>
    );
}
