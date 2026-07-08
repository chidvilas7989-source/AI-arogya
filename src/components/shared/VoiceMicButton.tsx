/**
 * VoiceMicButton.tsx
 * ─────────────────────────────────────────────────────────────────────────────
 * A compact, premium mic button that:
 *   1. Shows example voice commands on first click (before listening starts)
 *   2. Starts speech recognition on second click (or after clicking "Start Now")
 *   3. Shows animated wave bars while listening
 *   4. Parses results using onParse, displaying a modal overlay with
 *      Yes (Confirm), Update (Edit transcript and re-parse), and Cancel options.
 */

import React, { useState, useEffect } from 'react';
import { Mic, MicOff, X, ChevronRight, AlertCircle, Sparkles, Check, Edit2, Play } from 'lucide-react';
import { useSpeechToText } from '../../hooks/useSpeechToText';

interface Props {
  lang?: string;
  examples: string[];                 // Example phrases to show on first click
  onTranscript?: (text: string) => void; // Legacy callback
  onParse?: (text: string) => { explanation: string; actionData: any } | null; // Parser callback
  onConfirmAction?: (actionData: any) => Promise<void> | void; // Conformed callback
  label?: string;                     // Button label, default "Voice Entry"
  compact?: boolean;                  // If true, icon-only button
}

