// App.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
// Fix: Removed ApiKeyBanner import as per guidelines.
import { ControlPanel } from './components/ControlPanel';
import { OutputDisplay } from './components/OutputDisplay';
import { localizeText, generateEducationalContent } from './services/geminiService';
import { Result } from './types';

// Web Speech API interfaces for TypeScript
interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    start(): void;
    stop(): void;
    onresult: (event: SpeechRecognitionEvent) => void;
    onerror: (event: SpeechRecognitionErrorEvent) => void;
    onend: () => void;
}

interface SpeechRecognitionEvent extends Event {
    results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
    [index: number]: SpeechRecognitionResult;
    length: number;
}

interface SpeechRecognitionResult {
    isFinal: boolean;
    [index: number]: SpeechRecognitionAlternative;
    length: number;
}

interface SpeechRecognitionAlternative {
    transcript: string;
    confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
    error: string;
}

declare global {
    interface Window {
        SpeechRecognition: new () => SpeechRecognition;
        webkitSpeechRecognition: new () => SpeechRecognition;
    }
}


const App: React.FC = () => {
    const [theme, setTheme] = useState<'light' | 'dark'>('dark');
    const [result, setResult] = useState<Result>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [error, setError] = useState<string | null>(null);

    // Speech synthesis state
    const [playbackState, setPlaybackState] = useState<'idle' | 'playing' | 'paused'>('idle');
    const [spokenText, setSpokenText] = useState('');
    const [currentWordIndex, setCurrentWordIndex] = useState(-1);
    const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

    useEffect(() => {
        const storedTheme = localStorage.getItem('theme');
        if (storedTheme === 'dark' || storedTheme === 'light') {
            setTheme(storedTheme);
        } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
            setTheme('dark');
        } else {
            setTheme('light');
        }
    }, []);

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [theme]);

    const toggleTheme = () => {
        setTheme(theme === 'light' ? 'dark' : 'light');
    };
    
    const cleanupSpeech = () => {
        if (speechSynthesis.speaking) {
            speechSynthesis.cancel();
        }
        setPlaybackState('idle');
        setCurrentWordIndex(-1);
        utteranceRef.current = null;
    }

    const handleLocalize = useCallback(async (sourceText: string, targetLanguage: string) => {
        if (!sourceText) return;
        setIsLoading(true);
        setLoadingMessage('Translating...');
        setError(null);
        setResult(null);
        cleanupSpeech();

        try {
            const translation = await localizeText(sourceText, targetLanguage);
            setResult(translation);
        } catch (e) {
            if (e instanceof Error) {
                setError(`An error occurred: ${e.message}`);
            } else {
                setError('An unknown error occurred.');
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleGenerateContent = useCallback(async (sourceText: string, targetLanguage: string) => {
        if (!sourceText) return;
        setIsLoading(true);
        setLoadingMessage('Generating content...');
        setError(null);
        setResult(null);
        cleanupSpeech();

        try {
            const content = await generateEducationalContent(sourceText, targetLanguage);
            setResult(content);
        } catch (e) {
            if (e instanceof Error) {
                setError(`An error occurred: ${e.message}`);
            } else {
                setError('An unknown error occurred.');
            }
        } finally {
            setIsLoading(false);
        }
    }, []);
    
    // Reset output when loading a new file/video
    const handleNewInput = () => {
        setResult(null);
        setError(null);
        cleanupSpeech();
    }
    
    // --- Speech Synthesis Handlers ---
    const handlePlay = (text: string, lang: string) => {
        setSpokenText(text);
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.onboundary = (event) => {
            const words = text.split(/\s+/);
            let charIndex = event.charIndex;
            let wordIndex = -1;
            for (let i = 0; i < words.length; i++) {
                if (charIndex < words[i].length) {
                    wordIndex = i;
                    break;
                }
                charIndex -= (words[i].length + 1);
            }
            setCurrentWordIndex(wordIndex);
        };
        utterance.onend = () => {
           setPlaybackState('idle');
           setCurrentWordIndex(-1);
           utteranceRef.current = null;
        };
        utteranceRef.current = utterance;
        speechSynthesis.speak(utterance);
        setPlaybackState('playing');
    };

    const handlePause = () => {
        speechSynthesis.pause();
        setPlaybackState('paused');
    };

    const handleResume = () => {
        speechSynthesis.resume();
        setPlaybackState('playing');
    };

    const handleStop = () => {
        cleanupSpeech();
    };

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans">
            <Header theme={theme} toggleTheme={toggleTheme} />
            <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
                {/* Fix: Removed ApiKeyBanner component as per guidelines. */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                    <ControlPanel
                        onLocalize={handleLocalize}
                        onGenerateContent={handleGenerateContent}
                        isLoading={isLoading}
                        onNewInput={handleNewInput}
                    />
                    <OutputDisplay
                        result={result}
                        isLoading={isLoading}
                        loadingMessage={loadingMessage}
                        error={error}
                        playbackState={playbackState}
                        spokenText={spokenText}
                        currentWordIndex={currentWordIndex}
                        onPlay={handlePlay}
                        onPause={handlePause}
                        onResume={handleResume}
                        onStop={handleStop}
                    />
                </div>
            </main>
        </div>
    );
};

export default App;
