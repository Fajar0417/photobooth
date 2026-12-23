
"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { io, Socket } from "socket.io-client";
import { Bricolage_Grotesque } from "next/font/google";

const font = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
});

const SERVER_URL =
  process.env.NEXT_PUBLIC_ROOM_SERVER_URL || "http://localhost:3001";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

type RoomStatus = "idle" | "waiting" | "connected";

export default function RoomPage() {
  const [roomCode, setRoomCode] = useState("");
  const [createdCode, setCreatedCode] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [roomStatus, setRoomStatus] = useState<RoomStatus>("idle");


  const [localStream, setLocalStream] =
    useState<MediaStream | null>(null);

  const [remoteStream, setRemoteStream] =
    useState<MediaStream | null>(null);

  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [remoteCapturedPhoto, setRemoteCapturedPhoto] = useState<string | null>(null);
  const [combinedPhoto, setCombinedPhoto] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const pendingActionRef = useRef<{
    type: "create" | "join";
    code?: string;
  } | null>(null);

  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const pendingOfferRef =
    useRef<RTCSessionDescriptionInit | null>(null);
  const isInitiatorRef = useRef(false);
  const isMakingOfferRef = useRef(false);
  const roomCodeRef = useRef("");

  const closePeer = useCallback(() => {
    peerRef.current?.close();
    peerRef.current = null;

    pendingCandidatesRef.current = [];
    isMakingOfferRef.current = false;

    setRemoteStream(null);
    setRoomStatus("waiting");
  }, []);

  const stopCamera = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    localStreamRef.current = null;
    setLocalStream(null);

    setCameraEnabled(true);
    setMicEnabled(true);
  }, []);

  const startCamera = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;

    setMediaLoading(true);
    setMessage("Meminta izin kamera dan mikrofon...");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: true,
      });

      localStreamRef.current = stream;
      setLocalStream(stream);

      setCameraEnabled(true);
      setMicEnabled(true);
      setMessage("Kamera dan mikrofon berhasil diaktifkan.");

      return stream;
    } catch (error) {
      console.error("Media error:", error);

      setMessage(
        "Tidak dapat mengakses kamera atau mikrofon. Periksa izin browser dan perangkat."
      );

      return null;
    } finally {
      setMediaLoading(false);
    }
  }, []);

  const createPeer = useCallback(() => {
    if (peerRef.current) return peerRef.current;

    const peer = new RTCPeerConnection(ICE_SERVERS);

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current?.emit(
          "webrtc-ice-candidate",
          event.candidate.toJSON()
        );
      }
    };

    peer.ontrack = (event) => {
      const stream =
        event.streams[0] ||
        new MediaStream([event.track]);

      setRemoteStream(stream);
    };

    peer.onconnectionstatechange = () => {
      console.log(
        "WebRTC connection:",
        peer.connectionState
      );

      if (peer.connectionState === "connected") {
        setRoomStatus("connected");
        setMessage("Kamera dan audio teman berhasil terhubung!");
      }

    if (peer.connectionState === "disconnected") {
  setMessage("Koneksi sedang mencoba pulih...");
}

if (peer.connectionState === "failed") {
  setMessage("Koneksi media gagal. Silakan coba sambungkan ulang.");
}
    };
    peer.oniceconnectionstatechange = () => {
  console.log(
    "ICE connection state:",
    peer.iceConnectionState
  );
};

