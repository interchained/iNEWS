'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Music, Play, Pause, SkipBack, SkipForward, Home, Volume2, Disc3 } from 'lucide-react';
import gsap from 'gsap';
import AnimatedPatternBackground from '../components/AnimatedPatternBackground';

interface Track {
  title: string;
  file: string;
  artist: string;
  gradient: string;
}

const TRACKS: Track[] = [
  { title: 'Steady Drip IGP', file: '/music/steady-drip-igp.mp3', artist: 'ITC Sound', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { title: 'Stack IGP', file: '/music/stack-igp.mp3', artist: 'ITC Sound', gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
  { title: 'Moon Man', file: '/music/moon-man.mp3', artist: 'ITC Crypto', gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
  { title: 'To The Moon', file: '/music/to-the-moon.mp3', artist: 'ITC Crypto', gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
  { title: 'Watch What You Say', file: '/music/watch-what-you-say.mp3', artist: 'ITC Records', gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
  { title: 'This Is The Coin', file: '/music/this-is-the-coin.mp3', artist: 'ITC Anthem', gradient: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)' },
  { title: 'Hard Rap', file: '/music/itc-hard-rap.mp3', artist: 'ITC Beats', gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' },
  { title: 'Up All Night', file: '/music/itc-up-all-night.mp3', artist: 'ITC Vibes', gradient: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)' },
  { title: 'Multi Genre Fusion', file: '/music/itc-multi-genre-fusion.mp3', artist: 'ITC Fusion', gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)' },
  { title: 'Interstellar Lullaby', file: '/music/itc-interstellar-lullaby.mp3', artist: 'ITC Dreams', gradient: 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)' },
  { title: 'Billion Dollar Baby', file: '/music/itc-billion-dollar-baby.mp3', artist: 'ITC Money', gradient: 'linear-gradient(135deg, #d299c2 0%, #fef9d7 100%)' },
  { title: 'African Rap', file: '/music/itc-african-rap.mp3', artist: 'ITC Global', gradient: 'linear-gradient(135deg, #fddb92 0%, #d1fdff 100%)' },
  { title: 'Teddy Swap', file: '/music/teddy-swap.mp3', artist: 'ITC Swap', gradient: 'linear-gradient(135deg, #9890e3 0%, #b1f4cf 100%)' },
  { title: 'BSC Hype', file: '/music/bsc-hype.mp3', artist: 'ITC Chain', gradient: 'linear-gradient(135deg, #ebc0fd 0%, #d9ded8 100%)' },
  { title: 'Up All Night 2', file: '/music/itc-up-all-night-2.mp3', artist: 'ITC Vibes', gradient: 'linear-gradient(135deg, #96fbc4 0%, #f9f586 100%)' },
  { title: 'Billion Dollar Baby 2', file: '/music/itc-billion-dollar-baby-2.mp3', artist: 'ITC Money', gradient: 'linear-gradient(135deg, #fda085 0%, #f6d365 100%)' },
  { title: 'Multi Genre Fusion 2', file: '/music/itc-multi-genre-fusion-2.mp3', artist: 'ITC Fusion', gradient: 'linear-gradient(135deg, #a6c1ee 0%, #fbc2eb 100%)' },
  { title: 'Interstellar Lullaby', file: '/music/interstellar-lullaby.mp3', artist: 'ITC Dreams', gradient: 'linear-gradient(135deg, #fccb90 0%, #d57eeb 100%)' },
  { title: 'African Rap 2', file: '/music/itc-african-rap-2.mp3', artist: 'ITC Global', gradient: 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)' },
  { title: 'Nigerian Trap Rap', file: '/music/itc-nigerian-trap-rap.mp3', artist: 'ITC Lagos', gradient: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)' },
  { title: 'Crypto Energy 2', file: '/music/itc-crypto-energy-2.mp3', artist: 'ITC Power', gradient: 'linear-gradient(135deg, #56ab2f 0%, #a8e063 100%)' },
  { title: 'ITC Forever', file: '/music/itc-forever.mp3', artist: 'ITC Anthem', gradient: 'linear-gradient(135deg, #ee0979 0%, #ff6a00 100%)' },
  { title: 'Lagos to London', file: '/music/itc-lagos-to-london.mp3', artist: 'ITC Global', gradient: 'linear-gradient(135deg, #2af598 0%, #009efd 100%)' },
  { title: 'ITC to WITC CEX to DEX', file: '/music/itc-to-witc-cex-to-dex.mp3', artist: 'ITC Swap', gradient: 'linear-gradient(135deg, #fc4a1a 0%, #f7b733 100%)' },
  { title: 'Galactic Flex', file: '/music/itc-galactic-flex.mp3', artist: 'ITC Space', gradient: 'linear-gradient(135deg, #4e54c8 0%, #8f94fb 100%)' },
  { title: 'Tenth Inning', file: '/music/itc-tenth-inning.mp3', artist: 'ITC Hustle', gradient: 'linear-gradient(135deg, #0fd850 0%, #f9f047 100%)' },
  { title: 'G.O.A.T', file: '/music/itc-goat.mp3', artist: 'ITC Elite', gradient: 'linear-gradient(135deg, #c471f5 0%, #fa71cd 100%)' },
  { title: 'CEX to DEX', file: '/music/itc-cex-to-dex.mp3', artist: 'ITC Swap', gradient: 'linear-gradient(135deg, #fa8bff 0%, #2bd2ff 100%)' },
  { title: 'Green Candles', file: '/music/itc-green-candles.mp3', artist: 'ITC Money', gradient: 'linear-gradient(135deg, #52c234 0%, #061700 100%)' },
  { title: 'Tenth Inning 2', file: '/music/itc-tenth-inning-2.mp3', artist: 'ITC Hustle', gradient: 'linear-gradient(135deg, #ff0844 0%, #ffb199 100%)' },
  { title: 'Chain Hustle', file: '/music/itc-chain-hustle.mp3', artist: 'ITC Grind', gradient: 'linear-gradient(135deg, #434343 0%, #000000 100%)' },
  { title: 'Lagos to the World', file: '/music/itc-lagos-to-the-world.mp3', artist: 'ITC Global', gradient: 'linear-gradient(135deg, #da4453 0%, #89216b 100%)' },
  { title: 'ITC to WITC CEX to DEX 2', file: '/music/itc-to-witc-cex-to-dex-2.mp3', artist: 'ITC Swap', gradient: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)' },
  { title: 'CEX to DEX 2', file: '/music/itc-cex-to-dex-2.mp3', artist: 'ITC Swap', gradient: 'linear-gradient(135deg, #eb3349 0%, #f45c43 100%)' },
  { title: 'Galactic Flex 2', file: '/music/itc-galactic-flex-2.mp3', artist: 'ITC Space', gradient: 'linear-gradient(135deg, #dd5e89 0%, #f7bb97 100%)' },
  { title: 'G.O.A.T 2', file: '/music/itc-goat-2.mp3', artist: 'ITC Elite', gradient: 'linear-gradient(135deg, #654ea3 0%, #eaafc8 100%)' },
  { title: 'ITC Forever 2', file: '/music/itc-forever-2.mp3', artist: 'ITC Anthem', gradient: 'linear-gradient(135deg, #009fff 0%, #ec2f4b 100%)' },
  { title: 'Anthem EDM', file: '/music/itc-anthem-edm.mp3', artist: 'ITC Rave', gradient: 'linear-gradient(135deg, #22c1c3 0%, #fdbb2d 100%)' },
  { title: 'Crypto Energy', file: '/music/itc-crypto-energy.mp3', artist: 'ITC Power', gradient: 'linear-gradient(135deg, #ff512f 0%, #dd2476 100%)' },
  { title: 'Wrap ITC Flip It 2', file: '/music/wrap-itc-flip-it-2.mp3', artist: 'ITC Wrap', gradient: 'linear-gradient(135deg, #8e2de2 0%, #4a00e0 100%)' },
  { title: 'Wrap ITC 6', file: '/music/wrap-itc-6.mp3', artist: 'ITC Wrap', gradient: 'linear-gradient(135deg, #00d2ff 0%, #3a7bd5 100%)' },
  { title: 'Wrap ITC 3', file: '/music/wrap-itc-3.mp3', artist: 'ITC Wrap', gradient: 'linear-gradient(135deg, #f953c6 0%, #b91d73 100%)' },
  { title: 'CEX to DEX Alt', file: '/music/itc-cex-to-dex-alt.mp3', artist: 'ITC Swap', gradient: 'linear-gradient(135deg, #00f260 0%, #0575e6 100%)' },
  { title: 'CEX to DEX Reggae', file: '/music/cex-to-dex-reggae.mp3', artist: 'ITC Vibes', gradient: 'linear-gradient(135deg, #f2d50f 0%, #da0641 100%)' },
  { title: 'Wrap ITC 2', file: '/music/wrap-itc-2.mp3', artist: 'ITC Wrap', gradient: 'linear-gradient(135deg, #12c2e9 0%, #c471ed 100%)' },
  { title: 'Baking ITC 2', file: '/music/baking-itc-2.mp3', artist: 'ITC Bake', gradient: 'linear-gradient(135deg, #ff9966 0%, #ff5e62 100%)' },
  { title: 'ITC Syrup Drip', file: '/music/itc-syrup-drip.mp3', artist: 'ITC Sweet', gradient: 'linear-gradient(135deg, #ffc837 0%, #ff8008 100%)' },
  { title: 'CEX to DEX Rock', file: '/music/itc-cex-to-dex-rock.mp3', artist: 'ITC Rock', gradient: 'linear-gradient(135deg, #434343 0%, #000000 100%)' },
  { title: 'Bake Mode ITC 2', file: '/music/bake-mode-itc-2.mp3', artist: 'ITC Bake', gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
  { title: 'Wrap ITC Flip It 3', file: '/music/wrap-itc-flip-it-3.mp3', artist: 'ITC Wrap', gradient: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)' },
  { title: 'Wrap ITC 4', file: '/music/wrap-itc-4.mp3', artist: 'ITC Wrap', gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' },
  { title: 'Wrap ITC', file: '/music/wrap-itc.mp3', artist: 'ITC Wrap', gradient: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)' },
  { title: 'Wrap ITC Flip It', file: '/music/wrap-itc-flip-it.mp3', artist: 'ITC Wrap', gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)' },
  { title: 'Bake Mode ITC', file: '/music/bake-mode-itc.mp3', artist: 'ITC Bake', gradient: 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)' },
  { title: 'Baking ITC', file: '/music/baking-itc.mp3', artist: 'ITC Bake', gradient: 'linear-gradient(135deg, #d299c2 0%, #fef9d7 100%)' },
  { title: 'CEX to DEX Reggae 2', file: '/music/cex-to-dex-reggae-2.mp3', artist: 'ITC Vibes', gradient: 'linear-gradient(135deg, #fddb92 0%, #d1fdff 100%)' },
  { title: 'CEX to DEX 3', file: '/music/itc-cex-to-dex-3.mp3', artist: 'ITC Swap', gradient: 'linear-gradient(135deg, #9890e3 0%, #b1f4cf 100%)' },
  { title: 'Wrap ITC 7', file: '/music/wrap-itc-7.mp3', artist: 'ITC Wrap', gradient: 'linear-gradient(135deg, #ebc0fd 0%, #d9ded8 100%)' },
  { title: 'Wrap ITC 5', file: '/music/wrap-itc-5.mp3', artist: 'ITC Wrap', gradient: 'linear-gradient(135deg, #96fbc4 0%, #f9f586 100%)' },
  { title: 'Chain Heavy ITC', file: '/music/chain-heavy-itc.mp3', artist: 'ITC Heavy', gradient: 'linear-gradient(135deg, #3f2b96 0%, #a8c0ff 100%)' },
  { title: 'VPS Cookin (Remastered)', file: '/music/itc-vps-cookin-remastered.mp3', artist: 'ITC VPS', gradient: 'linear-gradient(135deg, #ff6e7f 0%, #bfe9ff 100%)' },
  { title: 'Wrap It Up & Bake It ITC wITC 2', file: '/music/wrap-it-up-bake-it-itc-witc-2.mp3', artist: 'ITC Bake', gradient: 'linear-gradient(135deg, #e96443 0%, #904e95 100%)' },
  { title: 'Rain Down on Interchained', file: '/music/rain-down-on-interchained.mp3', artist: 'ITC Rain', gradient: 'linear-gradient(135deg, #02aab0 0%, #00cdac 100%)' },
  { title: 'Chain on Deck (Interchained Remix)', file: '/music/itc-chain-on-deck-remix.mp3', artist: 'ITC Remix', gradient: 'linear-gradient(135deg, #834d9b 0%, #d04ed6 100%)' },
  { title: 'Uptime Heavy', file: '/music/itc-uptime-heavy.mp3', artist: 'ITC Heavy', gradient: 'linear-gradient(135deg, #4ca1af 0%, #c4e0e5 100%)' },
  { title: 'Lean on IT Remix 2', file: '/music/lean-on-it-remix-2.mp3', artist: 'ITC Remix', gradient: 'linear-gradient(135deg, #ee9ca7 0%, #ffdde1 100%)' },
  { title: 'Wrap It Up & Bake It ITC wITC', file: '/music/wrap-it-up-bake-it-itc-witc.mp3', artist: 'ITC Bake', gradient: 'linear-gradient(135deg, #42275a 0%, #734b6d 100%)' },
  { title: 'CEX to DEX (Trap Remix)', file: '/music/cex-to-dex-trap-remix.mp3', artist: 'ITC Trap', gradient: 'linear-gradient(135deg, #bdc3c7 0%, #2c3e50 100%)' },
  { title: 'I Will Lean on Interchained', file: '/music/i-will-lean-on-interchained.mp3', artist: 'ITC Lean', gradient: 'linear-gradient(135deg, #06beb6 0%, #48b1bf 100%)' },
  { title: 'CEX to DEX (wITC Anthem)', file: '/music/cex-to-dex-witc-anthem.mp3', artist: 'ITC Anthem', gradient: 'linear-gradient(135deg, #dd3e54 0%, #6be585 100%)' },
  { title: 'Exbitron Indoex wITC', file: '/music/exbitron-indoex-witc.mp3', artist: 'ITC Exchange', gradient: 'linear-gradient(135deg, #fc4a1a 0%, #f7b733 100%)' },
  { title: 'Champion ITC Lean on Chain Remix', file: '/music/champion-itc-lean-on-chain-remix.mp3', artist: 'ITC Champion', gradient: 'linear-gradient(135deg, #ff0099 0%, #493240 100%)' },
  { title: 'Lean on ITC Remix', file: '/music/lean-on-itc-remix.mp3', artist: 'ITC Remix', gradient: 'linear-gradient(135deg, #acb6e5 0%, #86fde8 100%)' },
  { title: 'CEX to DEX (Trap Remix 2)', file: '/music/cex-to-dex-trap-remix-2.mp3', artist: 'ITC Trap', gradient: 'linear-gradient(135deg, #536976 0%, #292e49 100%)' },
  { title: 'Uptime Heavy Nigerian Mix', file: '/music/itc-uptime-heavy-nigerian-mix.mp3', artist: 'ITC Lagos', gradient: 'linear-gradient(135deg, #b92b27 0%, #1565c0 100%)' },
  { title: 'CEX to DEX Rap', file: '/music/cex-to-dex-rap.mp3', artist: 'ITC Rap', gradient: 'linear-gradient(135deg, #e52d27 0%, #b31217 100%)' },
  { title: 'CEX to DEX EDM Remix', file: '/music/itc-cex-to-dex-edm-remix.mp3', artist: 'ITC EDM', gradient: 'linear-gradient(135deg, #6a3093 0%, #a044ff 100%)' },
  { title: 'ITC Finesse', file: '/music/itc-finesse.mp3', artist: 'ITC Finesse', gradient: 'linear-gradient(135deg, #d558c8 0%, #24d292 100%)' },
  { title: 'Lean on Chain Remix', file: '/music/lean-on-chain-remix.mp3', artist: 'ITC Remix', gradient: 'linear-gradient(135deg, #0f2027 0%, #203a43 100%)' },
  { title: 'ITC Finesse 2', file: '/music/itc-finesse-2.mp3', artist: 'ITC Finesse', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }
];

export default function PlaylistPage() {
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const vinylRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    setMounted(true);
    
    // Animate track cards on mount
    setTimeout(() => {
      gsap.fromTo(
        '.track-card',
        { opacity: 0, y: 20 },
        { 
          opacity: 1, 
          y: 0, 
          duration: 0.6,
          stagger: 0.05,
          ease: 'power2.out'
        }
      );
    }, 100);
  }, []);

  useEffect(() => {
    if (currentTrackIndex === null) return;

    // Stop and cleanup any existing audio before creating new one
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      audio.src = '';
      audio.load(); // Force unload
      audio.remove();
    }

    const audioElement = new Audio(TRACKS[currentTrackIndex].file);
    setAudio(audioElement);

    const handleTimeUpdate = () => setCurrentTime(audioElement.currentTime);
    const handleLoadedMetadata = () => setDuration(audioElement.duration);
    const handleEnded = () => handleNext();

    audioElement.addEventListener('timeupdate', handleTimeUpdate);
    audioElement.addEventListener('loadedmetadata', handleLoadedMetadata);
    audioElement.addEventListener('ended', handleEnded);

    return () => {
      // Remove all event listeners first
      audioElement.removeEventListener('timeupdate', handleTimeUpdate);
      audioElement.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audioElement.removeEventListener('ended', handleEnded);
      
      // Then clean up the audio element
      audioElement.pause();
      audioElement.currentTime = 0;
      audioElement.src = '';
      audioElement.load(); // Force unload
      audioElement.remove();
      setAudio(null);
    };
  }, [currentTrackIndex]);

  useEffect(() => {
    if (!audio) return;

    if (isPlaying) {
      // Handle autoplay blocking on mobile browsers
      audio.play().catch((error) => {
        console.error('Audio playback failed:', error);
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, audio]);

  const playTrack = (index: number) => {
    if (currentTrackIndex === index) {
      setIsPlaying(!isPlaying);
    } else {
      setCurrentTrackIndex(index);
      setIsPlaying(true);
    }
  };

  const handlePrevious = () => {
    if (currentTrackIndex === null) return;
    setCurrentTrackIndex((currentTrackIndex - 1 + TRACKS.length) % TRACKS.length);
  };

  const handleNext = () => {
    if (currentTrackIndex === null) return;
    setCurrentTrackIndex((currentTrackIndex + 1) % TRACKS.length);
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ background: 'var(--body-bg)' }}>
      <AnimatedPatternBackground />

      {/* Header */}
      <div className="relative z-10 pt-6 pb-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <Link 
              href="/hub"
              className="transition-all duration-200"
              style={{
                background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontWeight: '700',
                fontSize: '11px'
              }}
            >
              ← Back to Hub
            </Link>
          </div>

          {/* Page Title */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-3">
              <Music className="w-8 h-8 text-yellow-400" strokeWidth={2.5} />
              <h1 className="text-4xl font-bold text-white">
                ITC Radio
              </h1>
            </div>
            <p className="text-white/70 text-sm">
              {TRACKS.length} tracks • Interchained Sound Collection
            </p>
          </div>
        </div>
      </div>

      {/* Playlist - Responsive: List on Mobile, Grid on Desktop */}
      <div className="relative z-10 px-3 sm:px-6 pb-32">
        <div className="max-w-6xl mx-auto">
          {/* Mobile List View */}
          <div className="md:hidden space-y-1">
            {TRACKS.map((track, index) => (
              <div
                key={index}
                className="track-card cursor-pointer"
                onClick={() => playTrack(index)}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.5rem',
                    borderRadius: '8px',
                    background: currentTrackIndex === index 
                      ? 'rgba(251, 191, 36, 0.1)' 
                      : 'rgba(30, 41, 59, 0.3)',
                    border: currentTrackIndex === index
                      ? '1px solid rgba(251, 191, 36, 0.3)'
                      : '1px solid rgba(255, 255, 255, 0.05)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {/* Album Art */}
                  <div
                    style={{
                      position: 'relative',
                      width: '48px',
                      height: '48px',
                      flexShrink: 0,
                      borderRadius: '6px',
                      background: track.gradient,
                      overflow: 'hidden',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)'
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        opacity: 0.4
                      }}
                    >
                      <Music className="w-5 h-5 text-white" strokeWidth={2} />
                    </div>
                  </div>

                  {/* Track Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3
                      style={{
                        fontSize: '14px',
                        fontWeight: '600',
                        color: currentTrackIndex === index ? '#FBBF24' : 'white',
                        marginBottom: '0.15rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {track.title}
                    </h3>
                    <p
                      style={{
                        fontSize: '12px',
                        color: 'rgba(255, 255, 255, 0.6)',
                        fontWeight: '400',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {track.artist}
                    </p>
                  </div>

                  {/* Play Indicator */}
                  {currentTrackIndex === index && isPlaying ? (
                    <div style={{ flexShrink: 0 }}>
                      <Pause className="w-5 h-5 text-yellow-400" fill="currentColor" />
                    </div>
                  ) : currentTrackIndex === index ? (
                    <div style={{ flexShrink: 0 }}>
                      <Play className="w-5 h-5 text-yellow-400" fill="currentColor" />
                    </div>
                  ) : (
                    <div style={{ flexShrink: 0, opacity: 0.3 }}>
                      <Play className="w-5 h-5 text-white" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Grid View */}
          <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {TRACKS.map((track, index) => (
              <div
                key={index}
                className="track-card group cursor-pointer"
                onClick={() => playTrack(index)}
              >
                <div
                  style={{
                    padding: '1rem',
                    borderRadius: '12px',
                    backdropFilter: 'blur(30px)',
                    background: 'rgba(30, 41, 59, 0.6)',
                    border: '1.5px solid rgba(255, 255, 255, 0.1)',
                    boxShadow: currentTrackIndex === index && isPlaying
                      ? '0 8px 32px rgba(251, 191, 36, 0.3)'
                      : '0 4px 16px rgba(0, 0, 0, 0.3)',
                    transition: 'all 0.3s ease',
                    transform: currentTrackIndex === index ? 'scale(1.02)' : 'scale(1)'
                  }}
                >
                  {/* Album Art */}
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      paddingBottom: '100%',
                      borderRadius: '8px',
                      background: track.gradient,
                      marginBottom: '0.75rem',
                      overflow: 'hidden',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
                    }}
                  >
                    {/* Music Icon */}
                    <div
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        opacity: 0.35
                      }}
                    >
                      <Music 
                        className="w-16 h-16 text-white" 
                        strokeWidth={2}
                      />
                    </div>

                    {/* Play/Pause Overlay */}
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(0, 0, 0, 0.4)',
                        opacity: currentTrackIndex === index ? 1 : 0,
                        transition: 'opacity 0.3s ease'
                      }}
                      className="group-hover:opacity-100"
                    >
                      {currentTrackIndex === index && isPlaying ? (
                        <Pause className="w-12 h-12 text-white" fill="white" />
                      ) : (
                        <Play className="w-12 h-12 text-white" fill="white" />
                      )}
                    </div>
                  </div>

                  {/* Track Info */}
                  <div>
                    <h3
                      style={{
                        fontSize: '14px',
                        fontWeight: '700',
                        color: 'white',
                        marginBottom: '0.25rem',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        lineHeight: '1.3'
                      }}
                    >
                      {track.title}
                    </h3>
                    <p
                      style={{
                        fontSize: '12px',
                        color: 'rgba(255, 255, 255, 0.6)',
                        fontWeight: '500'
                      }}
                    >
                      {track.artist}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fixed Player Controls - Premium Styled */}
      {currentTrackIndex !== null && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 50,
            backdropFilter: 'blur(80px) saturate(180%)',
            background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.98) 0%, rgba(20, 28, 48, 0.99) 50%, rgba(10, 15, 30, 0.99) 100%)',
            borderTop: '1px solid rgba(251, 191, 36, 0.15)',
            boxShadow: '0 -20px 60px rgba(0, 0, 0, 0.6), 0 -1px 0 rgba(251, 191, 36, 0.1)',
            padding: '1.25rem 1rem'
          }}
        >
          <div className="max-w-7xl mx-auto">
            {/* Enhanced Progress Bar */}
            <div className="mb-4 group cursor-pointer">
              <div
                style={{
                  width: '100%',
                  height: '6px',
                  background: 'linear-gradient(90deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.08) 100%)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  position: 'relative',
                  boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.3)'
                }}
                className="group-hover:h-2 transition-all duration-200"
              >
                <div
                  style={{
                    width: `${(currentTime / duration) * 100}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #FBBF24 0%, #F59E0B 50%, #FBBF24 100%)',
                    boxShadow: '0 0 20px rgba(251, 191, 36, 0.6), 0 0 40px rgba(251, 191, 36, 0.3)',
                    transition: 'width 0.1s ease',
                    position: 'relative'
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '14px',
                      height: '14px',
                      background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                      borderRadius: '50%',
                      boxShadow: '0 0 10px rgba(251, 191, 36, 0.8), 0 2px 4px rgba(0, 0, 0, 0.3)',
                      opacity: 0
                    }}
                    className="group-hover:opacity-100 transition-opacity"
                  />
                </div>
              </div>
              <div className="flex justify-between text-xs font-semibold mt-2" style={{ color: 'rgba(251, 191, 36, 0.8)' }}>
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Premium Controls Layout */}
            <div className="flex items-center justify-between gap-6">
              {/* Track Info with Animated Album Art */}
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '12px',
                    background: TRACKS[currentTrackIndex].gradient,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.1)',
                    flexShrink: 0
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0%, transparent 50%, rgba(0, 0, 0, 0.2) 100%)'
                    }}
                  />
                  <Music className="w-8 h-8 text-white/90" strokeWidth={2.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-base font-bold text-white truncate" style={{ textShadow: '0 2px 8px rgba(0, 0, 0, 0.5)' }}>
                    {TRACKS[currentTrackIndex].title}
                  </h4>
                  <p className="text-sm truncate" style={{ color: 'rgba(251, 191, 36, 0.7)' }}>
                    {TRACKS[currentTrackIndex].artist}
                  </p>
                </div>
              </div>

              {/* Premium Playback Controls */}
              <div className="flex items-center gap-3">
                <button
                  onClick={handlePrevious}
                  style={{
                    padding: '0.625rem',
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(10px)',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
                  }}
                  className="hover:bg-white/10 hover:scale-110 hover:shadow-lg active:scale-95"
                >
                  <SkipBack className="w-5 h-5 text-white" fill="white" />
                </button>
                
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  style={{
                    padding: '1rem',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                    border: '2px solid rgba(251, 191, 36, 0.3)',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 0 30px rgba(251, 191, 36, 0.5), 0 8px 24px rgba(0, 0, 0, 0.4)'
                  }}
                  className="hover:scale-110 hover:shadow-2xl active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 text-black" fill="black" strokeWidth={3} />
                  ) : (
                    <Play className="w-7 h-7 text-black" fill="black" strokeWidth={3} style={{ marginLeft: '2px' }} />
                  )}
                </button>
                
                <button
                  onClick={handleNext}
                  style={{
                    padding: '0.625rem',
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(10px)',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
                  }}
                  className="hover:bg-white/10 hover:scale-110 hover:shadow-lg active:scale-95"
                >
                  <SkipForward className="w-5 h-5 text-white" fill="white" />
                </button>
              </div>

              {/* Volume Indicator with Glow */}
              <div className="hidden md:flex items-center gap-3 flex-1 justify-end">
                <div
                  style={{
                    padding: '0.5rem',
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)'
                  }}
                >
                  <Volume2 className="w-5 h-5" style={{ color: 'rgba(251, 191, 36, 0.6)' }} />
                </div>
                <div
                  style={{
                    width: '80px',
                    height: '4px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '2px',
                    position: 'relative'
                  }}
                >
                  <div
                    style={{
                      width: '70%',
                      height: '100%',
                      background: 'linear-gradient(90deg, #FBBF24 0%, #F59E0B 100%)',
                      borderRadius: '2px',
                      boxShadow: '0 0 8px rgba(251, 191, 36, 0.5)'
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Spinning Animation Keyframes */}
      <style jsx>{`
        @keyframes spin {
          from {
            transform: translate(-50%, -50%) rotate(0deg);
          }
          to {
            transform: translate(-50%, -50%) rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}
