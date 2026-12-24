package com.wooridongne.five;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.DialogInterface;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** APK 안의 게임 파일(assets/www)을 전체 화면 웹뷰로 실행한다. 인터넷에서 받아 오는 파일은 없다. */
public class MainActivity extends Activity {
    // 앱 내부 파일용으로 예약된 주소. https라서 저장 데이터가 안정적으로 유지된다.
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/index.html";
    private static final int MIN_WEBVIEW = 108; // CSS dvh 단위를 지원하는 첫 버전

    private FrameLayout root;
    private WebView web;
    private long lastBack = -10000;
    private int top, bottom, ime; // CSS px

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        useCutoutArea();
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#1c4dff"));
        setContentView(root);
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                readInsets(in);
                return in;
            }
        });
        immersive();
        openGame();
    }

    private void openGame() {
        try {
            web = new WebView(this);
        } catch (RuntimeException e) { // 웹뷰가 꺼져 있거나 업데이트 중
            askWebViewUpdate();
            return;
        }
        web.setBackgroundColor(Color.parseColor("#1c4dff"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100); // 휴대폰 글자 크기 설정에 화면 배치가 깨지지 않게
        s.setUserAgentString(s.getUserAgentString() + " WooriFive");
        web.setWebViewClient(new Client());
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(s.getUserAgentString());
        if (m.find() && Integer.parseInt(m.group(1)) < MIN_WEBVIEW) askWebViewUpdate();
        web.loadUrl(HOME);
    }

    private void askWebViewUpdate() {
        new AlertDialog.Builder(this)
            .setTitle("업데이트가 필요해요")
            .setMessage("게임을 실행하려면 Play 스토어에서 ‘Android 시스템 WebView’와 ‘Chrome’을 최신 버전으로 업데이트해 주세요.")
            .setPositiveButton("업데이트하러 가기", new DialogInterface.OnClickListener() {
                @Override
                public void onClick(DialogInterface d, int w) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.webview")));
                    } catch (ActivityNotFoundException e) {
                        Toast.makeText(MainActivity.this, "Play 스토어를 열 수 없어요", Toast.LENGTH_LONG).show();
                    }
                }
            })
            .setNegativeButton("닫기", null)
            .show();
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String p = u.getPath();
            if (HOST.equals(u.getHost()) && p != null) {
                try {
                    InputStream in = getAssets().open("www" + p);
                    boolean text = p.endsWith(".html") || p.endsWith(".js") || p.endsWith(".css");
                    return new WebResourceResponse(mime(p), text ? "UTF-8" : null, 200, "OK", Collections.singletonMap("Cache-Control", "no-cache"), in);
                } catch (IOException e) {
                    // 아래에서 404로 답한다
                }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        // API 24에서 추가된 메서드라 컴파일용 SDK(23)에는 없지만, 실행할 때는 웹뷰가 부른다
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost());
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            pushInsets();
        }

        // API 26+: 메모리 부족 등으로 웹뷰가 꺼지면 앱을 죽이지 않고 게임을 다시 연다(저장은 유지된다)
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            root.removeView(v);
            v.destroy();
            if (web == v) {
                web = null;
                openGame();
            }
            return true;
        }
    }

    private static String mime(String p) {
        String e = p.substring(p.lastIndexOf('.') + 1);
        if (e.equals("html")) return "text/html";
        if (e.equals("js")) return "text/javascript";
        if (e.equals("css")) return "text/css";
        if (e.equals("webp")) return "image/webp";
        if (e.equals("png")) return "image/png";
        if (e.equals("woff2")) return "font/woff2";
        if (e.equals("webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    // ---- 화면 가장자리: 카메라 구멍과 키보드 ----

    /** 카메라 구멍 옆까지 화면을 쓴다. API 28에서 추가된 필드라 리플렉션으로 설정한다. */
    private void useCutoutArea() {
        if (Build.VERSION.SDK_INT < 28) return;
        try {
            WindowManager.LayoutParams a = getWindow().getAttributes();
            WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(a, 1); // SHORT_EDGES
            getWindow().setAttributes(a);
        } catch (ReflectiveOperationException e) {
            // 지원하지 않는 기기는 기본 배치를 쓴다
        }
    }

    private void readInsets(WindowInsets in) {
        float d = getResources().getDisplayMetrics().density;
        int t = 0, b = 0;
        if (Build.VERSION.SDK_INT >= 28) {
            try {
                Object c = WindowInsets.class.getMethod("getDisplayCutout").invoke(in);
                if (c != null) {
                    t = (Integer) c.getClass().getMethod("getSafeInsetTop").invoke(c);
                    b = (Integer) c.getClass().getMethod("getSafeInsetBottom").invoke(c);
                }
            } catch (ReflectiveOperationException e) {
                // 카메라 구멍 정보를 모르면 0으로 둔다
            }
        }
        int low = Math.round(in.getSystemWindowInsetBottom() / d);
        top = Math.round(t / d);
        bottom = Math.round(b / d);
        ime = low > 120 ? low : 0; // 내비게이션 바보다 높으면 키보드
        pushInsets();
    }

    private void pushInsets() {
        if (web != null) web.evaluateJavascript("window.FB&&FB.insets&&FB.insets(" + top + "," + bottom + "," + ime + ")", null);
    }

    @SuppressWarnings("deprecation")
    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    // ---- 앱 상태 ----

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (has) immersive();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onPause() {
        if (web != null) web.onPause(); // 게임이 visibilitychange를 받아 경기와 소리를 멈춘다
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** 뒤로 가기: 팝업 닫기, 경기 일시정지, 로비로 가기는 게임이 처리하고, 더 갈 곳이 없으면 두 번 눌러 종료한다. */
    @Override
    public void onBackPressed() {
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript("window.FB&&FB.back?FB.back():'exit'", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String r) {
                if (r == null || !r.contains("exit")) return;
                long now = SystemClock.elapsedRealtime();
                if (now - lastBack < 2200) {
                    finish();
                } else {
                    lastBack = now;
                    Toast.makeText(MainActivity.this, "한 번 더 누르면 게임을 종료해요", Toast.LENGTH_SHORT).show();
                }
            }
        });
    }
}