peer.onsignalingstatechange = () => {
  console.log(
    "Signaling state:",
    peer.signalingState
  );
};


    const stream = localStreamRef.current;

    if (stream) {
      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });
    }

    peerRef.current = peer;

    return peer;
  }, []);

  const startOffer = useCallback(async () => {
    if (!isInitiatorRef.current) return;

    const socket = socketRef.current;
    const stream = localStreamRef.current;

    if (!socket?.connected || !stream) return;

    const peer = createPeer();

    if (peer.signalingState !== "stable") return;

    try {
      isMakingOfferRef.current = true;

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      socket.emit("webrtc-offer", peer.localDescription);
    } catch (error) {
      console.error("Offer error:", error);
      setMessage("Gagal memulai koneksi video.");
    } finally {
      isMakingOfferRef.current = false;
    }
  }, [createPeer]);


  const handleOffer = useCallback(
    async (offer: RTCSessionDescriptionInit) => {
      const stream = localStreamRef.current;

      // Simpan offer jika kamera belum aktif.
      if (!stream) {
        pendingOfferRef.current = offer;

        setMessage(
          "Koneksi teman diterima. Aktifkan kamera untuk melanjutkan."
        );

        return;
      }

      const peer = createPeer();

      try {
        await peer.setRemoteDescription(
          new RTCSessionDescription(offer)
        );

        const candidates = pendingCandidatesRef.current;
        pendingCandidatesRef.current = [];

        for (const candidate of candidates) {
          await peer.addIceCandidate(
            new RTCIceCandidate(candidate)
          );
        }

        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        socketRef.current?.emit(
          "webrtc-answer",
          peer.localDescription
        );
      } catch (error) {
        console.error("Handle offer error:", error);
        setMessage("Gagal menerima koneksi teman.");
      }
    },
    [createPeer]
  );
  useEffect(() => {
    if (!localStream || !pendingOfferRef.current) return;

    const offer = pendingOfferRef.current;
    pendingOfferRef.current = null;

    handleOffer(offer);
  }, [localStream, handleOffer]);

  const handleAnswer = useCallback(
    async (answer: RTCSessionDescriptionInit) => {
      const peer = peerRef.current;

      if (!peer) return;

      try {
        await peer.setRemoteDescription(
          new RTCSessionDescription(answer)
        );

        const candidates = pendingCandidatesRef.current;
        pendingCandidatesRef.current = [];

        for (const candidate of candidates) {
          await peer.addIceCandidate(
            new RTCIceCandidate(candidate)
          );
        }
      } catch (error) {
        console.error("Handle answer error:", error);
      }
    },
    []
  );

  const handleCandidate = useCallback(
    async (candidate: RTCIceCandidateInit) => {
      const peer = peerRef.current;

      if (!peer || !peer.remoteDescription) {
        pendingCandidatesRef.current.push(candidate);
        return;
      }

      try {
        await peer.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      } catch (error) {
        console.error("ICE candidate error:", error);
      }
    },
    []
  );

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    const socket = io(SERVER_URL, {
      autoConnect: false,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      const action = pendingActionRef.current;

      if (!action) return;

      if (action.type === "create") {
        socket.emit("create-room");
      } else {
        socket.emit("join-room", action.code);
      }

      pendingActionRef.current = null;
    });

    socket.on("room-created", async ({ code }: { code: string }) => {
      roomCodeRef.current = code;
      setCreatedCode(code);
      setRoomStatus("waiting");
      setMessage("Room berhasil dibuat. Aktifkan kamera dan bagikan kode.");
      setLoading(false);
      isInitiatorRef.current = true;
    });

    socket.on("room-joined", async ({ code }: { code: string }) => {
      roomCodeRef.current = code;
      setCreatedCode(code);
      setRoomStatus("waiting");
      setMessage("Berhasil bergabung. Aktifkan kamera untuk memulai.");
      setLoading(false);
      isInitiatorRef.current = false;
    });

    socket.on("peer-joined", async () => {
      setMessage("Teman bergabung. Menyiapkan koneksi media...");

      const stream = await startCamera();

      if (stream && isInitiatorRef.current) {
        await startOffer();
      }
    });

    socket.on("webrtc-offer", async (offer) => {
      await handleOffer(offer);
    });

    socket.on("webrtc-answer", async (answer) => {
      await handleAnswer(answer);
    });

    socket.on("webrtc-ice-candidate", async (candidate) => {
      await handleCandidate(candidate);
    });

    // PHOTO BOOTH COUNTDOWN
    socket.on("start-countdown", ({ duration }: { duration: number }) => {

      setIsCapturing(true);
      setCountdown(duration);

      let remaining = duration;

      const interval = window.setInterval(() => {
        remaining -= 1;

        if (remaining > 0) {
          setCountdown(remaining);
        } else {
          window.clearInterval(interval);
          setCountdown(null);
          captureLocalPhoto();
        }
      }, 1000);
    });
    // MENERIMA FOTO DARI TEMAN
    socket.on("photo-captured", (photo: string) => {
      setRemoteCapturedPhoto(photo);
      setMessage("Foto teman berhasil diterima! 📸");
    });
    socket.on("peer-left", () => {
      closePeer();
      setMessage("Temanmu telah meninggalkan room.");
    });

    socket.on("peer-left", () => {
      closePeer();
      setMessage("Temanmu telah meninggalkan room.");
    });

    socket.on("room-error", ({ message }: { message: string }) => {
      setMessage(message);
      setLoading(false);
    });

    socket.on("connect_error", () => {
      setMessage(
        "Tidak dapat terhubung ke server. Pastikan Room Server berjalan."
      );
      setLoading(false);
    });

    socket.on("disconnect", () => {
      closePeer();
      setRoomStatus("idle");
    });

    return () => {
      socket.disconnect();
      peerRef.current?.close();

      localStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      peerRef.current = null;
      localStreamRef.current = null;
      socketRef.current = null;
    };
  }, [
    startCamera,
    startOffer,
    handleOffer,
    handleAnswer,
    handleCandidate,
    closePeer,
  ]);

  const connectAndEmit = (
    action: "create" | "join",
    code?: string
  ) => {
    const socket = socketRef.current;

    if (!socket) {
      setMessage("Koneksi belum siap. Silakan coba kembali.");
      setLoading(false);
      return;
    }

    pendingActionRef.current = {
      type: action,
      code,
    };

    if (socket.connected) {
      pendingActionRef.current = null;

      if (action === "create") {
        socket.emit("create-room");
      } else {
        socket.emit("join-room", code);
      }
    } else {
      socket.connect();
    }
  };

  const createRoom = () => {
    setLoading(true);
    setMessage("");
    setCreatedCode("");
    setRoomStatus("idle");
    connectAndEmit("create");
  };

  const joinRoom = () => {
    const code = roomCode.trim();

    if (!/^\d{6}$/.test(code)) {
      setMessage("Kode room harus terdiri dari 6 angka.");
      return;
    }

    setLoading(true);
    setMessage("");
    setCreatedCode("");
    setRoomStatus("idle");

    connectAndEmit("join", code);
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(createdCode);
      setMessage("Kode room berhasil disalin!");
    } catch {
      setMessage("Gagal menyalin kode. Silakan salin secara manual.");
    }
  };

  const toggleCamera = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];

    if (!track) return;

    track.enabled = !track.enabled;
    setCameraEnabled(track.enabled);
  };

  const toggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];

    if (!track) return;

    track.enabled = !track.enabled;
    setMicEnabled(track.enabled);
  };

  // ================================
  // PHOTO BOOTH CAPTURE
  // ================================

  const startPhotoCapture = () => {
    if (!socketRef.current?.connected) {
      setMessage("Koneksi server belum tersedia.");
      return;
    }

    if (roomStatus !== "connected") {
      setMessage("Tunggu sampai teman terhubung terlebih dahulu.");
      return;
    }

    if (!localStreamRef.current || !remoteStream) {
      setMessage("Kamera kedua pengguna harus aktif.");
      return;
    }

    if (isCapturing) return;

    setIsCapturing(true);

    socketRef.current.emit("start-photo-capture");
  };

  const captureLocalPhoto = () => {
    const video = localVideoRef.current;
    const canvas = captureCanvasRef.current;

    if (!video || !canvas || video.readyState < 2) {
      setMessage("Kamera belum siap mengambil foto.");
      setIsCapturing(false);
      return;
    }

    // Batasi lebar foto maksimal 720 pixel
const maxWidth = 720;

const scale = Math.min(
  1,
  maxWidth / video.videoWidth
);

canvas.width = Math.round(video.videoWidth * scale);
canvas.height = Math.round(video.videoHeight * scale);

    const context = canvas.getContext("2d");

    if (!context) {
      setIsCapturing(false);
      return;
    }

    // Efek mirror agar sesuai tampilan kamera selfie
    context.translate(canvas.width, 0);
    context.scale(-1, 1);

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const photo = canvas.toDataURL("image/jpeg", 0.6);

    // Simpan foto sendiri
    setCapturedPhoto(photo);

    // Kirim foto ke teman melalui Railway
    socketRef.current?.emit("photo-captured", photo);

    setIsCapturing(false);
    setMessage("Foto berhasil diambil dan dikirim!");
  };

  // ================================
  // COMBINE PHOTO STRIP
  // ================================

  const combinePhotos = () => {
    if (!capturedPhoto || !remoteCapturedPhoto) {
      setMessage("Menunggu foto dari kedua pengguna.");
      return;
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) return;

    const photoWidth = 600;
    const photoHeight = 450;
    const padding = 30;
    const gap = 20;
    const headerHeight = 100;
    const footerHeight = 80;

    canvas.width = photoWidth + padding * 2;
    canvas.height =
      headerHeight +
      photoHeight * 2 +
      gap +
      padding * 2 +
      footerHeight;

    // Background
    context.fillStyle = "#F3F1FA";
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Header
    context.fillStyle = "#12143A";
    context.font = "bold 38px Arial";
    context.textAlign = "center";
    context.fillText("PHOTO BOOTH", canvas.width / 2, 65);

    const drawPhoto = (
      imageData: string,
      y: number,
    ): Promise<void> => {
      return new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = () => {
          context.drawImage(
            image,
            padding,
            y,
            photoWidth,
            photoHeight,
          );
          resolve();
        };

        image.onerror = reject;
        image.src = imageData;
      });
    };

    const createStrip = async () => {
      try {
        await drawPhoto(capturedPhoto, headerHeight);
        await drawPhoto(
          remoteCapturedPhoto,
          headerHeight + photoHeight + gap,
        );

        context.fillStyle = "#12143A";
        context.font = "bold 22px Arial";
        context.fillText(
          "TOGETHER FOREVER ♥",
          canvas.width / 2,
          canvas.height - 35,
        );

        setCombinedPhoto(canvas.toDataURL("image/jpeg", 0.92));
        setMessage("Foto bersama berhasil digabung!");
      } catch {
        setMessage("Gagal menggabungkan foto.");
      }
    };

    void createStrip();
  };

  const leaveRoom = () => {
    socketRef.current?.emit("leave-room");
    closePeer();
    stopCamera();

    roomCodeRef.current = "";
    isInitiatorRef.current = false;

    setCreatedCode("");
    setRoomCode("");
    setRoomStatus("idle");
    setMessage("Kamu telah meninggalkan room.");
  };

  return (
    <main className={`${font.className} min-h-screen bg-[#F3F1FA] text-[#12143A]`}>
      <header className="bg-[#D43626] px-6 py-6 text-white">
        <div className="mx-auto max-w-5xl">
          <Link href="/mode" className="text-sm font-semibold hover:underline">
            ← Kembali ke pilihan mode
          </Link>

          <div className="py-10 text-center">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-[#FFE45C]">
              Snapbooth Virtual
            </p>

            <h1 className="mt-4 text-4xl font-extrabold sm:text-6xl">
              Virtual Room
            </h1>

            <p className="mx-auto mt-4 max-w-lg text-[#FFF4F0]">
              Abadikan momen bersama teman melalui kamera secara live.
            </p>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-10">
        {roomStatus === "idle" ? (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border-2 border-[#12143A] bg-white p-7 shadow-[6px_6px_0_#12143A]">
              <div className="text-3xl">✨</div>
              <h2 className="mt-5 text-2xl font-extrabold">Buat Room</h2>
              <p className="mt-3 text-[#666783]">
                Buat ruang foto baru dan undang temanmu.
              </p>

              <button
                type="button"
                onClick={createRoom}
                disabled={loading}
                className="mt-8 w-full rounded-full bg-[#12143A] px-6 py-4 font-bold text-white hover:bg-[#D43626] disabled:opacity-50"
              >
                {loading ? "Menghubungkan..." : "＋ Buat Room Baru"}
              </button>
            </div>

            <div className="rounded-3xl border-2 border-[#12143A] bg-[#FFE9E2] p-7 shadow-[6px_6px_0_#12143A]">
              <div className="text-3xl">👥</div>
              <h2 className="mt-5 text-2xl font-extrabold">Gabung Room</h2>
              <p className="mt-3 text-[#666783]">
                Masukkan kode enam angka dari temanmu.
              </p>

              <input
                value={roomCode}
                onChange={(event) =>
                  setRoomCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="CONTOH: 123456"
                maxLength={6}
                inputMode="numeric"
                className="mt-6 w-full rounded-xl border-2 border-[#12143A] bg-white px-5 py-4 text-center text-xl font-extrabold tracking-[0.2em] outline-none"
              />

              <button
                type="button"
                onClick={joinRoom}
                disabled={loading}
                className="mt-4 w-full rounded-full bg-[#D43626] px-6 py-4 font-bold text-white hover:bg-[#12143A] disabled:opacity-50"
              >
                {loading ? "Menghubungkan..." : "Gabung Room →"}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
          <canvas ref={captureCanvasRef} className="hidden" />
            <div className="rounded-3xl border-2 border-[#12143A] bg-white p-6 shadow-[6px_6px_0_#12143A]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#666783]">Kode Room</p>
                  <p className="mt-1 text-3xl font-extrabold tracking-widest">
                    {createdCode}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={copyCode}
                  className="rounded-full bg-[#FFE45C] px-5 py-3 text-sm font-bold"
                >
                  Salin Kode
                </button>
              </div>

              <p className="mt-4 text-sm text-[#666783]">{message}</p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="overflow-hidden rounded-3xl border-2 border-[#12143A] bg-[#12143A] p-3 text-white">
                <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />

                  {!localStream && (
                    <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">
                      Kamera belum diaktifkan
                    </div>
                  )}
                </div>

                <p className="mt-3 font-bold">Kamu</p>
                <p className="text-xs text-white/60">Kamera lokal</p>
              </div>

              <div className="overflow-hidden rounded-3xl border-2 border-[#12143A] bg-[#12143A] p-3 text-white">
                <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="h-full w-full object-cover"
                  />

                  {!remoteStream && (
                    <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">
                      Menunggu kamera teman...
                    </div>
                  )}
                </div>

                <p className="mt-3 font-bold">Teman</p>
                <p className="text-xs text-white/60">Kamera remote</p>
              </div>
            </div>
            {countdown !== null && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
                <div className="text-center text-white">
                  <p className="text-xl font-bold">BERSIAP!</p>
                  <p className="mt-3 text-8xl font-extrabold">
                    {countdown}
                  </p>
                </div>
              </div>
            )}
            {capturedPhoto && (
              <div className="rounded-3xl border-2 border-[#12143A] bg-white p-6 shadow-sm">
                <h2 className="text-2xl font-extrabold text-center">
                  Hasil Foto Bersama 📸
                </h2>

                <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {/* Foto sendiri */}
                  <div className="text-center">
                    <h3 className="mb-3 font-bold">Foto Kamu</h3>
                    <img
                      src={capturedPhoto}
                      alt="Foto kamu"
                      className="mx-auto w-full rounded-xl"
                    />
                  </div>

                  {/* Foto teman */}
                  <div className="text-center">
                    <h3 className="mb-3 font-bold">Foto Teman</h3>

                    {remoteCapturedPhoto ? (
                      <img
                        src={remoteCapturedPhoto}
                        alt="Foto teman"
                        className="mx-auto w-full rounded-xl"
                      />
                    ) : (
                      <div className="flex min-h-64 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
                        Menunggu foto teman...
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-6 flex flex-col items-center gap-4">

                  {/* Tombol gabungkan foto */}
                  <button
                    type="button"
                    onClick={combinePhotos}
                    disabled={!remoteCapturedPhoto}
                    className="rounded-full bg-[#D43626] px-6 py-3 font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ✨ Generate Photo Strip
                  </button>

                  {/* Hasil foto gabungan */}
                  {combinedPhoto && (
                    <div className="w-full text-center">
                      <h3 className="mb-4 text-xl font-extrabold">
                        Photo Strip Kamu ❤️
                      </h3>

                      <img
                        src={combinedPhoto}
                        alt="Hasil gabungan foto photobooth"
                        className="mx-auto w-full max-w-md rounded-xl shadow-lg"
                      />

                     <a
  href={combinedPhoto}
  download="virtual-photo-strip.jpg"
  className="mt-5 inline-block rounded-full bg-[#12143A] px-7 py-3 font-bold text-white transition hover:opacity-90"
>
  📥 Download Photo Strip
</a>
                    </div>
                  )}

                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 rounded-3xl bg-white p-5 shadow-sm">
              <button
                type="button"
                onClick={startCamera}
                disabled={mediaLoading || !!localStream}
                className="rounded-full bg-[#FFE45C] px-5 py-3 font-bold disabled:opacity-50"
              >
                {mediaLoading ? "Mengaktifkan..." : localStream ? "Kamera Aktif" : "Aktifkan Kamera"}
              </button>

              <button
                type="button"
                onClick={toggleCamera}
                disabled={!localStream}
                className="rounded-full bg-[#12143A] px-5 py-3 font-bold text-white disabled:opacity-50"
              >
                {cameraEnabled ? "Matikan Kamera" : "Nyalakan Kamera"}
              </button>

              <button
                type="button"
                onClick={toggleMic}
                disabled={!localStream}
                className="rounded-full bg-[#12143A] px-5 py-3 font-bold text-white disabled:opacity-50"
              >
                {micEnabled ? "Mute Mic" : "Unmute Mic"}
              </button>

              <button
                type="button"
                onClick={startPhotoCapture}
                disabled={
                  isCapturing ||
                  roomStatus !== "connected" ||
                  !localStream ||
                  !remoteStream
                }
                className="rounded-full bg-[#D43626] px-5 py-3 font-bold text-white disabled:opacity-50"
              >
                {isCapturing ? "Mengambil Foto..." : "📸 Take Photo"}
              </button>

              <button
                type="button"
                onClick={leaveRoom}
                className="rounded-full bg-[#D43626] px-5 py-3 font-bold text-white"
              >
                Keluar Room
              </button>
            </div>

            <div className="rounded-2xl bg-[#12143A] p-5 text-center text-white">
              <p className="font-bold">Status Koneksi</p>
              <p className="mt-2 text-sm text-[#FFE45C]">
                {remoteStream
                  ? "Video teman sudah diterima."
                  : roomStatus === "waiting"
                    ? "Menunggu pengguna kedua dan koneksi kamera..."
                    : "Menyiapkan koneksi media..."}
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
