# Capacitor / WebView
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.annotation.PermissionCallback <methods>;
    @com.getcapacitor.PluginMethod public <methods>;
}

# Keep JS interfaces for Capacitor plugins
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Avoid stripping plugin metadata
-keepattributes *Annotation*
-dontwarn com.getcapacitor.**
