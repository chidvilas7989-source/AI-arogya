import { useState, useEffect, useRef } from 'react';

interface UseSpeechToTextOptions {
  lang: string;
  onResult: (text: string) => void;
}

export const useSpeechToText = ({ lang, onResult }: UseSpeechToTextOptions) => {
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [supported, setSupported] = useState(true);

  // Prevent stale closure updates by saving callback in a mutable ref
  const callbackRef = useRef(onResult);
  useEffect(() => {
    callbackRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        
        // Map standard 2-letter codes to corresponding Indian regional locales
        let speechLang = lang;
        if (lang === 'en') speechLang = 'en-IN';
        else if (lang === 'hi') speechLang = 'hi-IN';
        else if (lang === 'te') speechLang = 'te-IN';
        rec.lang = speechLang;

        rec.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          callbackRef.current(transcript);
        };

        rec.onerror = (err: any) => {
          console.warn('Speech recognition interface error:', err);
          setIsListening(false);
        };

        rec.onend = () => setIsListening(false);
        setRecognition(rec);
      } catch (e) {
        console.error('Failed to create SpeechRecognition instance', e);
        setSupported(false);
      }
    } else {
      setSupported(false);
    }
  }, [lang]);

  const startListening = () => {
    if (recognition) {
      try {
        setIsListening(true);
        recognition.start();
      } catch (e) {
        console.error('Error starting recognition:', e);
        setIsListening(false);
      }
    } else {
      alert('Speech recognition is not supported in this browser. Please check permissions or try Google Chrome.');
    }
  };

  const stopListening = () => {
    if (recognition) {
      try {
        recognition.stop();
      } catch (e) {
        console.error('Error stopping recognition:', e);
      } finally {
        setIsListening(false);
      }
    }
  };

  return { isListening, startListening, stopListening, isSupported: supported };
};
