using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Diagnostics;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Windows.Media.Control;
using Windows.Storage.Streams;

// .NET Framework 4.8 / Windows 10 1809+. Only the Spotify session is addressed.
class SpotifyBridge {
    static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 4000000 };
    static readonly BlockingCollection<string> Queue = new BlockingCollection<string>(64);
    static GlobalSystemMediaTransportControlsSessionManager manager;
    static GlobalSystemMediaTransportControlsSession session;
    static int refreshQueued;
    static readonly MediaCache cache = new MediaCache();
    static readonly Regex Spotify = new Regex(@"^(Spotify(\.exe)?|SpotifyAB\.SpotifyMusic_[a-z0-9]+!Spotify)$", RegexOptions.IgnoreCase);
    static void Send(object value) { Console.WriteLine(Json.Serialize(value)); Console.Out.Flush(); }
    static void Refresh() {
        if (Interlocked.Exchange(ref refreshQueued, 1) == 0 && !Queue.TryAdd("refresh")) Interlocked.Exchange(ref refreshQueued, 0);
    }
    static async Task<T> Timeout<T>(Task<T> task) {
        if (await Task.WhenAny(task, Task.Delay(4000)) != task) throw new TimeoutException();
        return await task;
    }
    static void MediaChanged(GlobalSystemMediaTransportControlsSession s, MediaPropertiesChangedEventArgs e) { Refresh(); }
    static void PlaybackChanged(GlobalSystemMediaTransportControlsSession s, PlaybackInfoChangedEventArgs e) { Refresh(); }
    static void TimelineChanged(GlobalSystemMediaTransportControlsSession s, TimelinePropertiesChangedEventArgs e) { Refresh(); }
    static void Select() {
        GlobalSystemMediaTransportControlsSession next = null;
        // Prefer the playing Spotify session over an obsolete paused one.
        GlobalSystemMediaTransportControlsSession playing = null;
        foreach (var candidate in manager.GetSessions()) {
            if (!Spotify.IsMatch(candidate.SourceAppUserModelId)) continue;
            if (next == null) next = candidate;
            if (Object.ReferenceEquals(candidate, session)) next = candidate;
            try { if (candidate.GetPlaybackInfo().PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing) playing = candidate; } catch { }
        }
        if (playing != null) next = playing;
        if (Object.ReferenceEquals(next, session)) return;
        if (session != null) {
            session.MediaPropertiesChanged -= MediaChanged;
            session.PlaybackInfoChanged -= PlaybackChanged;
            session.TimelinePropertiesChanged -= TimelineChanged;
        }
        session = next; cache.Reset();
        if (session != null) {
            session.MediaPropertiesChanged += MediaChanged;
            session.PlaybackInfoChanged += PlaybackChanged;
            session.TimelinePropertiesChanged += TimelineChanged;
        }
    }
    static async Task<string> ReadArtwork(IRandomAccessStreamReference reference) {
        if (reference == null) return "";
        using (var stream = await Timeout(System.WindowsRuntimeSystemExtensions.AsTask(reference.OpenReadAsync()))) {
            if (stream.Size == 0 || stream.Size > 2 * 1024 * 1024) return "";
            var mime = stream.ContentType;
            if (mime != "image/jpeg" && mime != "image/png" && mime != "image/webp") return "";
            using (var reader = new DataReader(stream)) {
                var size = (uint)stream.Size;
                if (await Timeout(System.WindowsRuntimeSystemExtensions.AsTask(reader.LoadAsync(size))) != size) return "";
                var bytes = new byte[size]; reader.ReadBytes(bytes);
                return "data:" + mime + ";base64," + Convert.ToBase64String(bytes);
            }
        }
    }
    static async Task Snapshot() {
        Select();
        if (session == null) { Send(new { type = "state", status = "disconnected" }); return; }
        var now = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        // Re-read metadata even when Spotify misses its Windows notification.
        // Cover bytes are cached per track, so the periodic check stays small.
        try {
            var media = await Timeout(System.WindowsRuntimeSystemExtensions.AsTask(session.TryGetMediaPropertiesAsync()));
            cache.Observe(media.Title, media.Artist, media.AlbumTitle, now);
            if (!cache.Pending && cache.Artwork == "" && now >= cache.NextArtworkAttempt) {
                cache.NextArtworkAttempt = now + 5000;
                try { cache.Artwork = await ReadArtwork(media.Thumbnail); } catch { }
            }
        } catch { cache.Observe("", "", "", now); }
        var info = session.GetPlaybackInfo(); var controls = info.Controls; var timeline = session.GetTimelineProperties();
        double duration = Math.Max(0, (timeline.EndTime - timeline.StartTime).TotalMilliseconds);
        double position = Math.Max(0, (timeline.Position - timeline.StartTime).TotalMilliseconds);
        if (info.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing && duration > 0) {
            position += Math.Max(0, (DateTimeOffset.UtcNow - timeline.LastUpdatedTime).TotalMilliseconds);
        }
        position = Math.Min(duration, position);
        Send(new { type = "state", status = "connected", source = session.SourceAppUserModelId,
            title = cache.Title, artist = cache.Artist, album = cache.Album, artwork = cache.Artwork, metadataPending = cache.Pending,
            playing = info.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing,
            positionMs = cache.Pending ? 0 : position, durationMs = cache.Pending ? 0 : duration, measuredAt = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            controls = new { play = controls.IsPlayEnabled, pause = controls.IsPauseEnabled,
                toggle = controls.IsPlayPauseToggleEnabled, next = controls.IsNextEnabled, previous = controls.IsPreviousEnabled } });
    }
    static async Task Command(string line) {
        var request = Json.Deserialize<Dictionary<string, object>>(line);
        var id = Convert.ToString(request["id"]); var action = Convert.ToString(request["action"]);
        bool ok = false; string reason = "unsupported";
        try {
            Select();
            if (!request.ContainsKey("expiresAt") || Convert.ToDouble(request["expiresAt"]) < DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()) reason = "timeout";
            else if (session == null || Convert.ToString(request["source"]) != session.SourceAppUserModelId) reason = "disconnected";
            else {
                var controls = session.GetPlaybackInfo().Controls;
                Task<bool> task = null;
                if (action == "play" && controls.IsPlayEnabled) task = System.WindowsRuntimeSystemExtensions.AsTask(session.TryPlayAsync());
                if (action == "pause" && controls.IsPauseEnabled) task = System.WindowsRuntimeSystemExtensions.AsTask(session.TryPauseAsync());
                if (action == "toggle" && controls.IsPlayPauseToggleEnabled) task = System.WindowsRuntimeSystemExtensions.AsTask(session.TryTogglePlayPauseAsync());
                if (action == "next" && controls.IsNextEnabled) task = System.WindowsRuntimeSystemExtensions.AsTask(session.TrySkipNextAsync());
                if (action == "previous" && controls.IsPreviousEnabled) task = System.WindowsRuntimeSystemExtensions.AsTask(session.TrySkipPreviousAsync());
                if (task != null) { ok = await Timeout(task); reason = ok ? "" : "rejected"; }
            }
        } catch (Exception error) {
            Console.Error.WriteLine("media-command " + error.GetType().Name + " 0x" + error.HResult.ToString("X"));
            reason = "failed";
        }
        Send(new { type = "result", id = id, ok = ok, reason = reason });
        Refresh();
    }
    static async Task Run() {
        manager = await Timeout(System.WindowsRuntimeSystemExtensions.AsTask(GlobalSystemMediaTransportControlsSessionManager.RequestAsync()));
        manager.SessionsChanged += (s, e) => Refresh();
        manager.CurrentSessionChanged += (s, e) => Refresh();
        Refresh();
        using (var timer = new System.Threading.Timer(_ => Refresh(), null, 1000, 2000)) {
            while (true) {
                // Keep every WinRT session call on its owning apartment while the
                // Windows message loop continues delivering metadata notifications.
                var line = await Task.Run(() => Queue.Take());
                try {
                    if (line == "refresh") { Interlocked.Exchange(ref refreshQueued, 0); await Snapshot(); }
                    else await Command(line);
                } catch { Send(new { type = "state", status = "error" }); }
            }
        }
    }
    [STAThread]
    static int Main(string[] args) {
        Console.OutputEncoding = new UTF8Encoding(false);
        Console.InputEncoding = new UTF8Encoding(false);
        if (args.Length != 1) return 2;
        int parentId; if (!Int32.TryParse(args[0], out parentId)) return 2;
        try {
            var parent = Process.GetProcessById(parentId);
            parent.EnableRaisingEvents = true;
            parent.Exited += (s, e) => Environment.Exit(0);
            if (parent.HasExited) return 0;
            Task.Run(() => {
                string line;
                while ((line = Console.ReadLine()) != null) {
                    if (line.Length > 4096) continue;
                    if (line == "refresh") Refresh(); else Queue.TryAdd(line);
                }
                Environment.Exit(0);
            });
            SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());
            int exitCode = 0;
            Run().ContinueWith(task => {
                if (task.IsFaulted) { Send(new { type = "state", status = "unavailable" }); exitCode = 1; }
                Application.ExitThread();
            }, TaskScheduler.FromCurrentSynchronizationContext());
            Application.Run(); return exitCode;
        } catch { Send(new { type = "state", status = "unavailable" }); return 1; }
    }
}
