This folder contains a minimal Android (Kotlin + Jetpack Compose) scaffold.

How to open
1. Open Android Studio and choose "Open an existing project" and select this `android/` folder.
2. Gradle and SDK components may be downloaded automatically.

Notes
- The project is a scaffold to get started. It includes a Compose `MainActivity` with a microphone button and placeholders for backend network calls.
- To connect to the backend proxy you must run the backend (see `/backend`) and set the backend base URL in the Android code.
- Recommended: add Gradle wrapper via Android Studio or run `gradle wrapper` in the `android/` folder.

Next steps I can do for you:
- Wire Retrofit client in the app to call `/api/parse` and `/api/advice` on the backend.
- Implement Assistant chat UI and persistent storage.
- Add CI pipeline to build APKs.

Tell me which of the next steps you want me to implement.