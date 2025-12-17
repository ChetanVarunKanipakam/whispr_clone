// src/App.tsx (FINAL VERSION)
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { useVoiceInput } from './hooks/useVoiceInput';
import { Mic, Square, ArrowRight, Loader, AlertTriangle } from 'lucide-react';

function App() {
  const { text, isListening, status, error, setText, toggleRecording } = useVoiceInput();

  // 2. Insert Logic (Calls Rust Command)
  const handleInsert = async (): Promise<void> => {
    if (!text) return;

    try {
      // 1. Minimize Window
      await getCurrentWindow().minimize();

      // 2. Invoke Rust Command (type_text is in src-tauri/src/main.rs)
      await invoke('type_text', { text });
      
      // 3. Clear the text after successful insertion
      setTimeout(() => setText(''), 100); 

    } catch (error: any) {
        // Handle Tauri/Rust insertion error
        console.error('Tauri/Rust Insertion Failed:', error);
        alert(`Insertion Failed. Check Console. Error: ${error.message}`);
    }
  };

  const getButtonIcon = () => {
    if (status === 'CONNECTING' || status === 'PROCESSING') return <Loader className="spinner" size={30} />;
    if (isListening) return <Square size={30} />;
    if (status === 'ERROR') return <AlertTriangle size={30} />;
    return <Mic size={30} />;
  }

  const getButtonClass = () => {
      if (isListening) return 'mic-button active';
      if (status === 'ERROR') return 'mic-button error';
      if (status === 'CONNECTING' || status === 'PROCESSING') return 'mic-button processing';
      return 'mic-button';
  }

  return (
    <div className="container">
      <h2>Wispr Flow Clone</h2>
      
      {/* Error Display */}
      {error && <div className="error-bar"><AlertTriangle size={18} />{error}</div>}

      {/* Status Bar */}
      <div className="status-bar">Status: {status}</div>

      {/* Text Display Area */}
      <div className="transcription-box">
        {text || <span className="placeholder">
            {isListening ? 'Speak now...' : 'Click the MIC to start voice input.'}
        </span>}
      </div>

      <div className="button-group">
        {/* Toggle Button */}
        <button
          className={getButtonClass()}
          onClick={toggleRecording} 
          disabled={status === 'CONNECTING' || status === 'PROCESSING'}
        >
          {getButtonIcon()}
        </button>

        {/* Insert Button */}
        <button
          className="insert-button"
          onClick={handleInsert}
          disabled={!text || isListening}
        >
          <ArrowRight size={20} style={{marginRight: '8px'}} /> Insert Text
        </button>
      </div>
    </div>
  );
}

// Final CSS (Added styles for feedback)
const styles = `
  .container {
    height: 100vh; display: flex; flex-direction: column; 
    align-items: center; justify-content: flex-start; background-color: #222; color: white;
    font-family: sans-serif; padding: 20px; box-sizing: border-box;
  }
  .status-bar { font-size: 0.8rem; color: #888; margin-bottom: 10px; }
  .error-bar {
      width: 90%; max-width: 600px; padding: 10px; margin-bottom: 15px;
      background-color: #550000; color: #ffcccc; border-radius: 5px;
      display: flex; align-items: center; gap: 8px; font-size: 0.9rem;
  }
  .transcription-box {
    width: 90%; max-width: 600px; height: 180px; background-color: #333; 
    border-radius: 10px; padding: 15px; margin-bottom: 20px; overflow-y: auto; 
    white-space: pre-wrap; font-size: 1.1rem; flex-grow: 1;
  }
  .placeholder { color: #777; font-style: italic; }
  .button-group { display: flex; gap: 20px; align-items: center; }
  .mic-button {
    width: 60px; height: 60px; border-radius: 50%; border: none;
    background-color: #4488ff; color: white; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: background-color 0.2s, transform 0.2s;
  }
  .mic-button.active { background-color: #ff4444; transform: scale(1.1); }
  .mic-button.error { background-color: #ff0000; }
  .mic-button.processing { background-color: #ffa500; }
  .mic-button:disabled { background-color: #555; cursor: not-allowed; }
  .insert-button {
    padding: 10px 20px; border-radius: 8px; border: none;
    background-color: #00cc66; color: white; cursor: pointer;
    display: flex; align-items: center;
  }
  .insert-button:disabled { background-color: #555; cursor: not-allowed; }
  .spinner { animation: spin 1s linear infinite; }
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
`;
const styleSheet = document.createElement("style");
styleSheet.innerText = styles;
document.head.appendChild(styleSheet);

export default App;