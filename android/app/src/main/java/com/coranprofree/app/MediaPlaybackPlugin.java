package com.coranprofree.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Bridge between the WebView player and the native MediaPlaybackService:
 * starts/stops/updates the foreground service, and forwards media-button
 * presses from the native Media Session back to JavaScript.
 */
@CapacitorPlugin(name = "MediaPlayback")
public class MediaPlaybackPlugin extends Plugin implements MediaPlaybackService.MediaActionListener {

    private static final int REQUEST_NOTIFICATION_PERMISSION = 3101;

    @Override
    public void load() {
        MediaPlaybackService.setMediaActionListener(this);
    }

    @PluginMethod
    public void start(PluginCall call) {
        ensureNotificationPermission();
        startService(call);
        call.resolve();
    }

    @PluginMethod
    public void update(PluginCall call) {
        startService(call);
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Context context = getContext();
        if (context != null) {
            context.stopService(new Intent(context, MediaPlaybackService.class));
        }
        call.resolve();
    }

    private void startService(PluginCall call) {
        Context context = getContext();
        if (context == null) return;
        Intent intent = new Intent(context, MediaPlaybackService.class)
                .setAction(MediaPlaybackService.ACTION_START);
        if (call.getData().has("title")) {
            intent.putExtra(MediaPlaybackService.EXTRA_TITLE, call.getString("title"));
        }
        if (call.getData().has("artist")) {
            intent.putExtra(MediaPlaybackService.EXTRA_ARTIST, call.getString("artist"));
        }
        if (call.getData().has("playing")) {
            intent.putExtra(MediaPlaybackService.EXTRA_PLAYING, Boolean.TRUE.equals(call.getBoolean("playing")));
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(intent);
        } else {
            context.startService(intent);
        }
    }

    private void ensureNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && getActivity() != null
                && ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(getActivity(), new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFICATION_PERMISSION);
        }
    }

    @Override
    public void onAction(String action) {
        JSObject data = new JSObject();
        data.put("action", action);
        notifyListeners("mediaAction", data);
    }
}
