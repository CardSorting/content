import { useState, useRef, useEffect } from 'react';

export function VideoPlayer({ src, poster, canAccess = true, onTimeUpdate }) {
    const videoRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !canAccess) return;

        const updateTime = () => {
            setCurrentTime(video.currentTime);
            onTimeUpdate?.(video.currentTime);
        };

        const updateDuration = () => setDuration(video.duration);
        
        video.addEventListener('timeupdate', updateTime);
        video.addEventListener('loadedmetadata', updateDuration);
        
        return () => {
            video.removeEventListener('timeupdate', updateTime);
            video.removeEventListener('loadedmetadata', updateDuration);
        };
    }, [canAccess, onTimeUpdate]);

    const togglePlay = () => {
        const video = videoRef.current;
        if (isPlaying) {
            video.pause();
        } else {
            video.play();
        }
        setIsPlaying(!isPlaying);
    };

    const handleSeek = (e) => {
        const video = videoRef.current;
        const rect = e.currentTarget.getBoundingClientRect();
        const pos = (e.clientX - rect.left) / rect.width;
        video.currentTime = pos * duration;
    };

    const handleVolumeChange = (e) => {
        const newVolume = e.target.value;
        setVolume(newVolume);
        videoRef.current.volume = newVolume;
    };

    const formatTime = (time) => {
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    if (!canAccess) {
        return (
            <div className="relative bg-black aspect-video rounded-lg flex items-center justify-center">
                <div className="text-center text-white">
                    <div className="text-4xl mb-2">🔒</div>
                    <p>Purchase content to watch this video</p>
                </div>
                {poster && (
                    <img 
                        src={poster} 
                        alt="Video thumbnail"
                        className="absolute inset-0 w-full h-full object-cover opacity-30 rounded-lg"
                    />
                )}
            </div>
        );
    }

    return (
        <div className="relative bg-black rounded-lg overflow-hidden">
            <video
                ref={videoRef}
                src={src}
                poster={poster}
                className="w-full aspect-video"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
            />
            
            {/* Custom Controls */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                <div className="flex items-center space-x-4 text-white">
                    <button onClick={togglePlay} className="text-2xl">
                        {isPlaying ? '⏸️' : '▶️'}
                    </button>
                    
                    <div className="flex-1">
                        <div 
                            className="bg-gray-600 h-2 rounded-full cursor-pointer"
                            onClick={handleSeek}
                        >
                            <div 
                                className="bg-indigo-500 h-2 rounded-full"
                                style={{ width: `${(currentTime / duration) * 100}%` }}
                            />
                        </div>
                    </div>
                    
                    <div className="text-sm">
                        {formatTime(currentTime)} / {formatTime(duration)}
                    </div>
                    
                    <div className="flex items-center space-x-2">
                        <span className="text-xl">🔊</span>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={volume}
                            onChange={handleVolumeChange}
                            className="w-20"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

export function AudioPlayer({ src, canAccess = true, title, onTimeUpdate }) {
    const audioRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio || !canAccess) return;

        const updateTime = () => {
            setCurrentTime(audio.currentTime);
            onTimeUpdate?.(audio.currentTime);
        };

        const updateDuration = () => setDuration(audio.duration);
        
        audio.addEventListener('timeupdate', updateTime);
        audio.addEventListener('loadedmetadata', updateDuration);
        
        return () => {
            audio.removeEventListener('timeupdate', updateTime);
            audio.removeEventListener('loadedmetadata', updateDuration);
        };
    }, [canAccess, onTimeUpdate]);

    const togglePlay = () => {
        const audio = audioRef.current;
        if (isPlaying) {
            audio.pause();
        } else {
            audio.play();
        }
        setIsPlaying(!isPlaying);
    };

    const handleSeek = (e) => {
        const audio = audioRef.current;
        const rect = e.currentTarget.getBoundingClientRect();
        const pos = (e.clientX - rect.left) / rect.width;
        audio.currentTime = pos * duration;
    };

    const formatTime = (time) => {
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    if (!canAccess) {
        return (
            <div className="bg-gray-100 p-8 rounded-lg text-center">
                <div className="text-4xl mb-2">🔒</div>
                <p className="text-gray-600">Purchase content to listen to this audio</p>
            </div>
        );
    }

    return (
        <div className="bg-white border rounded-lg p-6 shadow-sm">
            <audio ref={audioRef} src={src} />
            
            <div className="flex items-center space-x-4">
                <button 
                    onClick={togglePlay}
                    className="bg-indigo-600 text-white p-3 rounded-full hover:bg-indigo-700"
                >
                    {isPlaying ? '⏸️' : '▶️'}
                </button>
                
                <div className="flex-1">
                    {title && (
                        <div className="font-medium text-gray-900 mb-2">{title}</div>
                    )}
                    
                    <div className="flex items-center space-x-3">
                        <span className="text-sm text-gray-500 w-12">
                            {formatTime(currentTime)}
                        </span>
                        
                        <div 
                            className="flex-1 bg-gray-200 h-2 rounded-full cursor-pointer"
                            onClick={handleSeek}
                        >
                            <div 
                                className="bg-indigo-500 h-2 rounded-full transition-all"
                                style={{ width: `${(currentTime / duration) * 100}%` }}
                            />
                        </div>
                        
                        <span className="text-sm text-gray-500 w-12">
                            {formatTime(duration)}
                        </span>
                    </div>
                </div>
                
                <div className="flex items-center space-x-2">
                    <span>🔊</span>
                    <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={volume}
                        onChange={(e) => {
                            setVolume(e.target.value);
                            audioRef.current.volume = e.target.value;
                        }}
                        className="w-20"
                    />
                </div>
            </div>
        </div>
    );
}