const VoiceMicButton: React.FC<Props> = ({
  lang = 'en-IN',
  examples,
  onTranscript,
  onParse,
  onConfirmAction,
  label = 'Voice Entry',
  compact = false,
}) => {
  const [showPanel, setShowPanel] = useState(false);
  const [lastTranscript, setLastTranscript] = useState('');
  
  // Interactive Confirmation dialog states
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [dialogTranscript, setDialogTranscript] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [parsedResult, setParsedResult] = useState<{ explanation: string; actionData: any } | null>(null);

  // Parse transcript on dialog show or transcript edit
  useEffect(() => {
    if (!onParse || !dialogTranscript) {
      setParsedResult(null);
      return;
    }
    const result = onParse(dialogTranscript);
    setParsedResult(result);
  }, [dialogTranscript, onParse]);

  const handleResult = (text: string) => {
    setLastTranscript(text);
    setShowPanel(false);

    if (onParse && onConfirmAction) {
      setDialogTranscript(text);
      setIsEditing(false);
      setShowConfirmDialog(true);
    } else if (onTranscript) {
      onTranscript(text);
    }
  };

  const { isListening, startListening, stopListening, isSupported } =
    useSpeechToText({ lang, onResult: handleResult });

  const handleMicClick = () => {
    if (isListening) {
      stopListening();
      return;
    }
    setShowPanel(v => !v);
  };

  const handleStartListening = () => {
    setShowPanel(false);
    startListening();
  };

  const handleYesConfirm = async () => {
    if (!parsedResult || !onConfirmAction) return;
    try {
      await onConfirmAction(parsedResult.actionData);
      setShowConfirmDialog(false);
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end' }}>
      
      {/* Trigger Button */}
      <button
        type="button"
        onClick={handleMicClick}
        className={`btn ${isListening ? 'btn-danger' : 'btn-secondary'}`}
        style={{
          display: 'flex', alignItems: 'center', gap: 7,
          padding: compact ? '8px 10px' : '9px 14px',
          fontSize: '0.85rem', fontWeight: 600,
          background: isListening
            ? 'var(--danger)'
            : showPanel
            ? 'var(--teal-light)'
            : undefined,
          color: isListening ? '#fff' : showPanel ? 'var(--teal-dark)' : undefined,
          border: isListening ? 'none' : showPanel ? '1.5px solid var(--teal)' : undefined,
          boxShadow: isListening ? '0 0 0 4px rgba(239,68,68,0.18)' : undefined,
          transition: 'all 0.2s ease',
          position: 'relative',
        }}
        title={isListening ? 'Stop listening' : 'Voice input'}
      >
        {isListening ? <MicOff size={16} /> : <Mic size={16} />}
        {!compact && (isListening ? 'Stop' : label)}

        {/* Pulse ring when listening */}
        {isListening && (
          <span style={{
            position: 'absolute', inset: -3,
            borderRadius: 9999,
            border: '2px solid var(--danger)',
            animation: 'pulse-ring 1.2s ease-out infinite',
            pointerEvents: 'none',
          }} />
        )}
      </button>

      {/* Listening wave indicator */}
      {isListening && (
        <div style={{
          display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
          gap: 3, height: 20, marginTop: 6,
        }}>
          {[0.0, 0.12, 0.06, 0.20, 0.08, 0.15, 0.04].map((delay, i) => (
            <span key={i} className="wave-bar" style={{ animationDelay: `${delay}s`, height: 5 }} />
          ))}
          <span style={{ fontSize: '0.7rem', color: 'var(--danger)', fontWeight: 600, marginLeft: 6 }}>
            Listening…
          </span>
        </div>
      )}

      {/* Examples Panel */}
      {showPanel && !isListening && (
        <div style={{
          position: 'absolute',
          top: '100%',
          right: 0,
          marginTop: 10,
          width: 310,
          background: 'var(--white)',
          border: '1.5px solid var(--teal)',
          borderRadius: 14,
          boxShadow: '0 12px 40px rgba(0,0,0,0.14)',
          zIndex: 999,
          overflow: 'hidden',
        }}>
          {/* Header */}
          <div style={{
            background: 'linear-gradient(135deg, var(--navy) 0%, var(--teal) 100%)',
            padding: '12px 16px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff' }}>
              <Sparkles size={15} />
              <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>Voice Commands</span>
            </div>
            <button
              type="button"
              onClick={() => setShowPanel(false)}
              style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', padding: 2 }}
            >
              <X size={15} />
            </button>
          </div>

          {/* Example phrases */}
          <div style={{ padding: '12px 16px 8px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 10, letterSpacing: 0.5 }}>
              Examples based on active page:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {examples.map((ex, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 8,
                  background: 'var(--bg-page)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '8px 12px',
                  fontSize: '0.8rem',
                  color: 'var(--text-primary)',
                }}>
                  <span style={{
                    background: 'var(--teal-light)',
                    color: 'var(--teal-dark)',
                    borderRadius: 4, padding: '1px 6px',
                    fontSize: '0.65rem', fontWeight: 800,
                    flexShrink: 0, marginTop: 1,
                  }}>
                    {i + 1}
                  </span>
                  <span style={{ fontStyle: 'italic', lineHeight: 1.4 }}>"{ex}"</span>
                </div>
              ))}
            </div>
          </div>

          {/* Not supported warning */}
          {!isSupported && (
            <div style={{ margin: '0 16px 12px' }}>
              <div className="alert-banner alert-warning" style={{ fontSize: '0.78rem', padding: '8px 12px' }}>
                <AlertCircle size={13} style={{ flexShrink: 0 }} />
                <span>Use Chrome or Edge for voice input.</span>
              </div>
            </div>
          )}

          {/* Start button */}
          <div style={{ padding: '0 16px 14px' }}>
            <button
              type="button"
              onClick={handleStartListening}
              disabled={!isSupported}
              className="btn btn-primary"
              style={{ width: '100%', padding: '10px', fontSize: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              <Mic size={16} />
              Start Listening
              <ChevronRight size={15} />
            </button>
          </div>

          {/* Last transcript */}
          {lastTranscript && (
            <div style={{ margin: '0 16px 14px', background: 'var(--teal-light)', borderRadius: 8, padding: '8px 12px', fontSize: '0.78rem', color: 'var(--teal-dark)' }}>
              <span style={{ fontWeight: 700 }}>Last heard: </span>"{lastTranscript}"
            </div>
          )}
        </div>
      )}

      {/* Confirmation Dialog Overlay */}
      {showConfirmDialog && (
        <div style={{
          position: 'fixed', inset: 0,
          backgroundColor: 'rgba(15,45,107,0.4)',
          zIndex: 1050,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 20
        }}>
          <div className="card fade-in" style={{
            width: '100%', maxWidth: 460,
            padding: 24, display: 'flex', flexDirection: 'column', gap: 16,
            boxShadow: '0 20px 50px rgba(15,45,107,0.3)',
            border: '1.5px solid var(--teal)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
              <Sparkles size={20} color="var(--teal)" />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--navy)', margin: 0 }}>
                Confirm Voice Action
              </h3>
            </div>

            {/* Transcript Area */}
            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label className="input-label" style={{ margin: 0 }}>Recorded Instruction</label>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.72rem', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    <Edit2 size={11} /> Update Text
                  </button>
                )}
              </div>

              {isEditing ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <textarea
                    rows={2}
                    className="input"
                    value={dialogTranscript}
                    onChange={e => setDialogTranscript(e.target.value)}
                    style={{ fontSize: '0.85rem', lineHeight: 1.4, padding: 10 }}
                  />
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="btn btn-primary btn-sm"
                    style={{ alignSelf: 'flex-end', fontSize: '0.75rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    <Check size={12} /> Save & Re-parse
                  </button>
                </div>
              ) : (
                <div style={{
                  padding: '12px 14px', background: 'var(--bg-page)',
                  border: '1px solid var(--border)', borderRadius: 10,
                  fontSize: '0.9rem', fontStyle: 'italic', color: 'var(--navy)',
                  lineHeight: 1.4
                }}>
                  "{dialogTranscript}"
                </div>
              )}
            </div>

            {/* Action Explanation Area */}
            <div className="input-group">
              <label className="input-label">System Action Plan</label>
              {parsedResult ? (
                <div style={{
                  padding: '12px 14px', background: 'var(--teal-light)',
                  border: '1px solid var(--teal-mid)', borderRadius: 10,
                  fontSize: '0.85rem', color: 'var(--teal-dark)', fontWeight: 600,
                  lineHeight: 1.4
                }}>
                  ✨ {parsedResult.explanation}
                </div>
              ) : (
                <div style={{
                  padding: '12px 14px', background: 'var(--danger-light)',
                  border: '1px solid var(--danger-light)', borderRadius: 10,
                  fontSize: '0.82rem', color: 'var(--danger)',
                  display: 'flex', alignItems: 'flex-start', gap: 8,
                  lineHeight: 1.4
                }}>
                  <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>Could not parse instruction. Click "Update Text" to manually edit your command, or cancel and speak again.</span>
                </div>
              )}
            </div>

            {/* Decision Buttons */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowConfirmDialog(false)}
                style={{ padding: '9px 16px', fontSize: '0.85rem' }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-success"
                onClick={handleYesConfirm}
                disabled={!parsedResult}
                style={{ padding: '9px 20px', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Check size={14} /> Yes, Confirm Action
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Backdrop to close examples panel */}
      {showPanel && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 998 }}
          onClick={() => setShowPanel(false)}
        />
      )}
    </div>
  );
};

export default VoiceMicButton;
