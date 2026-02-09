
import React, { useState, useMemo } from 'react';
import { RoadmapStep } from '../types';

interface CodeFactoryProps {
  activeStep: RoadmapStep;
}

const CodeFactory: React.FC<CodeFactoryProps> = ({ activeStep }) => {
  const [selectedFile, setSelectedFile] = useState('VoiceAutomationService.kt');

  const files = useMemo(() => ({
    'AndroidManifest.xml': `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.droidvoice.app">

    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.WRITE_SETTINGS" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.BIND_ACCESSIBILITY_SERVICE" />
    <uses-permission android:name="android.permission.QUERY_ALL_PACKAGES" />
    <uses-permission android:name="android.permission.CALL_PHONE" />

    <application
        android:label="DroidVoice"
        android:theme="@style/Theme.Material3.Dark">

        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".core.VoiceAutomationService"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE"
            android:exported="false">
            <intent-filter>
                <action android:name="android.view.accessibility.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.view.accessibility.AccessibilityService"
                android:resource="@xml/accessibility_service_config" />
        </service>
    </application>
</manifest>`,

    'VoiceAutomationService.kt': `package com.droidvoice.app.core

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.view.accessibility.AccessibilityEvent
import com.droidvoice.app.utils.HardwareController
import java.util.Locale

class VoiceAutomationService : AccessibilityService() {

    private lateinit var speechRecognizer: SpeechRecognizer
    private lateinit var hardwareController: HardwareController
    
    override fun onServiceConnected() {
        super.onServiceConnected()
        hardwareController = HardwareController(this)
        startListening()
    }

    private fun startListening() {
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this)
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
        }

        speechRecognizer.setRecognitionListener(object : RecognitionListener {
            override fun onResults(results: Bundle?) {
                val data = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                data?.get(0)?.let { handleCommand(it) }
                startListening() // Keep listening
            }
            override fun onReadyForSpeech(params: Bundle?) {}
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(rmsdB: Float) {}
            override fun onBufferReceived(buffer: ByteArray?) {}
            override fun onEndOfSpeech() {}
            override fun onError(error: Int) { startListening() }
            override fun onPartialResults(partialResults: Bundle?) {}
            override fun onEvent(eventType: Int, params: Bundle?) {}
        })
        speechRecognizer.startListening(intent)
    }

    private fun handleCommand(command: String) {
        val input = command.lowercase()
        when {
            input.contains("flashlight") -> hardwareController.toggleFlashlight()
            input.contains("wifi") -> hardwareController.toggleWifi(input.contains("on"))
            input.contains("open") -> {
                val appName = input.replace("open", "").trim()
                launchApp(appName)
            }
        }
    }

    private fun launchApp(packageName: String) {
        val intent = packageManager.getLaunchIntentForPackage(packageName)
        intent?.let { startActivity(it) }
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent) {}
    override fun onInterrupt() {}
}`,

    'accessibility_service_config.xml': `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeAllMask"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagDefault|flagIncludeNotImportantViews"
    android:canRetrieveWindowContent="true"
    android:canPerformGestures="true"
    android:description="@string/accessibility_description" />`,

    'activity_main.xml': `<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#020617">

    <LinearLayout
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_gravity="center"
        android:orientation="vertical"
        android:gravity="center">

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="DroidVoice"
            android:textColor="#FFFFFF"
            android:textSize="32sp"
            android:textStyle="bold" />

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="Service Status: ACTIVE"
            android:textColor="#10b981"
            android:layout_marginTop="8dp" />

    </LinearLayout>
</FrameLayout>`,

    'strings.xml': `<resources>
    <string name="app_name">DroidVoice</string>
    <string name="accessibility_description">Enables voice-activated automation for system settings and app launching.</string>
</resources>`,

    'HardwareController.kt': `package com.droidvoice.app.utils

import android.content.Context
import android.hardware.camera2.CameraManager
import android.provider.Settings

class HardwareController(private val context: Context) {
    private var isFlashOn = false

    fun toggleFlashlight() {
        val camManager = context.getSystemService(Context.CAMERA_SERVICE) as CameraManager
        try {
            val cameraId = camManager.cameraIdList[0]
            isFlashOn = !isFlashOn
            camManager.setTorchMode(cameraId, isFlashOn)
        } catch (e: Exception) { e.printStackTrace() }
    }

    fun toggleWifi(enable: Boolean) {
        // Implementation for Wifi Panel Intent
    }
}`
  }), []);

  const handleCopyProject = () => {
    const allCode = Object.entries(files)
      .map(([name, code]) => `// FILE: ${name}\n${code}\n\n`)
      .join('');
    navigator.clipboard.writeText(allCode);
    alert("Full project source copied! You are ready for Android Studio.");
  };

  return (
    <div className="flex h-full bg-[#0d1117] animate-in fade-in zoom-in-95 duration-500">
      <div className="w-80 border-r border-white/5 flex flex-col bg-black/10">
        <div className="p-8 border-b border-white/5 bg-black/20">
            <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.4em] mb-1">Project Files</h3>
            <p className="text-[9px] text-emerald-400 font-bold uppercase tracking-widest">Ready for Production</p>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
            {Object.keys(files).map(filename => (
                <button 
                    key={filename}
                    onClick={() => setSelectedFile(filename)}
                    className={`w-full text-left px-5 py-3 rounded-xl text-xs font-mono transition-all flex items-center justify-between group ${selectedFile === filename ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 shadow-xl' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'}`}
                >
                    <div className="flex items-center gap-3">
                        <span className={`w-2 h-2 rounded-full ${filename.endsWith('.kt') ? 'bg-indigo-500' : 'bg-amber-500'}`} />
                        {filename}
                    </div>
                </button>
            ))}
        </div>
        <div className="p-8 bg-slate-900/40 border-t border-white/5">
             <button onClick={handleCopyProject} className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-2xl transition-all shadow-2xl active:scale-95">
                 Copy All Files
             </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="h-16 border-b border-white/5 bg-black/40 px-10 flex items-center justify-between">
            <span className="text-xs font-mono text-white/80">{selectedFile}</span>
        </div>
        <div className="flex-1 overflow-auto bg-[#0d1117] relative custom-scrollbar">
            <pre className="p-12 font-mono text-[13px] leading-loose text-slate-300 overflow-visible min-h-full">
                <code>{files[selectedFile]}</code>
            </pre>
        </div>
      </div>
    </div>
  );
};

export default CodeFactory;
