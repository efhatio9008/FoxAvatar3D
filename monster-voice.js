// V0.8.1 mobile audio fix: User-recorded crystal beast speech; isolated from 3D/2.5D animation code.
// Entering the 3D character triggers speech once; users can replay manually.
// On browsers that restrict autoplay, the replay button provides a user-gesture fallback.
'use strict';
(() => {
    const voice = document.getElementById('monster-voice');
    const replayButton = document.getElementById('monsterVoiceButton');
    const voiceStatus = document.getElementById('monsterVoiceStatus');
    const bgm = document.getElementById('site-bgm');
    if (!voice || !replayButton || !voiceStatus) return;

    let selected = document.body.dataset.character === 'monster';
    let originalBgmState = null;
    let attemptId = 0;

    function status(text) { voiceStatus.textContent = text; }
    // iOS Safari ignores setting HTMLMediaElement.volume. Use the media element's
    // muted flag to silence the BGM reliably on mobile and desktop. Keep the
    // track running silently so restoring it does not require a new play() call
    // (which mobile browsers may block without another user gesture).
    function muteBgm() {
        if (!bgm) return;
        if (originalBgmState === null) {
            originalBgmState = { volume: bgm.volume, muted: bgm.muted };
        }
        bgm.muted = true;
        bgm.volume = 0; // Extra fallback for browsers honoring volume.
    }
    function restoreBgm() {
        if (!bgm || originalBgmState === null) return;
        bgm.volume = originalBgmState.volume;
        bgm.muted = originalBgmState.muted;
        originalBgmState = null;
    }
    function stopVoice() {
        attemptId += 1;
        voice.pause();
        try { voice.currentTime = 0; } catch (_) {}
        restoreBgm();
    }
    function playVoice() {
        if (!selected) return;
        const myAttempt = ++attemptId;
        // Playback must be initiated directly by the character-selection click / replay click.
        // Don't wait for Three.js or the 3D model to finish loading; that loses the user gesture.
        voice.pause();
        try { voice.currentTime = 0; } catch (_) {}
        muteBgm();
        status('正在播放你录制的紫晶兽语音…');
        try {
            const playback = voice.play();
            if (playback && typeof playback.catch === 'function') {
                playback.catch(() => {
                    if (myAttempt !== attemptId || !selected) return;
                    restoreBgm();
                    status('浏览器限制了自动播放，请点击上方按钮播放语音。');
                });
            }
        } catch (_) {
            if (myAttempt !== attemptId || !selected) return;
            restoreBgm();
            status('请点击上方按钮播放语音。');
        }
    }
    replayButton.addEventListener('click', playVoice);
    voice.addEventListener('ended', () => {
        restoreBgm();
        if (selected) status('语音播放完成 · 点击按钮可以再次播放。');
    });
    voice.addEventListener('error', () => {
        restoreBgm();
        if (selected) status('语音文件载入失败，请检查音频文件是否上传完整。');
    });
    window.addEventListener('avatar:character', (event) => {
        selected = event.detail?.character === 'monster';
        if (selected) playVoice();
        else {
            stopVoice();
            status('进入紫晶兽时播放一次；也可手动重播。');
        }
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && selected && !voice.paused) {
            stopVoice();
            status('语音已暂停 · 点击按钮可重新播放。');
        }
    });
    // For deep-linked / restored pages already showing the 3D character.
    if (selected) playVoice();
})();
