# Wispr Clone: Tauri + Deepgram Voice-to-Text Desktop App

A practical implementation of a cross-platform, AI-powered Push-to-Talk (PTT) desktop application, cloning the core functionality of Wispr Flow.

## 🎯 Project Goal

The primary goal was to demonstrate proficiency in integrating a real-time AI service (Deepgram) into a performant native desktop shell (Tauri), focusing on a seamless user workflow from voice input to system-level text insertion.

## 🛠️ Technical Stack

| Component | Technology | Role |
| :--- | :--- | :--- |
| **Desktop Shell** | **Tauri (v2)** | Provides cross-platform native capabilities (Windows, macOS, Linux). Used for window control and system-level operations. |
| **Frontend UI** | **React + TypeScript** | Manages the UI, application state, and audio capture logic. |
| **Transcription** | **Deepgram Live API** | Provides state-of-the-art, low-latency, real-time speech-to-text transcription via WebSocket. |
| **Audio Capture** | **Web Audio API (PCM)** | Bypasses standard browser codecs to stream raw 16-bit PCM audio, ensuring maximum reliability with Deepgram. |
| **System Insertion**| **Rust (`enigo`)** | Handles OS-level text insertion via character-by-character typing, resolving cross-platform copy/paste reliability issues. |

## ✨ Core Features Implemented

1.  **Click-to-Toggle PTT:** Single click to start recording, single click to stop.
2.  **Real-Time Transcription:** Streams raw audio to Deepgram, updating the transcript in real-time.
3.  **Visual Feedback:** Clear status indicators (`IDLE`, `CONNECTING`, `LISTENING`, `ERROR`) and visual changes on the MIC button.
4.  **Robust Error Handling:** Catches and displays common errors (Microphone Denial, API failures).
5.  **Native Text Insertion:** Inserts the full transcribed text into the currently active application (e.g., Notepad, Word) via a synchronized Rust command.
6.  **Asks Permission for the first time:** When the desktop application is first launched it asks for audio permission.
## 🧱 Architectural Decisions

### 1. Separation of Concerns (Frontend vs. Backend)

*   **Frontend (React/TypeScript):** Dedicated to user experience. It handles **audio capture** (`getUserMedia`/`AudioContext`), **state management** (`useState`), and **Deepgram WebSocket connection**.
*   **Backend (Rust):** Dedicated to **native system interactions**. It provides the `type_text` command to execute actions outside the browser sandbox.

### 2. Audio Strategy (PCM over MediaRecorder)

*   **Decision:** Use the **Web Audio API (`AudioContext`, `ScriptProcessorNode`)** to capture and encode audio.
*   **Reasoning:** Standard browser `MediaRecorder` often produces variable audio formats (e.g., `audio/webm; codecs=opus`) that Deepgram, while supporting, can sometimes struggle to decode in real-time within a WebView2 environment. **Sending raw, uncompressed 16-bit PCM audio is the most reliable method for low-latency STT.**

### 3. Text Insertion Strategy (Typing over Clipboard)

*   **Decision:** Use the Rust `enigo` crate for **character-by-character key simulation** with a small delay (5ms) per character.
*   **Reasoning:** While the clipboard (Copy/Paste) is faster, the `clipboard` crate and the `enigo` virtual key codes (`Key::Control`, `Key::Layout('v')`) introduced severe compatibility issues with the specific versions of the libraries available for this environment. The character-by-character method proved to be the most **stable and guaranteed** way to insert the full text.

## 🚀 Setup Instructions

### Prerequisites

1.  **Rust:** Must be installed via `rustup`.
2.  **Node.js:** (v18+)

### Installation

1.  **Clone the Repository:**
    ```bash
    git clone https://github.com/ChetanVarunKanipakam/whispr_clone.git
    cd wispr-clone
    ```

2.  **Install Dependencies:**
    ```bash
    npm install
    # Ensure Rust dependencies are present in src-tauri/Cargo.toml:
    # enigo = "0.2"
    ```

3.  **Configure Deepgram API Key:**
    Create a file named `.env` in the project root and add your Deepgram API Key (operates within the free tier):
    ```env
    VITE_DEEPGRAM_KEY=YOUR_API_KEY_HERE
    ```

4.  **Run in Development Mode:**
    ```bash
    npm run tauri dev
    ```

## ⚠️ Known Limitations & Edge Cases

1.  **Typing Speed:** Text insertion is reliable but slow due to the 5ms delay per character. For extremely long transcripts, a user would observe the text being typed out over several seconds.
2.  **Error States:** The app correctly handles **Microphone Permission Denied** and **Deepgram API Errors** by entering a visible `ERROR` state, but does not offer automatic recovery (requires the user to click the MIC button again).