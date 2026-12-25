package app.kalen.calendar;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.core.content.ContextCompat;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (!MainActivity.isAutoStartEnabled(context)) return;
        String action = intent == null ? "" : intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) &&
            !"android.intent.action.QUICKBOOT_POWERON".equals(action) &&
            !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) return;
        try {
            Intent open = new Intent(context, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            open.putExtra("kalen_boot", true);
            context.startActivity(open);
        } catch (Exception ignored) {
        }
        try {
            ContextCompat.startForegroundService(
                context, new Intent(context, KalenAutoStartService.class)
                    .setAction(KalenAutoStartService.ACTION_BOOT)
            );
        } catch (Exception ignored) {
        }
    }
}
