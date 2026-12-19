package com.skyward.skyislands;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Collections;

/** Serves the production bundle from the APK. No server or network permissions. */
public final class MainActivity extends Activity {
    private static final String HOME = "https://localhost/index.html";
    private static final int EXPORT_PNG = 101;
    private WebView web;
    private byte[] pendingPng;

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private final class LocalAssets extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            return !HOME.equals(req.getUrl().toString());
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri uri = req.getUrl();
            if (!"https".equals(uri.getScheme()) || !"localhost".equals(uri.getAuthority())
                    || !"GET".equals(req.getMethod())) return missing();
            String path = uri.getPath();
            if (path == null || !path.matches("/(index\\.html|assets/[a-zA-Z0-9._-]+\\.(css|js))")) {
                return missing();
            }
            String type = path.endsWith(".js") ? "text/javascript"
                    : path.endsWith(".css") ? "text/css" : "text/html";
            try {
                return new WebResourceResponse(type, "UTF-8", 200, "OK",
                        Collections.singletonMap("Cache-Control", "no-store"),
                        getAssets().open(path.substring(1)));
            } catch (IOException e) {
                return missing();
            }
        }
    }

    // The only bridge method accepts PNG data from the bundled game. Android's document
    // picker grants access to one destination chosen by the player.
    public final class ExportBridge {
        @JavascriptInterface public void savePng(String data) {
            if (data == null || data.length() > 24000000 || !data.startsWith("data:image/png;base64,")) return;
            try {
                final byte[] png = Base64.decode(data.substring(22), Base64.DEFAULT);
                if (png.length < 16 || png[0] != (byte)0x89 || png[1] != 80 || png[2] != 78 || png[3] != 71) return;
                runOnUiThread(() -> {
                    if (isFinishing() || isDestroyed() || pendingPng != null) return;
                    pendingPng = png;
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("image/png");
                    intent.putExtra(Intent.EXTRA_TITLE, "SkyIslands-" + System.currentTimeMillis() + ".png");
                    try {
                        startActivityForResult(intent, EXPORT_PNG);
                    } catch (RuntimeException err) {
                        pendingPng = null;
                        message("没有可用的系统文件管理器");
                    }
                });
            } catch (IllegalArgumentException ignored) { }
        }
    }

    private void message(String text) {
        if (!isDestroyed()) Toast.makeText(this, text, Toast.LENGTH_SHORT).show();
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != EXPORT_PNG) return;
        final byte[] bytes = pendingPng;
        pendingPng = null;
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        if (bytes == null) { message("截图已过期，请重新拍照"); return; }
        final Uri uri = data.getData();
        new Thread(() -> {
            try (OutputStream out = getContentResolver().openOutputStream(uri, "w")) {
                if (out == null) throw new IOException();
                out.write(bytes);
            } catch (IOException | RuntimeException e) {
                runOnUiThread(() -> message("截图保存失败"));
                return;
            }
            runOnUiThread(() -> message("截图已保存"));
        }).start();
    }

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(15, 38, 57));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(15, 38, 57));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new LocalAssets());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new ExportBridge(), "SkyIslands");
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        if (Build.VERSION.SDK_INT >= 28) {
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                DisplayCutout cutout = insets.getDisplayCutout();
                if (cutout != null) {
                    v.setPadding(cutout.getSafeInsetLeft(), cutout.getSafeInsetTop(),
                            cutout.getSafeInsetRight(), cutout.getSafeInsetBottom());
                } else v.setPadding(0, 0, 0, 0);
                return insets;
            });
        }
        setContentView(frame);
        fullscreen();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        web.loadUrl(HOME);
    }

    private void fullscreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bar = getWindow().getInsetsController();
            if (bar != null) {
                bar.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bar.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
                    View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                    View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    private void back() {
        web.evaluateJavascript("!!(window.skyBack && window.skyBack())", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }
    @Override public void onBackPressed() { back(); }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fullscreen();
    }
    @Override protected void onPause() {
        web.evaluateJavascript("window.skyBackground && window.skyBackground()", null);
        web.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        web.onResume();
        fullscreen();
    }
    @Override protected void onDestroy() {
        ((FrameLayout)web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
