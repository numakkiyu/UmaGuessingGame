import { useCallback, useEffect, useRef, useState } from "react";
import {
  createNMPv3PlusRuntime,
  createManualSourceAdapter,
  createNeteaseSourceAdapter,
  createStaticPlaylistSourceAdapter,
  createNeteaseLyricsAdapter,
  type NMPv3PlusSong as Song,
  type NMPv3PlusLyricLine as Line,
  type NMPv3PlusRuntime,
} from "netease-mini-player-v3-plus/core";
import { timedLyrics } from "./lyrics";
import type { NowPlaying } from "./dock";

const baseUrl = "/api/music";
export const academy = { source: "netease", id: "14273792576" } as const;
const sample: Song = {
  id: "stage-1",
  name: "Chiptune Adventures · Stage 1",
  artists: "Juhani Junkala",
  url: "/assets/ui/radio/stage1.webm",
  picUrl: "/assets/ui/transition/story-game-live-2.webp",
};
type Source =
  | { source: "netease"; id: string; single?: boolean }
  | { source: "manual"; files: File[] }
  | { source: "static-playlist" };
function inQuiz() {
  return !!document.querySelector('[data-game-mode="audio"]');
}
function release(tracks: Song[]) {
  for (const track of tracks) if (track.url?.startsWith("blob:")) URL.revokeObjectURL(track.url);
}
function setup(audio: HTMLAudioElement) {
  return createNMPv3PlusRuntime({
    audio,
    root: audio,
    debug: false,
    sourceAdapters: [
      createNeteaseSourceAdapter({ baseUrl, level: "standard" }),
      createManualSourceAdapter(),
      createStaticPlaylistSourceAdapter({ songs: [sample] }),
    ],
    lyricsAdapters: [createNeteaseLyricsAdapter({ baseUrl })],
  });
}

export function useRadio(report: (now: NowPlaying) => void) {
  const audio = useRef<HTMLAudioElement>(null);
  const runtime = useRef<NMPv3PlusRuntime | null>(null);
  const tracks = useRef<Song[]>([]);
  const request = useRef(0),
    playback = useRef(0);
  const [queue, setQueue] = useState<Song[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [issue, setIssue] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.48);
  const beforeMute = useRef(0.48);
  const [repeat, setRepeat] = useState(false);
  const song = queue[index];

  const stop = useCallback(() => {
    playback.current++;
    audio.current?.pause();
  }, []);

  const load = useCallback(
    async (source: Source) => {
      const player = runtime.current;
      if (!player) return false;
      const ticket = ++request.current;
      setLoading(true);
      setIssue("");
      let files: Song[] = [];
      try {
        if (source.source === "manual") {
          files = source.files.map((file, i) => ({
            name: file.name.replace(/\.[^.]+$/, ""),
            id: "file-" + i,
            url: URL.createObjectURL(file),
          }));
        }
        const songs =
          source.source === "netease" && source.single
            ? [await player.loadSong(source)]
            : (await player.loadPlaylist(source.source === "manual" ? { source: "manual", data: files } : source))
                .songs;
        if (!songs.length) throw new Error("Empty playlist");
        if (ticket !== request.current) return false;
        stop();
        const el = audio.current!;
        el.removeAttribute("src");
        el.load();
        release(tracks.current);
        files = [];
        tracks.current = songs;
        setLines([]);
        setQueue(songs);
        setIndex(0);
        setElapsed(0);
        setDuration(0);
        return true;
      } catch {
        if (ticket === request.current) setIssue("failed");
        return false;
      } finally {
        release(files);
        if (ticket === request.current) setLoading(false);
      }
    },
    [stop],
  );

  useEffect(() => {
    function cancelPending() {
      request.current++;
      playback.current++;
    }
    const el = audio.current!;
    const player = setup(el);
    runtime.current = player;
    const pauseForQuiz = () => {
      stop();
      setIssue("");
    };
    window.addEventListener("uma:audio-round", pauseForQuiz);
    void player
      .start()
      .then(() => {
        if (player === runtime.current) void load(academy);
      })
      .catch(() => {
        if (player === runtime.current) {
          setLoading(false);
          setIssue("failed");
        }
      });
    return () => {
      window.removeEventListener("uma:audio-round", pauseForQuiz);
      cancelPending();
      runtime.current = null;
      el.pause();
      el.removeAttribute("src");
      el.load();
      release(tracks.current);
      void player.destroy();
    };
  }, [load, stop]);

  useEffect(() => {
    let stale = false;
    if (song?.source === "netease")
      void runtime.current
        ?.getLyrics({ source: "netease", songId: song.id })
        .then((result) => {
          if (!stale) setLines(timedLyrics(result));
        })
        .catch(() => {
          if (!stale) setLines([]);
        });
    return () => {
      stale = true;
    };
  }, [song]);

  const play = useCallback(
    async (at: number, restart = false) => {
      const el = audio.current,
        track = queue[at],
        player = runtime.current;
      if (!el || !track || !player) return;
      if (inQuiz()) {
        setIssue("blocked");
        return;
      }
      const token = ++playback.current;
      setIssue("");
      if (at !== index || restart) {
        el.pause();
        setElapsed(0);
        setDuration(0);
        if (at !== index) setLines([]);
        setIndex(at);
        el.removeAttribute("src");
        el.load();
      }
      try {
        if (!el.getAttribute("src") || el.error) {
          let url = track.url;
          if ((!url || el.error) && track.source === "netease")
            url = (await player.loadSong({ source: "netease", id: track.id })).url;
          if (token !== playback.current) return;
          if (!url) throw new Error("No audio");
          el.src = url;
        }
        await el.play();
      } catch {
        if (token === playback.current) setIssue("unavailable");
      }
    },
    [index, queue],
  );
  const toggle = useCallback(() => {
    if (audio.current?.paused) void play(index);
    else stop();
  }, [play, index, stop]);
  useEffect(() => {
    if (song) report({ name: song.name, cover: song.picUrl, playing, toggle });
  }, [report, song, playing, toggle]);
  useEffect(() => {
    audio.current!.volume = volume;
    if (volume) beforeMute.current = volume;
  }, [volume]);
  function skip(step: number) {
    if (queue.length) void play((index + step + queue.length) % queue.length, true);
  }
  function seek(seconds: number) {
    const el = audio.current!;
    if (!Number.isFinite(el.duration)) return;
    el.currentTime = seconds;
    setElapsed(seconds);
  }
  return {
    audioProps: {
      ref: audio,
      preload: "none",
      loop: repeat,
      onPlaying: () => setPlaying(true),
      onPause: () => setPlaying(false),
      onEnded: () => skip(1),
      onError: () => {
        if (audio.current?.error) {
          setPlaying(false);
          setIssue("unavailable");
        }
      },
      onTimeUpdate: () => setElapsed(audio.current?.currentTime || 0),
      onDurationChange: () => setDuration(Number.isFinite(audio.current?.duration) ? audio.current!.duration : 0),
    },
    queue,
    song,
    index,
    lines,
    issue,
    setIssue,
    loading,
    playing,
    elapsed,
    duration,
    volume,
    setVolume,
    toggleMute: () => setVolume(volume ? 0 : beforeMute.current),
    repeat,
    setRepeat,
    seek,
    load,
    play,
    skip,
    toggle,
  };
}
