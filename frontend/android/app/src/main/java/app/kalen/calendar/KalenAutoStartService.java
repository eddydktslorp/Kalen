package app.kalen.calendar;

import android.app.Service;
import android.content.Intent;
import android.os.IBinder;
import androidx.annotation.Nullable;

public class KalenAutoStartService extends Service {
    static final String ACTION_ENABLE = "app.kalen.calendar.ENABLE";
    static final String ACTION_BOOT = "app.kalen.calendar.BOOT";
    static final int NOTIFICATION_ID = 7101;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (!MainActivity.isAutoStartEnabled(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        MainActivity.createChannels(this);
        try {
            startForeground(NOTIFICATION_ID, MainActivity.buildBackgroundNotification(this));
        } catch (Exception ignored) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (intent == null || ACTION_BOOT.equals(intent.getAction())) {
            try {
                Intent open = new Intent(this, MainActivity.class);
                open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                startActivity(open);
            } catch (Exception ignored) {
            }
        }
        return START_STICKY;
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
