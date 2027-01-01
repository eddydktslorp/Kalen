package app.kalen.calendar;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;

public class MainActivity extends BridgeActivity {

    static final String PREFS = "kalen_prefs";
    static final String AUTO_START = "auto_start";
    static final String BACKGROUND_CHANNEL = "kalen_background";
    static final String CHANGES_CHANNEL = "kalen_changes";
    static final int PERMISSION_REQUEST = 9101;
    static final int LOCAL_NETWORK_REQUEST = 9102;
    static final String LOCAL_NETWORK_PERMISSION = "android.permission.ACCESS_LOCAL_NETWORK";
    static final String YAPE_PACKAGE = "com.bcp.innovacxion.yapeapp";

    static boolean isAutoStartEnabled(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(AUTO_START, false);
    }

    static void createChannels(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) return;
        NotificationChannel background = new NotificationChannel(
            BACKGROUND_CHANNEL, "Kalen en segundo plano", NotificationManager.IMPORTANCE_LOW
        );
        background.setDescription("Mantiene la sincronización activa");
        manager.createNotificationChannel(background);
        NotificationChannel changes = new NotificationChannel(
            CHANGES_CHANNEL, "Cambios de Kalen", NotificationManager.IMPORTANCE_DEFAULT
        );
        changes.setDescription("Cambios nuevos de otros dispositivos");
        manager.createNotificationChannel(changes);
    }

    static Notification buildBackgroundNotification(Context context) {
        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pending = PendingIntent.getActivity(
            context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        return new NotificationCompat.Builder(context, BACKGROUND_CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_kalen)
            .setContentTitle("Kalen está activo")
            .setContentText("Sincronización en segundo plano")
            .setContentIntent(pending)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build();
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        WebView webView = getBridge().getWebView();
        webView.addJavascriptInterface(new KalenNative(), "kalenNative");
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                handleBackButton(webView);
            }
        });
        createChannels(this);
        if (isAutoStartEnabled(this)) {
            try {
                ContextCompat.startForegroundService(
                    this, new Intent(this, KalenAutoStartService.class)
                        .setAction(KalenAutoStartService.ACTION_ENABLE)
                );
            } catch (Exception ignored) {
            }
        }
    }

    private void handleBackButton(WebView webView) {
        webView.evaluateJavascript(
            "(function(){try{return !!(window.kalenHandleBack && window.kalenHandleBack());}catch(e){return false;}})()",
            value -> {
                if ("true".equals(value)) return;
                if (webView.canGoBack()) webView.goBack();
                else moveTaskToBack(true);
            }
        );
    }

    public class KalenNative {
        @JavascriptInterface
        public String getLocalIpv4() {
            String preferred = "";
            String siteLocal = "";
            String fallback = "";
            try {
                for (NetworkInterface network : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                    if (!network.isUp() || network.isLoopback()) continue;
                    String name = network.getName() == null ? "" : network.getName().toLowerCase();
                    boolean wifi = name.startsWith("wlan") || name.startsWith("wifi")
                        || name.startsWith("ap") || name.startsWith("swlan") || name.startsWith("p2p");
                    for (InetAddress address : Collections.list(network.getInetAddresses())) {
                        if (!(address instanceof Inet4Address) || address.isLoopbackAddress()) continue;
                        String host = address.getHostAddress();
                        if (host == null || host.isEmpty()) continue;
                        if (address.isSiteLocalAddress()) {
                            if (wifi) preferred = host;
                            if (siteLocal.isEmpty()) siteLocal = host;
                        }
                        if (fallback.isEmpty()) fallback = host;
                    }
                    if (!preferred.isEmpty()) return preferred;
                }
            } catch (Exception ignored) {
            }
            return !siteLocal.isEmpty() ? siteLocal : fallback;
        }

        @JavascriptInterface
        public boolean getAutoStart() {
            return isAutoStartEnabled(MainActivity.this);
        }

        @JavascriptInterface
        public boolean setAutoStart(boolean enabled) {
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putBoolean(AUTO_START, enabled).apply();
            createChannels(MainActivity.this);
            if (enabled) {
                requestNotificationPermission();
                try {
                    ContextCompat.startForegroundService(
                        MainActivity.this, new Intent(MainActivity.this, KalenAutoStartService.class)
                            .setAction(KalenAutoStartService.ACTION_ENABLE)
                    );
                } catch (Exception ignored) {
                }
            } else {
                stopService(new Intent(MainActivity.this, KalenAutoStartService.class));
            }
            return enabled;
        }

        @JavascriptInterface
        public boolean areNotificationsEnabled() {
            return NotificationManagerCompat.from(MainActivity.this).areNotificationsEnabled();
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    ActivityCompat.requestPermissions(
                        MainActivity.this, new String[] { Manifest.permission.POST_NOTIFICATIONS }, PERMISSION_REQUEST
                    );
                }
            });
        }

        @JavascriptInterface
        public void requestLocalNetworkPermission() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 37 &&
                    checkSelfPermission(LOCAL_NETWORK_PERMISSION) != PackageManager.PERMISSION_GRANTED) {
                    ActivityCompat.requestPermissions(
                        MainActivity.this, new String[] { LOCAL_NETWORK_PERMISSION }, LOCAL_NETWORK_REQUEST
                    );
                }
            });
        }

        @JavascriptInterface
        public void notify(String title, String message) {
            try {
                if (!NotificationManagerCompat.from(MainActivity.this).areNotificationsEnabled()) return;
                createChannels(MainActivity.this);
                Intent open = new Intent(MainActivity.this, MainActivity.class);
                open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                PendingIntent pending = PendingIntent.getActivity(
                    MainActivity.this, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                Notification notification = new NotificationCompat.Builder(MainActivity.this, CHANGES_CHANNEL)
                    .setSmallIcon(R.drawable.ic_stat_kalen)
                    .setContentTitle(title == null ? "Kalen" : title)
                    .setContentText(message == null ? "" : message)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(message == null ? "" : message))
                    .setContentIntent(pending)
                    .setAutoCancel(true)
                    .build();
                NotificationManagerCompat.from(MainActivity.this)
                    .notify((int) (System.currentTimeMillis() % 1000000000), notification);
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public boolean openYape() {
            boolean installed = getPackageManager().getLaunchIntentForPackage(YAPE_PACKAGE) != null;
            if (!installed) {
                runOnUiThread(() -> openYapeStore());
                return false;
            }
            File qr = prepareYapeQr();
            runOnUiThread(() -> {
                if (qr != null) {
                    try {
                        Uri uri = FileProvider.getUriForFile(
                            MainActivity.this, getPackageName() + ".fileprovider", qr
                        );
                        Intent share = new Intent(Intent.ACTION_SEND);
                        share.setType("image/png");
                        share.putExtra(Intent.EXTRA_STREAM, uri);
                        share.setPackage(YAPE_PACKAGE);
                        share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(share);
                        return;
                    } catch (Exception ignored) {
                    }
                }
                launchYapeApp();
            });
            return true;
        }

        @JavascriptInterface
        public boolean saveYapeQr() {
            File qr = prepareYapeQr();
            if (qr == null) return false;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, "kalen-qr-yape.png");
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Kalen");
                values.put(MediaStore.Images.Media.IS_PENDING, 1);
                Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) return false;
                try (
                    InputStream input = new FileInputStream(qr);
                    OutputStream output = getContentResolver().openOutputStream(uri)
                ) {
                    if (output == null) throw new IllegalStateException();
                    byte[] buffer = new byte[8192];
                    int read;
                    while ((read = input.read(buffer)) != -1) output.write(buffer, 0, read);
                    values.clear();
                    values.put(MediaStore.Images.Media.IS_PENDING, 0);
                    getContentResolver().update(uri, values, null, null);
                    return true;
                } catch (Exception ignored) {
                    getContentResolver().delete(uri, null, null);
                    return false;
                }
            }
            File directory = new File(
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "Kalen"
            );
            if (!directory.exists() && !directory.mkdirs()) return false;
            File target = new File(directory, "kalen-qr-yape.png");
            try (
                InputStream input = new FileInputStream(qr);
                OutputStream output = new FileOutputStream(target)
            ) {
                byte[] buffer = new byte[8192];
                int read;
                while ((read = input.read(buffer)) != -1) output.write(buffer, 0, read);
                MediaScannerConnection.scanFile(
                    MainActivity.this, new String[] { target.getAbsolutePath() }, new String[] { "image/png" }, null
                );
                return true;
            } catch (Exception ignored) {
                return false;
            }
        }

        private File prepareYapeQr() {
            File directory = new File(getCacheDir(), "support");
            if (!directory.exists() && !directory.mkdirs()) return null;
            File target = new File(directory, "yape-qr.png");
            if (target.exists() && target.length() > 0) return target;
            try (
                InputStream input = getAssets().open("public/support/yape-qr.png");
                OutputStream output = new FileOutputStream(target)
            ) {
                byte[] buffer = new byte[8192];
                int read;
                while ((read = input.read(buffer)) != -1) output.write(buffer, 0, read);
                return target;
            } catch (Exception ignored) {
                return null;
            }
        }

        private void launchYapeApp() {
            Intent launch = getPackageManager().getLaunchIntentForPackage(YAPE_PACKAGE);
            if (launch == null) {
                openYapeStore();
                return;
            }
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try {
                startActivity(launch);
            } catch (Exception ignored) {
                openYapeStore();
            }
        }

        private void openYapeStore() {
            try {
                startActivity(new Intent(
                    Intent.ACTION_VIEW, Uri.parse("market://details?id=" + YAPE_PACKAGE)
                ));
            } catch (Exception ignored) {
                try {
                    startActivity(new Intent(
                        Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + YAPE_PACKAGE)
                    ));
                } catch (Exception ignoredAgain) {
                }
            }
        }
    }
}
