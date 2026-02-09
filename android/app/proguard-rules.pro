# ProGuard rules for DroidVoice Android app
# Keep Retrofit interfaces and models
-keep class com.droidvoice.network.** { *; }
-keep class com.droidvoice.data.** { *; }
-keep interface com.droidvoice.network.BackendApi { *; }

# Keep Kotlin metadata
-keep class kotlin.Metadata { *; }
-keep class kotlinx.** { *; }

# Keep Room
-keep class androidx.room.** { *; }
-keepnames @androidx.room.Entity class *
-keepnames @androidx.room.Dao class *

# Keep View Model
-keepclasseswithmembernames class androidx.lifecycle.** { *; }

# Keep Compose classes
-keep class androidx.compose.** { *; }

# Keep Gson
-keep class com.google.gson.** { *; }
-keep class * implements com.google.gson.JsonSerializer
-keep class * implements com.google.gson.JsonDeserializer

# Keep Retrofit
-keep class retrofit2.** { *; }
-keep interface retrofit2.** { *; }

# Keep enum classes
-keepclassmembers enum * {
  public static **[] values();
  public static ** valueOf(java.lang.String);
}

