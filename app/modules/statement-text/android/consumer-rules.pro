# PdfBox can use this decoder for JPEG 2000 pictures. We read only text, so it isn't in the app.
-dontwarn com.gemalto.jp2.**
# PdfBox finds what opens a locked PDF by reflection, which the shrinker can't see.
-keep class com.tom_roush.pdfbox.pdmodel.encryption.** { *; }
