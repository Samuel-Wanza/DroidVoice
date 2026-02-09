
import { RoadmapStep, StepStatus, AutomationCommand } from './types';

export const INITIAL_ROADMAP: RoadmapStep[] = [
  {
    id: 1,
    title: "Project Vision & Hardware Scope",
    description: "Map which phone sensors and systems to automate.",
    status: StepStatus.COMPLETED,
    category: 'planning',
    details: [
      "Target Operations: Wifi, Bluetooth, Brightness, Volume",
      "Communication: SMS, Phone Calls, Contact Reading",
      "Apps: Launching third-party apps via PackageName",
      "System: Restart, Shutdown (Rooted vs Non-Rooted)"
    ]
  },
  {
    id: 2,
    title: "Mastering Accessibility API",
    description: "The 'Secret Sauce' for full device automation.",
    status: StepStatus.IN_PROGRESS,
    category: 'planning',
    details: [
      "Understand AccessibilityService lifecycle",
      "Learn node tree traversal (finding UI elements)",
      "Declare SERVICE_INTERFACE in Manifest",
      "Create accessibility_service_config.xml"
    ],
    codeSnippet: `// Accessibility Service Definition
class MyAutomationService : AccessibilityService() {
    override fun onAccessibilityEvent(event: AccessibilityEvent) {
        val rootNode = rootInActiveWindow ?: return
        // Example: Find a button with text "SEND" and click it
        val nodes = rootNode.findAccessibilityNodeInfosByText("SEND")
        nodes.forEach { it.performAction(AccessibilityNodeInfo.ACTION_CLICK) }
    }
    override fun onInterrupt() {}
}`
  },
  {
    id: 3,
    title: "Permission Escalation Flow",
    description: "Handling highly sensitive Android permissions.",
    status: StepStatus.TODO,
    category: 'setup',
    details: [
      "Requesting WRITE_SETTINGS (System settings modification)",
      "Microphone permission (Manifest.permission.RECORD_AUDIO)",
      "Draw-over-apps (Overlay permission for voice UI)",
      "Battery Optimization exclusion (Don't kill the service)"
    ],
    codeSnippet: `// Request System Settings permission
if (!Settings.System.canWrite(context)) {
    val intent = Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS)
    intent.data = Uri.parse("package:" + context.packageName)
    startActivity(intent)
}`
  },
  {
    id: 4,
    title: "Continuous Speech Engine",
    description: "Implementing the 'Always Listening' capability.",
    status: StepStatus.TODO,
    category: 'development',
    details: [
      "Initialize SpeechRecognizer singleton",
      "Handle partial results for lower latency",
      "Manage audio focus (pause music when listening)",
      "Implement Beep/Vibrate feedback"
    ],
    codeSnippet: `val recognizer = SpeechRecognizer.createSpeechRecognizer(this)
val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
}
recognizer.startListening(intent)`
  },
  {
    id: 5,
    title: "The Logic Dispatcher",
    description: "Converting words into actionable system code.",
    status: StepStatus.TODO,
    category: 'automation',
    details: [
      "Regex-based command parsing",
      "Intent mapping (e.g., 'Call X' -> Intent.ACTION_CALL)",
      "Sequence execution logic (Macro support)",
      "Variable extraction (Time, Name, AppName)"
    ],
    codeSnippet: `fun processCommand(text: String) {
    when {
        text.contains("call", true) -> initiateCall(extractName(text))
        text.contains("bright", true) -> setBrightness(extractValue(text))
        text.contains("message", true) -> sendSms(extractName(text), extractMsg(text))
    }
}`
  },
  {
    id: 6,
    title: "Phone Settings Controller",
    description: "Direct hardware manipulation.",
    status: StepStatus.TODO,
    category: 'automation',
    details: [
      "WifiManager/ConnectivityManager integration",
      "AudioManager for ringtone/media profiles",
      "BatteryManager for power-saving triggers",
      "DisplayManager for screen timeout/brightness"
    ],
    codeSnippet: `// Adjust brightness (0-255)
Settings.System.putInt(contentResolver, Settings.System.SCREEN_BRIGHTNESS, value)

// Toggle Flashlight
val cameraManager = getSystemService(Context.CAMERA_SERVICE) as CameraManager
cameraManager.setTorchMode(cameraId, true)`
  },
  {
    id: 7,
    title: "Communication Suite",
    description: "Automating calls and messages.",
    status: StepStatus.TODO,
    category: 'automation',
    details: [
      "SmsManager.sendTextMessage implementation",
      "TelecomManager for call management",
      "ContactsContract for searching names to numbers",
      "Handle SMS delivery/sent callbacks"
    ]
  },
  {
    id: 8,
    title: "UI Overlay Dashboard",
    description: "A non-intrusive 'Head-Up Display' for voice feedback.",
    status: StepStatus.TODO,
    category: 'development',
    details: [
      "WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY",
      "Voice waveform animation (Canvas)",
      "Minimalist command confirmation dialog",
      "Touch-to-cancel functionality"
    ]
  },
  {
    id: 9,
    title: "Stability & Background Health",
    description: "Ensuring the app doesn't die in the background.",
    status: StepStatus.TODO,
    category: 'development',
    details: [
      "Foreground Service with persistent notification",
      "WakeLock usage to prevent CPU sleep",
      "Auto-restart on boot (RECEIVE_BOOT_COMPLETED)",
      "Memory leak profiling for long-running services"
    ]
  },
  {
    id: 10,
    title: "Offline AI Fallback",
    description: "Making the app work without internet.",
    status: StepStatus.TODO,
    category: 'development',
    details: [
      "Download offline language models",
      "Basic local command dictionary",
      "Handle network loss gracefully",
      "Data usage optimization"
    ]
  },
  {
    id: 11,
    title: "Device Specific Testing",
    description: "Fixing manufacturer-specific bugs (Samsung, Xiaomi).",
    status: StepStatus.TODO,
    category: 'testing',
    details: [
      "Test 'Aggressive Battery Management' workarounds",
      "Verify different screen aspect ratios for overlays",
      "Hardware mic sensitivity calibration",
      "Permissions reset behavior testing"
    ]
  },
  {
    id: 12,
    title: "Privacy Audit & Play Store",
    description: "Meeting the strict 'Automation' app policies.",
    status: StepStatus.TODO,
    category: 'launch',
    details: [
      "Explain Accessibility usage in clear video demo",
      "Setup Data Safety declaration",
      "Implement 'Safety Switch' (Stop all automation)",
      "Secure API key management"
    ]
  },
  {
    id: 13,
    title: "V1 Launch & Feedback",
    description: "Deploying to production.",
    status: StepStatus.TODO,
    category: 'launch',
    details: [
      "Analyze Firebase Analytics for popular commands",
      "Monitor crash logs for specific device issues",
      "User feedback loop for new macros",
      "Plan V2 (LLM integration)"
    ]
  }
];

export const MOCK_COMMANDS: AutomationCommand[] = [
  { phrase: "turn on wifi", action: "System: Wifi -> ON", category: "Network" },
  { phrase: "turn off wifi", action: "System: Wifi -> OFF", category: "Network" },
  { phrase: "open whatsapp", action: "Intent: Launch com.whatsapp", category: "App" },
  { phrase: "set volume to 50", action: "Audio: Media -> 7/15", category: "Audio" },
  { phrase: "set brightness to 80", action: "Settings: Brightness -> 204/255", category: "Display" },
  { phrase: "send text to mom", action: "SMS: Start Messaging Flow", category: "Communication" },
  { phrase: "call dad", action: "Telecom: Calling +1-555-0199", category: "Communication" },
  { phrase: "turn on flashlight", action: "Camera: Torch -> ENABLED", category: "Hardware" },
  { phrase: "i am driving", action: "Sequence: DrivingMode.start()", category: "Macro" },
];
