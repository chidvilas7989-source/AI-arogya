import React from 'react';
import { Mic, MicOff, AlertCircle } from 'lucide-react';
import { useSpeechToText } from '../../hooks/useSpeechToText';

interface Props {
  lang: string;
  onTranscript: (text: string) => void;
  placeholder?: string;
}

const VoiceInputToggle: React.FC<Props> = ({ lang, onTranscript, placeholder }) => {
  const { isListening, startListening, stopListening, isSupported } =
    useSpeechToText({ lang, onResult: onTranscript });

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
      padding: '20px 16px',
      background: isListening ? 'var(--teal-light)' : 'var(--bg-page)',
      border: `2px dashed ${isListening ? 'var(--teal)' : 'var(--border-dark)'}`,
      borderRadius: 'var(--radius-lg)', transition: 'all 0.25s ease',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>

        {/* Mic button */}
        <button
          type="button"
          onClick={isListening ? stopListening : startListening}
          disabled={!isSupported}
          style={{
            width: 60, height: 60, borderRadius: '50%', border: 'none',
            background: isListening ? 'var(--danger)' : 'var(--teal)',
            color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: isSupported ? 'pointer' : 'not-allowed',
            boxShadow: isListening
              ? '0 0 0 8px rgba(239,68,68,0.12)'
              : '0 2px 8px rgba(0,168,150,0.3)',
            transition: 'all 0.25s ease',
          }}
          title={isListening ? 'Stop' : 'Start voice entry'}
        >
          {isListening ? <MicOff size={26} /> : <Mic size={26} />}
        </button>

        {/* Wave bars when active */}
        {isListening && (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 28 }}>
            {[0.1, 0.35, 0.2, 0.45, 0.15, 0.3, 0.1].map((delay, i) => (
              <span key={i} className="wave-bar" style={{
                animationDelay: `${delay}s`,
                height: 6,
              }} />
            ))}
          </div>
        )}
      </div>

      <p style={{
        fontSize: '0.82rem', color: isListening ? 'var(--teal-dark)' : 'var(--text-muted)',
        textAlign: 'center', margin: 0, fontWeight: isListening ? 600 : 400,
      }}>
        {isListening
          ? '🎙 Listening… Speak your command'
          : (placeholder ?? 'Tap the microphone to log stock by voice')}
      </p>

      {!isSupported && (
        <div className="alert-banner alert-warning" style={{ width: '100%' }}>
          <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>Speech recognition not supported. Use Chrome or Edge.</span>
        </div>
      )}
    </div>
  );
};

export default VoiceInputToggle;
