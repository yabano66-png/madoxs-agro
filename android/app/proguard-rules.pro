-keepattributes *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.madox.agro.MatipLocalEngine$** {
    *;
}
-keep class com.madox.agro.MainActivity$** {
    *;
}
