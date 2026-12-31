package ai.mymickey.app;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Window;
import android.webkit.WebView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String ALLOWED_HOST = "mymickey.ai";
    private String lastHandledDeepLink = null;
    private long lastHandledAtMs = 0L;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        if (window != null) {
            window.getDecorView().setBackgroundColor(Color.parseColor("#050507"));
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
            if (controller != null) {
                // Keep status bar and navigation bar icons light over the dark obsidian background
                controller.setAppearanceLightStatusBars(false);
                controller.setAppearanceLightNavigationBars(false);
            }
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent != null) {
            setIntent(intent);
            handleAppLinkIntent(intent);
        }
    }

    private void handleAppLinkIntent(Intent intent) {
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) {
            return;
        }
        Uri data = intent.getData();
        if (data == null) {
            return;
        }
        String scheme = data.getScheme();
        String host = data.getHost();
        if (!"https".equalsIgnoreCase(scheme) || !ALLOWED_HOST.equalsIgnoreCase(host)) {
            return;
        }

        final String targetUrl = data.toString();
        long now = System.currentTimeMillis();
        // Avoid duplicate loadUrl calls if Android re-delivers the exact same intent immediately
        if (targetUrl.equals(lastHandledDeepLink) && (now - lastHandledAtMs) < 1500L) {
            return;
        }
        lastHandledDeepLink = targetUrl;
        lastHandledAtMs = now;

        if (bridge == null) {
            return;
        }
        final WebView webView = bridge.getWebView();
        if (webView == null) {
            return;
        }
        webView.post(() -> {
            String currentUrl = webView.getUrl();
            // Skip redundant reload if WebView is already on the exact target URL
            if (currentUrl != null && currentUrl.equals(targetUrl)) {
                return;
            }
            webView.loadUrl(targetUrl);
        });
    }
}
