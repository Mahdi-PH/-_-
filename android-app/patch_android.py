"""Run after `npx cap add android`: forces landscape-only, immersive full screen, and disables the phone Back button/gesture."""
import re, pathlib
root = pathlib.Path('android/app/src/main')
mf = root / 'AndroidManifest.xml'
s = mf.read_text(encoding='utf-8')
if 'screenOrientation' not in s:
    s = s.replace('android:name=".MainActivity"', 'android:name=".MainActivity"\n            android:screenOrientation="sensorLandscape"', 1)
mf.write_text(s, encoding='utf-8')
java = next(root.glob('java/**/MainActivity.java'))
java.write_text('''package com.knowledgecastles.app;

import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import androidx.activity.OnBackPressedCallback;
import android.view.WindowManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        hideBars();
        // The phone Back button / back gesture does nothing in the game (no exiting by accident); all navigation uses the in-game buttons.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() { /* ignored on purpose */ }
        });
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().getSettings().setMediaPlaybackRequiresUserGesture(false);
            // Live game is loaded from GitHub Pages; if it cannot load (offline / not published) fall back to the bundled copy.
            getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
                private int tries = 0;
                private void fallback(final WebView v) {
                    String u = v.getUrl();
                    if (u != null && u.startsWith("file:///android_asset")) return;
                    // a short network blip should not drop the player into the bundled copy: retry the live game twice first
                    if (tries < 2) { tries++; v.postDelayed(new Runnable() { public void run() { v.loadUrl("https://mahdi-ph.github.io/-_-/"); } }, 1500); return; }
                    tries = 0;
                    v.loadUrl("file:///android_asset/public/index.html");
                }
                @Override
                public void onPageFinished(WebView v, String url) {
                    super.onPageFinished(v, url);
                    if (url != null && url.startsWith("https://mahdi-ph.github.io")) tries = 0;
                }
                @Override
                public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                    super.onReceivedError(v, r, e);
                    if (r.isForMainFrame()) fallback(v);
                }
                @Override
                public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) {
                    super.onReceivedHttpError(v, r, e);
                    if (r.isForMainFrame() && e.getStatusCode() >= 400) fallback(v);
                }
            });
            getBridge().getWebView().getSettings().setAllowFileAccess(true);
        }
    }
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() { /* ignored on purpose */ }
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode() == KeyEvent.KEYCODE_BACK) return true;
        return super.dispatchKeyEvent(event);
    }
    @Override
    public void onPause() {
        super.onPause();
        if (getBridge() != null && getBridge().getWebView() != null) getBridge().getWebView().onPause();
    }
    @Override
    public void onResume() {
        super.onResume();
        if (getBridge() != null && getBridge().getWebView() != null) getBridge().getWebView().onResume();
    }
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
}
''', encoding='utf-8')
print('patched', mf, java)

# ---- launcher icons ----
import shutil, os
res = root / 'res'
for d in pathlib.Path('icons').iterdir():
    tgt = res / d.name
    tgt.mkdir(parents=True, exist_ok=True)
    for old in list(tgt.glob('ic_launcher*')):
        old.unlink()
    for f in d.glob('*.png'):
        shutil.copy(f, tgt / f.name)
anydpi = res / 'mipmap-anydpi-v26'
anydpi.mkdir(parents=True, exist_ok=True)
for name in ('ic_launcher.xml', 'ic_launcher_round.xml'):
    (anydpi / name).write_text('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n', encoding='utf-8')
print('icons installed')
