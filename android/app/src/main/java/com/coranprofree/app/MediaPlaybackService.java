package com.coranprofree.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;

import androidx.core.app.NotificationCompat;

/**
 * Foreground service that keeps Quran audio playing while the screen is off or
 * the app is in background, and exposes a Media Session notification with
 * play/pause, previous and next controls.
 *
 * The actual audio is produced by the WebView (HTMLAudioElement); this service
 * only keeps the process alive (foreground + partial wake lock) and forwards
 * media-button presses back to JavaScript through MediaPlaybackPlugin.
 */
public class MediaPlaybackService extends Service {

    public interface MediaActionListener {
        void onAction(String action);
    }

    private static final String CHANNEL_ID = "coranprofree_playback";
    private static final int NOTIFICATION_ID = 1001;
    private static final int REQUEST_CODE_CONTENT = 10;
    private static final int REQUEST_CODE_PLAY = 11;
    private static final int REQUEST_CODE_PAUSE = 12;
    private static final int REQUEST_CODE_NEXT = 13;
    private static final int REQUEST_CODE_PREV = 14;
    private static final int REQUEST_CODE_STOP = 15;

    public static final String ACTION_START = "com.coranprofree.app.action.START";
    public static final String ACTION_PLAY = "com.coranprofree.app.action.PLAY";
    public static final String ACTION_PAUSE = "com.coranprofree.app.action.PAUSE";
    public static final String ACTION_NEXT = "com.coranprofree.app.action.NEXT";
    public static final String ACTION_PREV = "com.coranprofree.app.action.PREV";
    public static final String ACTION_STOP = "com.coranprofree.app.action.STOP";

    public static final String EXTRA_TITLE = "extra_title";
    public static final String EXTRA_ARTIST = "extra_artist";
    public static final String EXTRA_PLAYING = "extra_playing";

    private static MediaActionListener listener;

    public static void setMediaActionListener(MediaActionListener listener) {
        MediaPlaybackService.listener = listener;
    }

    private MediaSessionCompat session;
    private PowerManager.WakeLock wakeLock;
    private String title = "CoranProFree";
    private String artist = "";
    private boolean playing = false;

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
        session = new MediaSessionCompat(this, "CoranProFreeMedia");
        session.setCallback(new MediaSessionCompat.Callback() {
            @Override public void onPlay() {
                setPlaying(true);
                dispatch("play");
            }
            @Override public void onPause() {
                setPlaying(false);
                dispatch("pause");
            }
            @Override public void onSkipToNext() {
                dispatch("next");
            }
            @Override public void onSkipToPrevious() {
                dispatch("prev");
            }
            @Override public void onStop() {
                stopSelf();
            }
        });
        session.setFlags(MediaSessionCompat.FLAG_HANDLES_MEDIA_BUTTONS | MediaSessionCompat.FLAG_HANDLES_TRANSPORT_CONTROLS);
        session.setActive(true);
        updateSessionState();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            if (intent.hasExtra(EXTRA_TITLE)) title = intent.getStringExtra(EXTRA_TITLE);
            if (intent.hasExtra(EXTRA_ARTIST)) artist = intent.getStringExtra(EXTRA_ARTIST);
            if (intent.hasExtra(EXTRA_PLAYING)) playing = intent.getBooleanExtra(EXTRA_PLAYING, playing);
        }

        String action = intent != null ? intent.getAction() : null;
        if (ACTION_PLAY.equals(action)) {
            session.getController().getTransportControls().play();
        } else if (ACTION_PAUSE.equals(action)) {
            session.getController().getTransportControls().pause();
        } else if (ACTION_NEXT.equals(action)) {
            session.getController().getTransportControls().skipToNext();
        } else if (ACTION_PREV.equals(action)) {
            session.getController().getTransportControls().skipToPrevious();
        } else if (ACTION_STOP.equals(action)) {
            stopSelf();
            return START_NOT_STICKY;
        }

        updateSessionState();
        if (playing) acquireWakeLock(); else releaseWakeLock();
        startForegroundWithNotification();
        return START_NOT_STICKY;
    }

    private void setPlaying(boolean playing) {
        this.playing = playing;
        updateSessionState();
        if (playing) acquireWakeLock(); else releaseWakeLock();
        startForegroundWithNotification();
    }

    private void dispatch(String action) {
        MediaActionListener current = listener;
        if (current != null) current.onAction(action);
    }

    private void updateSessionState() {
        if (session == null) return;
        long actions = PlaybackStateCompat.ACTION_PLAY
                | PlaybackStateCompat.ACTION_PAUSE
                | PlaybackStateCompat.ACTION_PLAY_PAUSE
                | PlaybackStateCompat.ACTION_SKIP_TO_NEXT
                | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
                | PlaybackStateCompat.ACTION_STOP;
        session.setPlaybackState(new PlaybackStateCompat.Builder()
                .setActions(actions)
                .setState(playing ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED,
                        PlaybackStateCompat.PLAYBACK_POSITION_UNKNOWN, 1.0f)
                .build());
        session.setMetadata(new MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, artist)
                .build());
    }

    private void startForegroundWithNotification() {
        Notification notification = buildNotification();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private Notification buildNotification() {
        PendingIntent contentIntent = PendingIntent.getActivity(
                this,
                REQUEST_CODE_CONTENT,
                getPackageManager().getLaunchIntentForPackage(getPackageName()),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_music_note)
                .setContentTitle(title)
                .setContentText(artist)
                .setContentIntent(contentIntent)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true)
                .setDeleteIntent(servicePendingIntent(ACTION_STOP, REQUEST_CODE_STOP));

        boolean isPlaying = playing;
        builder.addAction(
                isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                isPlaying ? "Pause" : "Lecture",
                servicePendingIntent(isPlaying ? ACTION_PAUSE : ACTION_PLAY, isPlaying ? REQUEST_CODE_PAUSE : REQUEST_CODE_PLAY));
        builder.addAction(
                android.R.drawable.ic_media_previous, "Précédent",
                servicePendingIntent(ACTION_PREV, REQUEST_CODE_PREV));
        builder.addAction(
                android.R.drawable.ic_media_next, "Suivant",
                servicePendingIntent(ACTION_NEXT, REQUEST_CODE_NEXT));

        builder.setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
                .setMediaSession(session.getSessionToken())
                .setShowActionsInCompactView(0, 1, 2));

        return builder.build();
    }

    private PendingIntent servicePendingIntent(String action, int requestCode) {
        Intent intent = new Intent(this, MediaPlaybackService.class).setAction(action);
        return PendingIntent.getService(this, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Lecture du Coran",
                    NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Contrôles de lecture audio");
            channel.setShowBadge(false);
            NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    private void acquireWakeLock() {
        if (wakeLock == null) {
            PowerManager powerManager = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (powerManager != null) {
                wakeLock = powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "coranprofree:audio");
                wakeLock.setReferenceCounted(false);
            }
        }
        if (wakeLock != null && !wakeLock.isHeld()) wakeLock.acquire();
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
    }

    @Override
    public void onDestroy() {
        releaseWakeLock();
        if (session != null) {
            session.setActive(false);
            session.release();
            session = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
